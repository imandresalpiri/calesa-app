// Las URLs y los parámetros que una rama quita, para hallar los specs que todavía los escriben (`e2e-afectados.mjs`, clase «quitado de la
// URL»). Quitar una URL no es quitar un texto visible: ningún texto cambia y el spec cae igual (`goto` a una página que ya no existe,
// `?pestana=` que ya nadie lee). Puro; se prueba en `e2e-afectados-urls.test.ts`.
import { patronDeUrl, urlDe } from './pantallas.mjs'

const COMENTARIO = /^\s*(?:\/\/|\/\*|\*)/
// Nombres que no dicen de qué parámetro se habla.
const GENERICOS = new Set(['id'])
const ES_PAGINA = /^src\/app\/.+\/(?:page\.tsx|route\.ts)$/
// Los archivos que dicen qué parámetros lee una pantalla: su página y las rutas que otros enlazan.
const DICE_SUS_PARAMETROS = /^src\/app\/.+\/(?:page|layout)\.tsx$|^src\/(?:.+\/)?rutas\.ts$/
const ES_DE_RUTAS = /^src\/(?:.+\/)?rutas\.ts$/

const DE_LA_CONSULTA = String.raw`(?:parametros|searchParams|sp|consulta|query)\w*`
// Cómo una línea lee un parámetro de la URL: `parametros['x']`, `searchParams.get('x')`, `searchParams.x`, `const { x } = await searchParams`,
// `?x=` o `&x=` en un literal y la clave de una constante (`CLAVE_DE_VISTA = 'vista'`).
const LECTURAS = [
  [new RegExp(String.raw`\b${DE_LA_CONSULTA}\s*\[\s*(['"])(\w+)\1\s*\]`, 'g'), 2],
  [
    new RegExp(
      String.raw`\b${DE_LA_CONSULTA}\.(?:get|getAll|has|set|delete|append)\(\s*(['"])(\w+)\1`,
      'g',
    ),
    2,
  ],
  [
    /\bsearchParams\.(?!(?:get|getAll|has|set|delete|append|toString|size|entries|keys|values|forEach)\b)(\w+)/g,
    1,
  ],
  [/\bCLAVE_DE_\w+\s*=\s*(['"])(\w+)\1/g, 2],
]
const POR_DESESTRUCTURA = /\{([^{}]*)\}\s*=\s*(?:await\s+)?(?:searchParams|parametros)\b/g
const EN_UN_LITERAL = /[?&](\w{2,})=/g

/** Los parámetros de la URL que una línea de código lee o escribe. */
export function parametrosDeLaLinea(linea, enLiterales = true) {
  if (COMENTARIO.test(linea)) return []
  const nombres = []
  for (const [patron, grupo] of LECTURAS)
    for (const m of linea.matchAll(patron)) nombres.push(m[grupo] ?? '')
  for (const m of linea.matchAll(POR_DESESTRUCTURA))
    for (const parte of (m[1] ?? '').split(',')) nombres.push(/^\s*(\w+)/.exec(parte)?.[1] ?? '')
  if (enLiterales && /['"`]/.test(linea))
    for (const m of linea.matchAll(EN_UN_LITERAL)) nombres.push(m[1] ?? '')
  return [...new Set(nombres.filter((n) => n.length >= 2 && !GENERICOS.has(n)))]
}

const parametrosDe = (lineas, enLiterales = true) =>
  new Set(lineas.flatMap((l) => parametrosDeLaLinea(l, enLiterales)))

const LITERAL_DE_RUTA = /(['"`])(\/[A-Za-z][\w\-/[\]]*)(\?[\w=&%-]+)?\1/g

/** Las rutas escritas como literal en las líneas de un `rutas.ts`: `/a/b` y, de `/a?x=y`, también su consulta. */
export function rutasDeLasLineas(lineas) {
  const rutas = new Set()
  for (const linea of lineas) {
    if (COMENTARIO.test(linea)) continue
    for (const m of linea.matchAll(LITERAL_DE_RUTA)) rutas.add(`${m[2] ?? ''}${m[3] ?? ''}`)
  }
  return rutas
}

const escapar = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Cómo un spec escribe un parámetro: `?x=` o `&x=`. */
export const patronDeParametro = (nombre) => new RegExp(String.raw`[?&]${escapar(nombre)}=`)

/**
 * Lo que la rama quita de las URLs: las páginas (`page.tsx`, `route.ts`) que ya no existen, las rutas que un `rutas.ts` deja de nombrar y
 * los parámetros que una página o un `rutas.ts` dejó de leer (y ya no menciona). Un parámetro lo escriben también specs de pantallas que
 * lo siguen leyendo: `clases.mjs` sólo lleva a los de las pantallas tocadas. Cada uno con el patrón con que un spec lo escribe.
 *
 * @param {{ archivos: string[], cambios: Record<string, { agregadas: string[], quitadas: string[] }>,
 *   leer: (archivo: string) => string | null }} o
 * @returns {{ clase: 'url' | 'parametro', que: string, patron: RegExp, archivos: string[] }[]}
 */
export function urlsQuitadas({ archivos, cambios, leer }) {
  const encontrados = new Map()
  const sumar = (clase, que, patron, archivo) => {
    const clave = `${clase} ${que}`
    const antes = encontrados.get(clave)
    if (antes) antes.archivos.push(archivo)
    else encontrados.set(clave, { clase, que, patron, archivos: [archivo] })
  }
  for (const archivo of archivos) {
    if (!archivo.startsWith('src/')) continue
    const borrado = leer(archivo) === null
    if (borrado && ES_PAGINA.test(archivo)) {
      const url = urlDe(archivo)
      if (url !== '/') sumar('url', url, patronDeUrl(url), archivo)
    }
    const quitadas = cambios[archivo]?.quitadas ?? []
    if (quitadas.length === 0) continue
    const hoy = (leer(archivo) ?? '').split('\n')
    if (ES_DE_RUTAS.test(archivo)) {
      const siguen = rutasDeLasLineas(hoy)
      for (const ruta of rutasDeLasLineas(quitadas)) {
        if (siguen.has(ruta)) continue
        const [camino = '', consulta] = ruta.split('?')
        if (consulta)
          sumar('url', `${camino}?${consulta}`, new RegExp(`[?&]${escapar(consulta)}`), archivo)
        else sumar('url', camino, patronDeUrl(camino), archivo)
      }
    }
    if (!DICE_SUS_PARAMETROS.test(archivo)) continue
    // Lo que un `rutas.ts` escribe en un literal (`/a?x=y`) ya es una URL quitada: no se cuenta otra vez como parámetro.
    const enLiterales = !ES_DE_RUTAS.test(archivo)
    const siguen = parametrosDe(hoy, enLiterales)
    for (const nombre of parametrosDe(quitadas, enLiterales))
      if (!siguen.has(nombre)) sumar('parametro', `?${nombre}=`, patronDeParametro(nombre), archivo)
  }
  return [...encontrados.values()]
}
