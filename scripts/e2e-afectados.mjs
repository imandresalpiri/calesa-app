// Los e2e que un cambio puede romper aunque no sean de su módulo, para correrlos en local antes de publicar (Nivel 1, la skill
// `entregar`): que el CI no sea donde aparecen. Junta, contra la base del merge con `main`:
//   1. los dirigidos de siempre (`e2e-dirigidos.mjs`), aunque el CI vaya a correr el completo;
//   2. los specs que nombran un texto visible que el diff agrega, quita o cambia en `src/` (etiquetas, `aria-label`, botones,
//      títulos), y los que tienen un localizador no exacto que el texto nuevo también cumpliría (strict mode); en el spec o en un
//      ayudante de `e2e/soporte/` que importa. Un texto agregado que nombran más de COMUN_AL_NOMBRAR specs («Guardar», «Cancelar») se
//      ignora, y un localizador que tienen más de COMUN_AL_ATRAPAR, también; los dos se dicen;
//   3. los de las pantallas que usan un compartido tocado (`src/shared/`, el marco del layout `(app)`) o un archivo que no nombra
//      ningún spec, siguiendo los imports hasta `src/app/`; lo que llega al marco o a más de RUTAS_DE_TODA_PANTALLA rutas está en toda
//      pantalla: los specs del marco y los de presupuestos.
//   4. los de presupuesto (JS en frío, nodos del DOM, bytes) y la tarea de oro (KLM) de cada pantalla tocada: entran siempre, sin contar
//      para el tope. Si la rama toca el marco, entran todos los que miden un presupuesto propio y todas las tareas de oro.
//   5. lo que `src/` no deja ver, antes de lo de un compartido y dentro del tope (la salida dice cuáles quedaron fuera): los que escriben una
//      URL o un parámetro que la rama quita (`src/shared/lib/rutas.ts`, un `page.tsx`, un `searchParams`); los de lo que una migración
//      crea o redefine (los que nombran sus funciones y tablas y los de su módulo); y, donde la rama agrega un texto, los de esa pantalla
//      que comparan una lista exacta (`toHaveText([…])`, `toEqual([…])`); los de lo que cambia la semilla (`supabase/seed.sql`,
//      `supabase/semillas/`, `scripts/semilla-cotizador*`: los que nombran la tabla de la fila cambiada o escriben su literal); y los de un
//      valor por defecto que una pantalla abre (la vista inicial de un editor): los de sus pantallas que escriben el literal cambiado
//      (criterio en `e2e-afectados/semilla.mjs`).
// Un texto que la rama quita (o pasa al «⋯») no se descarta por común: los specs de las pantallas tocadas que lo nombran entran antes del tope.
// Mejor sobrar que faltar, con tope: pasados TOPE specs corren los más ligados y se dice cuáles quedaron fuera.
//
//   node scripts/e2e-afectados.mjs [--base <ref>] [--tope <n>] [--json] [--correr]
//
// `--correr` los corre en el carril con su pila y candado (`pnpm test:e2e <specs> --project escritorio`, y `movil` si toca
// interfaz; los que entran sólo por un texto que se fue, sólo en escritorio: fallan igual en los dos). Se prueba en
// `e2e-afectados.test.ts`.
import { execFileSync, spawnSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { pathToFileURL } from 'node:url'

import { e2eAfectados, esFuenteDeSrc, TOPE } from './e2e-afectados/eleccion.mjs'
import {
  CODIGO_AMBOS,
  CODIGO_REPETIDO,
  CODIGO_RESTO,
  comandoDeCorrida,
  planDeCorrida,
  repetidosDeLaRama,
} from './e2e-afectados/repeticion.mjs'
import { REPETICIONES } from './e2e-dirigidos.mjs'

/** Las líneas agregadas y quitadas por archivo de un `git diff --unified=0` (un borrado, con su ruta de antes). */
export function cambiosDelDiff(diff) {
  const cambios = {}
  let actual = null
  let cabecera = false
  for (const linea of diff.split('\n')) {
    if (linea.startsWith('diff --git ')) {
      actual = / b\/(.+)$/.exec(linea)?.[1] ?? null
      cabecera = true
      continue
    }
    if (linea.startsWith('@@')) {
      cabecera = false
      continue
    }
    // `--- a/x` y `+++ b/x` son de la cabecera; adentro de un hunk, `--- x` es una línea `-- x` que se fue.
    if (cabecera || !actual) continue
    const c = (cambios[actual] ??= { agregadas: [], quitadas: [] })
    if (linea.startsWith('+')) c.agregadas.push(linea.slice(1))
    else if (linea.startsWith('-')) c.quitadas.push(linea.slice(1))
  }
  return cambios
}

/** La base de la comparación: la del merge con `origin/main` (o `main`), así una rama sin `main` al día no suma lo ajeno. */
export function baseDeComparacion(git, pedida) {
  if (pedida) return pedida
  for (const principal of ['origin/main', 'main']) {
    try {
      return git('merge-base', 'HEAD', principal).trim()
    } catch {
      // Sin esa referencia: se prueba la siguiente.
    }
  }
  throw new Error('sin origin/main ni main: pasa --base <ref>')
}

/** El resumen para la sesión: qué corre y por qué, qué se ignoró y qué quedó fuera del tope. */
/** @typedef {{ repetir: string[], resto: string[], soloEscritorio?: string[], fueraDelTope: string[] }} Plan */
/** @param {Plan} [plan] */
export function resumen(
  e,
  base,
  tope = TOPE,
  plan = /** @type {Plan} */ ({ repetir: [], resto: [], fueraDelTope: [] }),
) {
  const lista = (xs, n = 6) =>
    xs.slice(0, n).join(', ') + (xs.length > n ? ` y ${String(xs.length - n)} más` : '')
  const nombre = (s) => s.replace(/^e2e\//, '')
  const { soloEscritorio = [] } = plan
  const total = plan.repetir.length + plan.resto.length + soloEscritorio.length
  const lineas = [
    `e2e afectados contra ${base.slice(0, 12)} (la base del merge con main): ${String(total)} specs`,
  ]
  if (plan.repetir.length > 0)
    lineas.push(
      `· la rama agrega o cambia ${lista(plan.repetir.map(nombre), 10)}: se repiten ${String(REPETICIONES)} veces, sin reintento (escritorio, como el CI)` +
        (plan.fueraDelTope.length > 0
          ? `; ${String(plan.fueraDelTope.length)} de ellos quedaron fuera del tope y entran igual`
          : ''),
    )
  if (e.dirigidos.length > 0)
    lineas.push(`· dirigidos (${String(e.dirigidos.length)}): ${lista(e.dirigidos.map(nombre))}`)
  const comoSeDice = {
    quitado: 'buscan un texto que se fue',
    movido: 'buscan un texto que pasó al «⋯»',
    nombra: 'nombran',
    inicio: 'un localizador no exacto atrapa',
    palabra: 'un localizador no exacto atrapa',
    parte: 'un localizador no exacto atrapa (a mitad de palabra)',
  }
  for (const t of e.textos)
    lineas.push(`· ${comoSeDice[t.como]} «${t.texto}»: ${lista(t.specs.map(nombre))}`)
  const dePresupuesto = new Map()
  for (const p of e.presupuestos) {
    const clave = `${p.clase === 'oro' ? 'tarea de oro' : 'presupuesto'} de ${p.razon}`
    dePresupuesto.set(clave, [...(dePresupuesto.get(clave) ?? []), nombre(p.spec)])
  }
  for (const [clave, specs] of dePresupuesto)
    lineas.push(`· ${clave} (${String(specs.length)}): ${lista(specs)}`)
  for (const u of e.urls)
    lineas.push(
      `· la rama quita ${u.clase === 'url' ? 'la URL' : 'el parámetro'} ${u.que} (${lista(u.archivos, 3)}) y lo escriben: ${u.specs.length === 0 ? 'ningún spec' : lista(u.specs.map(nombre))}`,
    )
  for (const m of e.migraciones) {
    for (const n of m.delNombre)
      lineas.push(
        `· migración ${basename(m.archivo)} → nombran ${n.nombre}: ${lista(n.specs.map(nombre))}`,
      )
    for (const n of m.delModulo)
      lineas.push(
        `· migración ${basename(m.archivo)} → del módulo ${n.modulo}: ${String(n.specs.length)} specs`,
      )
  }
  for (const a of e.sinNombres)
    lineas.push(
      `· la migración ${basename(a)} no nombra ninguna función ni tabla que un spec o un módulo conozca: entran los del módulo db (${e.delDb.length === 0 ? 'ninguno' : lista(e.delDb.map(nombre))})`,
    )
  if (e.listas.length > 0) {
    const textos = e.listas.map((l) => `«${l.texto}»`)
    const specs = [...new Set(e.listas.flatMap((l) => l.specs))].sort()
    lineas.push(
      `· comparan una lista exacta y la rama agrega ${lista(textos, 3)} en su pantalla: ${lista(specs.map(nombre))}`,
    )
  }
  for (const p of e.pantallas) {
    const donde = p.todaPantalla
      ? 'toda pantalla (los del marco y los de presupuestos)'
      : p.rutas.map((r) => `/${r}`).join(', ') || 'ninguna pantalla'
    lineas.push(`· ${p.archivo} → ${donde}: ${String(p.specs)} specs`)
  }
  if (e.ignorados.length > 0) {
    const ignorados = e.ignorados.map((i) => `«${i.texto}» (${String(i.specs)})`)
    lineas.push(`ignorados por comunes o de pantallas que la rama no toca: ${lista(ignorados, 10)}`)
  }
  if (e.specs.length > tope)
    lineas.push(
      `pasa de ${String(tope)}: entraron ${String(e.porRegla.texto)} por un texto que se fue, ${String(e.porRegla.presupuesto)} por el presupuesto de una pantalla tocada y ${String(e.porRegla.puntos)} por los puntos y ${String(e.reservadas)} más por la reserva de las clases (entre los que corren, por clase: ${String(e.porClase.url)} por una URL quitada, ${String(e.porClase['migración'])} por una migración y ${String(e.porClase.lista)} por una lista exacta, ${String(e.porClase.semilla)} por la semilla y ${String(e.porClase.defecto)} por un valor por defecto)`,
    )
  if (e.fuera.length > 0)
    lineas.push(
      `tope: corren los ${String(e.specs.length)} más ligados; quedan fuera ${String(e.fuera.length)}: ${lista(e.fuera.map(nombre), 10)}`,
    )
  if (e.huerfanos.length > 0) lineas.push(`sin spec que los nombre: ${lista(e.huerfanos)}`)
  if (e.delCI?.length > 0)
    lineas.push(`los corre el CI, por un texto que se fue: ${String(e.delCI.length)} specs`)
  if (e.ciFallo)
    lineas.push('ci-cambios.sh falló: corren también los que el CI correría, como antes')
  if (e.ci.modo === 'completo')
    lineas.push(`el CI correrá el completo de escritorio (${e.ci.motivo})`)
  if (total === 0) {
    lineas.push('ningún e2e que correr')
    return lineas
  }
  lineas.push(`proyectos: ${e.interfaz ? 'escritorio y movil (toca interfaz)' : 'escritorio'}`)
  if (soloEscritorio.length > 0)
    lineas.push(
      `sólo en escritorio, por un texto que se fue: ${String(soloEscritorio.length)} specs`,
    )
  if (plan.repetir.length > 0)
    lineas.push(
      `pnpm exec playwright test ${plan.repetir.join(' ')} --project=escritorio --repeat-each=${String(REPETICIONES)} --retries=0`,
    )
  if (plan.resto.length > 0)
    lineas.push(`pnpm test:e2e ${[...plan.resto, ...proyectosDe(e)].join(' ')}`)
  if (soloEscritorio.length > 0)
    lineas.push(`pnpm test:e2e ${soloEscritorio.join(' ')} --project escritorio`)
  return lineas
}

const proyectosDe = (e) => [
  '--project',
  'escritorio',
  ...(e.interfaz ? ['--project', 'movil'] : []),
]

// Lo que cayó al repetir, de la última carpeta de `e2e-fallos/` (la escribe `e2e/soporte/reporter-de-fallos.ts` en la corrida que cayó).
function caidosDeRepeticion(repetir) {
  try {
    const ultima = readdirSync('e2e-fallos').sort().at(-1)
    if (!ultima) return []
    return readFileSync(join('e2e-fallos', ultima, 'caidos.txt'), 'utf8')
      .split('\n')
      .filter((l) => repetir.some((s) => l.startsWith(`${s}:`)))
  } catch {
    return []
  }
}

/** ¿El CI correrá el e2e de esta rama? `true`/`false` según `scripts/ci-cambios.sh` (como un PR); `null` si falla. */
export function ciCorreElE2e(base, ejecutar = ejecutarCiCambios) {
  try {
    const salida = ejecutar(base)
    const m = /^e2e=(true|false)$/m.exec(salida)
    return m ? m[1] === 'true' : null
  } catch {
    return null
  }
}

function ejecutarCiCambios(base) {
  return execFileSync('bash', ['scripts/ci-cambios.sh'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
    env: { ...process.env, EVENTO: 'pull_request', BASE_PR: base, DESPUES: 'HEAD' },
  })
}

function archivosDe(carpeta) {
  return readdirSync(carpeta, { withFileTypes: true }).flatMap((d) =>
    d.isDirectory() ? archivosDe(join(carpeta, d.name)) : [join(carpeta, d.name)],
  )
}

function principal(argv) {
  const valor = (bandera) => {
    const i = argv.indexOf(bandera)
    return i >= 0 ? argv[i + 1] : undefined
  }
  const git = (...args) =>
    execFileSync('git', args, { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 })
  const base = baseDeComparacion(git, valor('--base'))
  const tope = Number(valor('--tope') ?? TOPE)
  const contenidos = new Map()
  const leer = (a) => {
    if (!contenidos.has(a)) {
      try {
        contenidos.set(a, readFileSync(a, 'utf8'))
      } catch {
        contenidos.set(a, null)
      }
    }
    return contenidos.get(a)
  }
  // Lo que todavía no está commiteado cuenta: se compara el árbol de trabajo, con los archivos nuevos.
  const nuevos = git('ls-files', '--others', '--exclude-standard').split('\n').filter(Boolean)
  const archivos = [
    ...new Set([...git('diff', '--name-only', base).split('\n').filter(Boolean), ...nuevos]),
  ]
  const cambios = cambiosDelDiff(
    git('diff', '--unified=0', '--no-color', '--no-ext-diff', base, '--', 'src'),
  )
  for (const a of nuevos.filter((n) => n.startsWith('src/')))
    cambios[a] = { agregadas: (leer(a) ?? '').split('\n'), quitadas: [] }
  const specs = readdirSync('e2e')
    .filter((f) => f.endsWith('.spec.ts'))
    .map((f) => `e2e/${f}`)
  const ciCorreE2e = ciCorreElE2e(base)
  const eleccion = e2eAfectados({
    archivos,
    cambios,
    specs,
    soportes: readdirSync('e2e/soporte').map((f) => `e2e/soporte/${f}`),
    fuentes: archivosDe('src').filter(esFuenteDeSrc),
    leer,
    tope,
    ciCorreE2e,
  })
  eleccion.ciFallo = ciCorreE2e === null
  // Los specs que la rama agrega o cambia: se repiten como el CI. Los de `git diff` contra la base y los archivos nuevos sin commitear.
  const nuevosE2e = nuevos.filter((n) => n.startsWith('e2e/'))
  const estadoDeE2e = [
    ...git('diff', '--name-status', base, '--', 'e2e/').split('\n').filter(Boolean),
    ...nuevosE2e.map((n) => `A\t${n}`),
  ].join('\n')
  const plan = planDeCorrida(
    eleccion.specs,
    repetidosDeLaRama(estadoDeE2e, specs),
    eleccion.soloEscritorio,
  )
  const total = plan.repetir.length + plan.resto.length + plan.soloEscritorio.length
  console.log(
    argv.includes('--json')
      ? JSON.stringify({
          base,
          ...eleccion,
          repetir: plan.repetir,
          resto: plan.resto,
          soloEscritorio: plan.soloEscritorio,
          fueraDelTope: plan.fueraDelTope,
        })
      : resumen(eleccion, base, tope, plan).join('\n'),
  )
  if (!argv.includes('--correr') || total === 0) return
  // La app se compila una vez (`pnpm test:e2e` la compila cada vez) y los grupos corren en un solo candado. Con `pnpm exec`:
  // el PATH lleva `node_modules/.bin` (`next`, `playwright`), como en `pnpm test:e2e`.
  const build = spawnSync('pnpm', ['exec', 'bash', 'scripts/compilar-e2e.sh'], { stdio: 'inherit' })
  if (build.status !== 0) {
    process.exitCode = build.status ?? 1
    return
  }
  const { args, env } = comandoDeCorrida({
    repetir: plan.repetir,
    resto: plan.resto,
    soloEscritorio: plan.soloEscritorio,
    interfaz: eleccion.interfaz,
  })
  const corrida = spawnSync('pnpm', ['exec', 'bash', ...args], {
    stdio: 'inherit',
    env: { ...process.env, ...env },
  })
  const codigo = corrida.status ?? 1
  const cayeronRepetidos = codigo === CODIGO_REPETIDO || codigo === CODIGO_AMBOS
  const cayeronResto = codigo === CODIGO_RESTO || codigo === CODIGO_AMBOS
  if (cayeronRepetidos) {
    const nombres = plan.repetir.map((s) => s.replace(/^e2e\//, '')).join(', ')
    console.log(
      `cae al repetir: es de la rama, no intermitente. Se arregla antes de publicar y no se anota en PENDIENTES como intermitente: ${nombres}`,
    )
    for (const l of caidosDeRepeticion(plan.repetir)) console.log(`  ${l}`)
  }
  if (cayeronResto) console.log('cayeron otros e2e afectados: ver arriba y e2e-fallos/')
  // Los códigos propios del guion (81–83) salen como 1: el de `pnpm test:e2e` y Playwright.
  process.exitCode = [CODIGO_REPETIDO, CODIGO_RESTO, CODIGO_AMBOS].includes(codigo) ? 1 : codigo
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  principal(process.argv.slice(2))
}
