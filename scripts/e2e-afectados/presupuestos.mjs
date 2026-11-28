// Los specs de presupuesto (JS en frío, nodos del DOM, bytes y la tarea de oro) de las pantallas que una rama toca: entran siempre en
// `e2e-afectados.mjs`, sin contar para el tope. Tocar el marco los lleva todos. Pura; se prueba en `e2e-afectados.test.ts`.
import { basename } from 'node:path'

import { patronDeUrl, urlDe } from './pantallas.mjs'

// Un spec que mide el JS en frío o los nodos del DOM de una pantalla, y el que recorre la tabla de JS por ruta.
export const MIDE_PRESUPUESTO =
  /soporte\/(?:presupuestos|js-en-frio)\b|querySelectorAll\(\s*['"`]\*['"`]\s*\)\.length/
// La tarea de oro de una pantalla (`docs/UX.md` › «Tareas de oro»): el spec que estima la hora de una persona (KLM) y falla si pasa su meta.
export const ES_TAREA_DE_ORO = /\bklm\b/i
const USA_LA_TABLA_DE_JS = /\bPRESUPUESTO_DE_JS_EN_KB\b/

const sinNombres = (url) => url.replace(/\[[^\]]+\]/g, '[]')

/**
 * Los specs que miden el presupuesto de una pantalla tocada. Una pantalla es la URL de su carpeta en `src/app/`; el spec la nombra, o
 * es el de la tabla de JS por ruta (`e2e/soporte/presupuestos.ts`) y la tabla la lista. La tarea de oro (KLM) de una pantalla tocada
 * entra como un presupuesto más: el spec nombra su ruta. Un archivo que llega al marco lleva todos los que miden un presupuesto propio
 * (`MIDE_PRESUPUESTO`, con tope propio cada uno) y todas las tareas de oro; uno que llega a más rutas de las que un barril deja saber,
 * sólo al spec de la tabla.
 *
 * @param {{ specs: string[], leer: (a: string) => string | null, archivosDeSrc: string[],
 *   alcanceDe: (a: string) => { todaPantalla: boolean, app: string[] } }} o
 * @returns {{ spec: string, razon: string }[]}
 */
export function presupuestosDeLasPantallas({ specs, leer, archivosDeSrc, alcanceDe }) {
  const miden = specs.filter((s) => MIDE_PRESUPUESTO.test(leer(s) ?? ''))
  const deOro = specs.filter((s) => ES_TAREA_DE_ORO.test(leer(s) ?? ''))
  if (miden.length === 0 && deOro.length === 0) return []
  const tocadas = new Map() // url → archivo de src/ por el que se llega
  let marco = null // el archivo que llega al marco
  let granTocado = null // el que llega a más rutas de las que se dejan nombrar
  for (const archivo of archivosDeSrc) {
    const alcance = alcanceDe(archivo)
    if (alcance.marco) marco ??= archivo
    else if (alcance.todaPantalla) granTocado ??= archivo
    else for (const a of alcance.app) if (urlDe(a) !== '/') tocadas.set(urlDe(a), archivo)
  }
  const tabla = leer('e2e/soporte/presupuestos.ts') ?? ''
  const clavesDeLaTabla = new Set(
    [...tabla.matchAll(/^\s*'(\/[^']*)':/gm)].map((m) => sinNombres(m[1] ?? '')),
  )
  const encontrados = []
  for (const spec of miden) {
    const texto = leer(spec) ?? ''
    const porTabla = USA_LA_TABLA_DE_JS.test(texto)
    let razon = marco
      ? `el marco: ${marco}`
      : granTocado && porTabla
        ? `toda pantalla: ${granTocado}`
        : null
    for (const [url, archivo] of razon ? [] : tocadas) {
      if (porTabla ? clavesDeLaTabla.has(sinNombres(url)) : patronDeUrl(url).test(texto)) {
        razon = `${url} (${archivo})`
        break
      }
    }
    if (razon) encontrados.push({ spec, razon, clase: 'presupuesto' })
  }
  // La tarea de oro de cada pantalla tocada: su spec nombra la ruta (la primera parte de la URL) o empieza con ella.
  const rutas = new Map() // primer segmento → url
  for (const url of tocadas.keys()) rutas.set(url.split('/')[1] ?? '', url)
  for (const spec of deOro) {
    if (encontrados.some((e) => e.spec === spec)) continue
    const texto = leer(spec) ?? ''
    let razon = marco ? `el marco: ${marco}` : null
    for (const [ruta, url] of razon ? [] : rutas) {
      if (
        ruta &&
        (basename(spec).startsWith(ruta) || new RegExp(`['"\x60]/${ruta}\\b`).test(texto))
      ) {
        razon = `${url} (${tocadas.get(url)})`
        break
      }
    }
    if (razon) encontrados.push({ spec, razon, clase: 'oro' })
  }
  return encontrados
}
