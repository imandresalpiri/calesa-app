// Lo que `bloquear-mensaje.sh` (parte del hook de Bash, `bloquear-peligrosos.sh`) corre: el comando entra por stdin, se leen los
// `git commit` que trae y el mensaje de cada uno se pasa por commitlint con la configuración del repo (sin red), para rechazar un
// mensaje que `commit-msg` de lefthook rechazaría después de todo el pre-commit. Se prueba con el hook (`bloquear-peligrosos.casos.ts`).
//
//   uso:     node mensaje-del-commit.mjs <carpeta de la sesión> <raíz del repo>
//   salida:  exit 2 y el motivo por stderr si commitlint rechaza un mensaje; exit 0 en todo lo demás, con una línea por stderr si
//            commitlint no pudo juzgar (no instalado, otra falla, tardó de más).
//
// Lee el mensaje de `-m` (uno o varios, también `-am`, `--message=`), de `-F <archivo>` y de `-F -` con un heredoc, también dentro de
// `"$(cat <<'EOF' … EOF)"`. Sólo lee texto: no ejecuta nada. Lo que no puede leer sin ejecutar (`$var`, `$(…)`, comillas invertidas, un
// archivo que el mismo comando escribe, `--amend` sin mensaje, `-C`, `--fixup`) se deja pasar: la guarda sigue siendo `commit-msg`.
import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'

const MAX_ARCHIVO = 100_000
const TOPE_MS = 4000
const ENVOLTURAS = new Set(['env', 'command', 'time', 'nohup', 'sudo', 'exec'])
// Opciones de `git commit` (y de git, antes del subcomando) que llevan su valor aparte.
const CORTAS_CON_VALOR = 'mFcCt'
const CORTAS_CON_VALOR_PEGADO = 'uS'
const LARGAS_CON_VALOR = new Set([
  'message',
  'file',
  'reuse-message',
  'reedit-message',
  'fixup',
  'squash',
  'author',
  'date',
  'cleanup',
  'template',
  'trailer',
  'pathspec-from-file',
])
const GLOBALES_CON_VALOR = new Set(['-c', '--git-dir', '--work-tree', '--namespace', '--exec-path'])
const HEREDOC_EN_COMILLAS =
  /^\$\(\s*cat\s+<<-?\s*(['"]?)([A-Za-z_]\w*)\1[ \t]*\n([\s\S]*?)\n[ \t]*\2[ \t]*\n\s*\)/

// --- El texto del comando, partido en comandos y palabras (sin ejecutar ni expandir nada) ---

// Una palabra: su texto, si lleva algo que sólo el shell sabe (`dinamica`), si traía comillas (`citada`) y si es el blanco de una
// redirección (`redir`).
function nuevaPalabra() {
  return { texto: '', dinamica: false, citada: false, redir: false }
}

// Desde el `$` de `i` (en comillas dobles o sin comillas): agrega a `palabra` lo que se puede leer y devuelve dónde sigue. Un
// `$(cat <<'EOF' … EOF)` es texto; cualquier otra expansión marca la palabra y se salta.
function expansion(src, i, palabra) {
  const resto = src.slice(i)
  const h = HEREDOC_EN_COMILLAS.exec(resto)
  if (h) {
    const cuerpo = h[3] ?? ''
    if (h[1] === '' && /[$`\\]/.test(cuerpo)) palabra.dinamica = true
    else palabra.texto += cuerpo
    return i + h[0].length
  }
  palabra.dinamica = true
  const siguiente = src[i + 1]
  if (siguiente === '(' || siguiente === '{') {
    const abre = siguiente
    const cierra = abre === '(' ? ')' : '}'
    let profundidad = 0
    for (let j = i + 1; j < src.length; j++) {
      if (src[j] === abre) profundidad++
      else if (src[j] === cierra && --profundidad === 0) return j + 1
    }
    return -1
  }
  return i + 1
}

function leerCitado(src, i, palabra, comilla) {
  palabra.citada = true
  if (comilla === "'") {
    const fin = src.indexOf("'", i + 1)
    if (fin < 0) return -1
    palabra.texto += src.slice(i + 1, fin)
    return fin + 1
  }
  let j = i + 1
  while (j < src.length) {
    const c = src[j]
    if (c === '"') return j + 1
    if (c === '\\') {
      const n = src[j + 1] ?? ''
      if (n === '\n') j += 2
      else if ('"\\$`'.includes(n)) {
        palabra.texto += n
        j += 2
      } else {
        palabra.texto += c
        j++
      }
    } else if (c === '$') {
      j = expansion(src, j, palabra)
      if (j < 0) return -1
    } else if (c === '`') {
      palabra.dinamica = true
      const fin = src.indexOf('`', j + 1)
      if (fin < 0) return -1
      j = fin + 1
    } else {
      palabra.texto += c
      j++
    }
  }
  return -1
}

// Los comandos del texto, cada uno con sus palabras y el heredoc que le toca como entrada. `null` si no se puede partir (una
// comilla sin cerrar).
export function partir(src) {
  const comandos = []
  let cmd = { palabras: [], entrada: undefined }
  let palabra = null
  let blancoDeRedireccion = false
  let delimitador = null // el `<<` que espera su palabra: { quitaTabs }
  const pendientes = []
  const cerrarPalabra = () => {
    if (!palabra) return
    if (delimitador) {
      pendientes.push({
        cmd,
        delim: palabra.texto,
        citada: palabra.citada,
        quitaTabs: delimitador.quitaTabs,
      })
      delimitador = null
    } else {
      if (blancoDeRedireccion) palabra.redir = true
      blancoDeRedireccion = false
      cmd.palabras.push(palabra)
    }
    palabra = null
  }
  const cerrarComando = () => {
    cerrarPalabra()
    if (cmd.palabras.length > 0 || pendientes.some((p) => p.cmd === cmd)) comandos.push(cmd)
    cmd = { palabras: [], entrada: undefined }
    blancoDeRedireccion = false
  }
  let i = 0
  while (i < src.length) {
    const c = src[i] ?? ''
    if (c === '\\') {
      if (src[i + 1] === '\n') {
        i += 2
        continue
      }
      palabra ??= nuevaPalabra()
      palabra.citada = true
      palabra.texto += src[i + 1] ?? ''
      i += 2
    } else if (c === "'" || c === '"') {
      palabra ??= nuevaPalabra()
      i = leerCitado(src, i, palabra, c)
      if (i < 0) return null
    } else if (c === '$') {
      palabra ??= nuevaPalabra()
      if (src[i + 1] === "'") {
        // $'…': con escapes que no se leen
        palabra.dinamica = true
        let j = i + 2
        while (j < src.length && src[j] !== "'") j += src[j] === '\\' ? 2 : 1
        if (j >= src.length) return null
        i = j + 1
      } else {
        i = expansion(src, i, palabra)
        if (i < 0) return null
      }
    } else if (c === '`') {
      palabra ??= nuevaPalabra()
      palabra.dinamica = true
      const fin = src.indexOf('`', i + 1)
      if (fin < 0) return null
      i = fin + 1
    } else if (c === ' ' || c === '\t' || c === '\r') {
      cerrarPalabra()
      i++
    } else if (c === '\n') {
      cerrarComando()
      i++
      for (const p of pendientes.splice(0)) {
        const lineas = []
        let hallado = false
        while (i < src.length) {
          const fin = src.indexOf('\n', i)
          const linea = src.slice(i, fin < 0 ? src.length : fin)
          i = fin < 0 ? src.length : fin + 1
          if ((p.quitaTabs ? linea.replace(/^\t+/, '') : linea) === p.delim) {
            hallado = true
            break
          }
          lineas.push(p.quitaTabs ? linea.replace(/^\t+/, '') : linea)
        }
        const texto = lineas.length > 0 ? `${lineas.join('\n')}\n` : ''
        p.cmd.entrada = { texto, dinamica: !hallado || (!p.citada && /[$`\\]/.test(texto)) }
      }
    } else if (c === ';' || c === '|' || c === '&' || c === '(' || c === ')') {
      if (c === '&' && src[i - 1] === '>') {
        i++
        continue
      }
      if (c === '&' && src[i + 1] === '>') {
        // `&>` y `&>>`: una redirección
        i += src[i + 2] === '>' ? 3 : 2
        cerrarPalabra()
        blancoDeRedireccion = true
        continue
      }
      cerrarComando()
      i++
    } else if (c === '<' || c === '>') {
      // Un número pegado a la redirección (`2>`) es su descriptor, no una palabra.
      if (palabra && /^\d+$/.test(palabra.texto) && !palabra.citada) palabra = null
      cerrarPalabra()
      let fin = i
      while ('<>&'.includes(src[fin] ?? '')) fin++
      const operador = src.slice(i, fin)
      i = fin
      if (operador === '<<' || operador === '<<-') {
        delimitador = { quitaTabs: operador === '<<-' }
      } else if (operador === '<<<') {
        cmd.entrada = { texto: '', dinamica: true }
        blancoDeRedireccion = true
      } else {
        if (operador.startsWith('<')) cmd.entrada = { texto: '', dinamica: true }
        blancoDeRedireccion = true
      }
    } else if (c === '#' && !palabra) {
      const fin = src.indexOf('\n', i)
      i = fin < 0 ? src.length : fin
    } else {
      palabra ??= nuevaPalabra()
      palabra.texto += c
      i++
    }
  }
  cerrarComando()
  return comandos
}

// --- Qué mensaje lleva un `git commit` ---

// El mensaje de un comando, o `undefined` si no es un `git commit` o no trae uno legible.
function mensajeDe(cmd, todos, cwd) {
  const w = cmd.palabras.filter((p) => !p.redir)
  while (w[0] && (/^[A-Za-z_]\w*=/.test(w[0].texto) || ENVOLTURAS.has(w[0].texto))) w.shift()
  if (!w[0] || basename(w[0].texto) !== 'git') return undefined
  let i = 1
  let dir = ''
  while (i < w.length) {
    const t = w[i]?.texto ?? ''
    if (t === '-C') {
      dir = w[i + 1]?.dinamica ? '?' : (w[i + 1]?.texto ?? '')
      i += 2
    } else if (GLOBALES_CON_VALOR.has(t)) i += 2
    else if (t.startsWith('-')) i++
    else break
  }
  if (w[i]?.texto !== 'commit') return undefined
  const mensajes = []
  const archivos = []
  let desconocido = false
  const valor = (resto, sig) => {
    const v = resto !== '' ? { texto: resto, dinamica: false } : sig
    if (!v || v.dinamica) desconocido = true
    return v
  }
  for (let j = i + 1; j < w.length; j++) {
    const p = w[j]
    const t = p?.texto ?? ''
    if (t === '--') break
    if (t.startsWith('--')) {
      const [nombre = '', pegado] = t.slice(2).split(/=(.*)/s)
      const conValor = LARGAS_CON_VALOR.has(nombre)
      const sig = conValor && pegado === undefined ? w[j + 1] : undefined
      if (conValor && pegado === undefined) j++
      const v = conValor ? valor(pegado ?? '', sig) : undefined
      if (nombre === 'message' && v) mensajes.push(v.texto)
      else if (nombre === 'file' && v) archivos.push(v.texto)
      else if (['reuse-message', 'reedit-message', 'fixup', 'squash'].includes(nombre))
        desconocido = true
    } else if (t.startsWith('-') && t.length > 1) {
      for (let k = 1; k < t.length; k++) {
        const letra = t[k] ?? ''
        if (CORTAS_CON_VALOR_PEGADO.includes(letra)) break
        if (!CORTAS_CON_VALOR.includes(letra)) continue
        const resto = t.slice(k + 1)
        const v = valor(resto, w[j + 1])
        if (resto === '') j++
        if (letra === 'm' && v) mensajes.push(v.texto)
        else if (letra === 'F' && v) archivos.push(v.texto)
        else if (letra === 'c' || letra === 'C') desconocido = true
        break
      }
    }
  }
  if (desconocido || mensajes.length + archivos.length === 0) return undefined
  if (mensajes.length > 0 && archivos.length > 0) return undefined
  if (archivos.length > 1) return undefined
  if (mensajes.length > 0) return mensajes.join('\n\n')
  const archivo = archivos[0] ?? ''
  if (archivo === '-') return cmd.entrada && !cmd.entrada.dinamica ? cmd.entrada.texto : undefined
  return leerArchivo(archivo, dir, cmd, todos, cwd)
}

// El archivo de `-F`, si existe tal cual: uno que el mismo comando escribe o mueve (su ruta aparece en otra palabra), uno en
// `/dev/…`, uno con `~` o con un `cd` de por medio no se lee (podría ser de antes y distinto).
function leerArchivo(archivo, dir, cmd, todos, cwd) {
  if (dir === '?' || archivo.startsWith('/dev/') || archivo.startsWith('~')) return undefined
  const palabras = todos.flatMap((c) => c.palabras)
  if (palabras.filter((p) => p.texto === archivo).length > 1) return undefined
  if (!archivo.startsWith('/') && palabras.some((p) => ['cd', 'pushd', 'chdir'].includes(p.texto)))
    return undefined
  const ruta = resolve(cwd, dir, archivo)
  try {
    if (!statSync(ruta).isFile() || statSync(ruta).size > MAX_ARCHIVO) return undefined
    return readFileSync(ruta, 'utf8')
  } catch {
    return undefined
  }
}

export function mensajesDelComando(src, cwd) {
  const comandos = partir(src)
  if (!comandos) return []
  return comandos.map((c) => mensajeDe(c, comandos, cwd)).filter((m) => m !== undefined)
}

// --- commitlint ---

// `null` si el mensaje pasa o no se pudo juzgar (con `aviso`); el motivo si commitlint lo rechaza.
function juzgar(mensaje, raiz) {
  const bin = join(raiz, 'node_modules', '.bin', 'commitlint')
  if (!existsSync(bin))
    return {
      aviso:
        'commitlint no está instalado: el mensaje del commit no se revisó antes del pre-commit.',
    }
  const r = spawnSync(bin, [], { cwd: raiz, input: mensaje, encoding: 'utf8', timeout: TOPE_MS })
  if (r.error || r.status === null) {
    return {
      aviso: `commitlint no respondió (${r.error?.message ?? 'señal'}): el mensaje del commit no se revisó antes del pre-commit.`,
    }
  }
  if (r.status === 0) return {}
  const salida = `${r.stdout}${r.stderr}`
  // Rechazar un mensaje: salida 1 y la regla entre corchetes en cada problema. Otra salida (9: sin configuración) no es el mensaje.
  if (r.status === 1 && /^✖ .*\[[a-z-]+\]\s*$/m.test(salida)) {
    return {
      motivo: salida
        .split('\n')
        .filter((l) => !l.startsWith('ⓘ'))
        .join('\n')
        .trim(),
    }
  }
  return {
    aviso: `commitlint falló por algo que no es el mensaje (salida ${r.status}): el mensaje no se revisó antes del pre-commit.`,
  }
}

function main() {
  const [cwd = process.cwd(), raiz = process.cwd()] = process.argv.slice(2)
  const mensajes = mensajesDelComando(readFileSync(0, 'utf8'), cwd)
  for (const mensaje of mensajes) {
    const { motivo, aviso } = juzgar(mensaje, raiz)
    if (aviso) {
      process.stderr.write(`${aviso}\n`)
      return 0
    }
    if (motivo) {
      process.stderr.write(
        `El mensaje del commit no pasa commitlint (el commit-msg de lefthook lo rechazaría después de todo el pre-commit). Corrígelo y lanza el commit de nuevo:\n${motivo}\n`,
      )
      return 2
    }
  }
  return 0
}

if (import.meta.url === `file://${process.argv[1]}`) process.exitCode = main()
