// El peso de los docs contra sus topes (`scripts/docs-topes.txt`, el único lugar donde viven). Lo corre `bash scripts/mapa.sh --check`.
// Un doc que pasa su tope se avisa; falla en el PR del cierre de la tanda (o siempre, si el archivo dice `modo siempre`). Un tope mal
// escrito falla siempre, diciendo cuál línea. Uso: node scripts/docs-pesos.mjs   (DOCS_PESOS_RAIZ cambia la carpeta que se mide)
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const KB = 1024
const IGNORADAS = new Set([
  'node_modules',
  '.next',
  '.next-e2e',
  '.temp',
  '.branches',
  'test-salidas',
  '.orquestador',
  '.git',
])
const GENERADOS = new Set(['docs/MAPA.md'])
const MAX_AVISADOS = 5
export const TOPE_DEL_RESTO = 20 * KB

/**
 * Lee `docs-topes.txt`. Devuelve `{ modo, topes, errores }`: `topes` es una lista `{ clave, numero, unidad, linea }`.
 * Puro: texto adentro, estructura afuera.
 */
export function leerTopes(texto) {
  const topes = []
  const errores = []
  let modo = 'cierre'
  const vistas = new Set()
  texto.split('\n').forEach((cruda, i) => {
    const linea = i + 1
    const limpia = cruda.replace(/#.*$/, '').trim()
    if (limpia === '') return
    const partes = limpia.split(/\s+/)
    if (partes[0] === 'modo') {
      if (partes.length === 2 && (partes[1] === 'cierre' || partes[1] === 'siempre'))
        modo = partes[1]
      else errores.push(`línea ${String(linea)}: «${limpia}»: \`modo\` es \`cierre\` o \`siempre\``)
      return
    }
    const [clave, numero, unidad = 'kb', ...sobra] = partes
    if (
      clave === undefined ||
      numero === undefined ||
      !/^\d+$/.test(numero) ||
      Number(numero) === 0 ||
      (unidad !== 'kb' && unidad !== 'lineas') ||
      sobra.length > 0
    ) {
      errores.push(
        `línea ${String(linea)}: «${limpia}»: se espera \`<ruta|fichas|resto> <número> [kb|lineas]\``,
      )
      return
    }
    if (vistas.has(clave)) {
      errores.push(`línea ${String(linea)}: «${clave}» tiene dos topes`)
      return
    }
    vistas.add(clave)
    topes.push({ clave, numero: Number(numero), unidad, linea })
  })
  return { modo, topes, errores }
}

/** Todos los `.md` bajo `dir` (rutas relativas a `base`, con `/`). */
function mdDe(base, dir, salida = []) {
  const abs = path.join(base, dir)
  if (!existsSync(abs)) return salida
  for (const nombre of readdirSync(abs).sort()) {
    if (IGNORADAS.has(nombre)) continue
    const rel = dir === '' ? nombre : `${dir}/${nombre}`
    const st = statSync(path.join(base, rel))
    if (st.isDirectory()) mdDe(base, rel, salida)
    else if (nombre.endsWith('.md')) salida.push(rel)
  }
  return salida
}

/** Los `CLAUDE.md` bajo `src/` (las fichas de módulo y de unidad). */
function fichasDe(base) {
  return mdDe(base, 'src').filter((r) => path.basename(r) === 'CLAUDE.md')
}

/**
 * Lo que pesa de más: `[{ ruta, medida, tope, unidad }]`, y los errores de los topes. `topes` sale de `leerTopes`.
 * Lee de disco bajo `base`. Un doc sin tope propio cae en `resto` (20 KB si el archivo no lo dice).
 */
export function pasados(base, topes) {
  const errores = []
  const propios = new Map()
  let fichas = { numero: 8, unidad: 'kb' }
  let resto = { numero: TOPE_DEL_RESTO / KB, unidad: 'kb' }
  for (const t of topes) {
    if (t.clave === 'fichas') fichas = t
    else if (t.clave === 'resto') resto = t
    else if (!existsSync(path.join(base, t.clave))) {
      errores.push(`línea ${String(t.linea)}: «${t.clave}» no existe`)
    } else propios.set(t.clave, t)
  }
  const docs = [
    ...new Set([
      ...mdDe(base, 'docs'),
      ...fichasDe(base),
      ...(existsSync(path.join(base, 'CLAUDE.md')) ? ['CLAUDE.md'] : []),
    ]),
  ]
  const fichasSet = new Set(fichasDe(base))
  const salida = []
  for (const ruta of docs) {
    if (GENERADOS.has(ruta)) continue
    const tope = propios.get(ruta) ?? (fichasSet.has(ruta) ? fichas : resto)
    const texto = readFileSync(path.join(base, ruta), 'utf8')
    const medida =
      tope.unidad === 'lineas'
        ? texto.replace(/\n$/, '').split('\n').length
        : Buffer.byteLength(texto)
    const limite = tope.unidad === 'lineas' ? tope.numero : tope.numero * KB
    if (medida > limite) salida.push({ ruta, medida, tope: limite, unidad: tope.unidad })
  }
  return { pasados: salida, errores }
}

const kb = (bytes) => `${(bytes / KB).toFixed(1).replace('.', ',')} KB`
export const decir = (p) =>
  p.unidad === 'lineas'
    ? `${p.ruta}: ${String(p.medida)} líneas, el tope es ${String(p.tope)}`
    : `${p.ruta}: ${kb(p.medida)}, el tope es ${kb(p.tope)}`

/** ¿Es el PR del cierre de la tanda? La rama (`GITHUB_HEAD_REF` en el CI) empieza por `cerrar-tanda-` (tras un `tipo/`), o `MAPA_CIERRE=1`. */
export function esCierre(env, rama) {
  if (env.MAPA_CIERRE === '1') return true
  return /(^|\/)cerrar-tanda-/.test(env.GITHUB_HEAD_REF || rama || '')
}

function ramaActual(base) {
  try {
    return execFileSync('git', ['branch', '--show-current'], {
      cwd: base,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim()
  } catch {
    return ''
  }
}

function principal() {
  const base = process.env.DOCS_PESOS_RAIZ || '.'
  const archivo = path.join(base, 'scripts/docs-topes.txt')
  if (!existsSync(archivo)) return
  const { modo, topes, errores } = leerTopes(readFileSync(archivo, 'utf8'))
  const medidos = pasados(base, topes)
  const malos = [...errores, ...medidos.errores]
  if (malos.length > 0) {
    for (const e of malos) console.error(`✗ scripts/docs-topes.txt ${e}`)
    process.exit(1)
  }
  if (medidos.pasados.length === 0) return
  // `MAPA_PESOS=avisar` (el pre-commit): nunca falla; el CI y verificar.sh sí.
  const falla =
    process.env.MAPA_PESOS !== 'avisar' &&
    (modo === 'siempre' || esCierre(process.env, ramaActual(base)))
  const marca = falla ? '✗' : '⚠'
  console.error(
    `${marca} ${String(medidos.pasados.length)} docs pasan su tope (scripts/docs-topes.txt):`,
  )
  // Avisando, los más pasados de su tope (cada commit lo imprime: 27 líneas por commit pesan); fallando, todos.
  const vistos = falla
    ? medidos.pasados
    : [...medidos.pasados]
        .sort((a, b) => b.medida / b.tope - a.medida / a.tope)
        .slice(0, MAX_AVISADOS)
  for (const p of vistos) console.error(`  - ${decir(p)}`)
  if (vistos.length < medidos.pasados.length)
    console.error(
      `  … y ${String(medidos.pasados.length - vistos.length)} más (\`node scripts/docs-pesos.mjs\` con \`MAPA_CIERRE=1\` los lista todos)`,
    )
  console.error(
    '  Se poda lo que sobra, no se sube el tope: docs/FLUJO.md › «Docs: qué se toca en cada actualización».',
  )
  if (falla) process.exit(1)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  principal()
}
