// Las clases de lo que un cambio rompe y `src/` no deja ver (T654), que `eleccion.mjs` pone antes de lo de un archivo compartido: una URL
// o un parámetro que la rama quita y un spec todavía escribe; lo que una migración crea o redefine (los specs que lo nombran y los de su
// módulo); y un texto que la rama agrega donde un spec compara una lista exacta. Puro; se prueban en `e2e-afectados-urls.test.ts`,
// `-migraciones.test.ts` y `-listas.test.ts`.
import { basename } from 'node:path'

import { textosDeLasListas } from './listas.mjs'
import { migracionesDelDiff } from './migraciones.mjs'
import { urlsQuitadas } from './quitados.mjs'
import { defectosDelDiff, semillasDelDiff } from './semilla.mjs'
import { esFuenteDeSrc, textosDeLasLineas } from './textos.mjs'

// Por encima de lo de un compartido (`PUNTOS` de `eleccion.mjs`: ≤ 100) y por debajo de un spec que cambió (1000).
export const PUNTOS_DE_CLASE = {
  urlQuitada: 600, // el spec escribe una URL que la rama quita
  paramQuitado: 300, // … o un parámetro, en una pantalla que la rama toca…
  masDeUnParametro: 100, // … más esto por cada otro parámetro quitado que el spec escribe (hasta 6)
  migracionNombra: 600, // el spec nombra una función o tabla que la migración crea o redefine
  migracionModulo: 500, // … o es del módulo que las usa
  migracionPalabra: 8, // por cada vez que el spec dice una palabra del nombre de lo que la migración crea (hasta 8 por palabra y 99 en total)
  palabraTope: 8,
  palabrasTope: 99,
  listaExacta: 450, // compara una lista exacta de textos en la pantalla donde la rama agrega uno…
  semillaNombra: 550, // la semilla cambia datos de una tabla (o un literal) que el spec nombra
  defectoNombra: 550, // un valor por defecto que la pantalla abre cambia y el spec escribe su literal
  listaComparte: 30, // … más esto por cada texto de la lista que también está en el archivo del texto nuevo (hasta 6)
}
const P = PUNTOS_DE_CLASE
// `diseno` también es «diseño»: la ñ no entra en un nombre de función.
const acentos = (p) => p.replace(/n(?=o)/g, '[nñ]')

/**
 * @param {{ archivos: string[], cambios: Record<string, { agregadas: string[], quitadas: string[] }>, specs: string[], fuentes: string[],
 *   leer: (a: string) => string | null, dondeBuscar: { a: string, texto: string }[], llegaA: (archivos: string[]) => string[],
 *   agregados: Map<string, Set<string>>, comun: number, enPantallaTocada: (spec: string) => boolean,
 *   alcanceDe: (a: string) => { todaPantalla: boolean, enPantalla: Set<string> } }} o
 */
export function clasesDeLoQueSrcNoDeja(o) {
  const { archivos, cambios, specs, fuentes, leer, dondeBuscar, llegaA, agregados } = o
  // Los specs que escriben el patrón, ellos mismos o por un ayudante. Uno que llega a más de los que se dejan atrapar (lo dice un ayudante
  // que casi todos importan) sólo lleva a los que lo escriben ellos.
  const specsQue = (patron) => {
    const todos = llegaA(dondeBuscar.filter((d) => patron.test(d.texto)).map((d) => d.a))
    return todos.length > o.comun ? todos.filter((s) => patron.test(leer(s) ?? '')) : todos
  }
  const porClase = new Map() // spec → { clase: { puntos, razon } }: una razón por clase, la más fuerte
  const deClase = (spec, clase, puntos, razon) => {
    const hechas = porClase.get(spec) ?? {}
    if ((hechas[clase]?.puntos ?? 0) < puntos) hechas[clase] = { puntos, razon }
    porClase.set(spec, hechas)
  }

  // URLs y parámetros que la rama quita.
  const urls = urlsQuitadas({ archivos, cambios, leer }).map((u) => {
    const llega = specsQue(u.patron)
    // Un parámetro lo escriben specs de pantallas que todavía lo leen: sólo cuentan los de una pantalla que la rama toca.
    const deAca = u.clase === 'url' ? llega : llega.filter(o.enPantallaTocada)
    return {
      clase: u.clase,
      que: u.que,
      archivos: u.archivos,
      specs: deAca,
      fuera: llega.length - deAca.length,
    }
  })
  const parametros = new Map() // spec → los parámetros quitados que escribe
  for (const u of urls)
    for (const spec of u.specs) {
      if (u.clase === 'url') deClase(spec, 'url', P.urlQuitada, `quitado ${u.que}`)
      else parametros.set(spec, [...(parametros.get(spec) ?? []), u.que])
    }
  // Varios parámetros quitados en un mismo spec son más evidencia que uno.
  for (const [spec, ques] of parametros)
    deClase(
      spec,
      'url',
      P.paramQuitado + P.masDeUnParametro * (Math.min(ques.length, 6) - 1),
      `quitado ${ques.slice(0, 3).join(', ')}`,
    )

  // Migraciones: lo que nombra lo que crean o redefinen y los de su módulo.
  const migraciones = migracionesDelDiff({ archivos, specs, fuentes, leer, specsQue })
  for (const m of migraciones) {
    for (const { nombre, specs: llega } of m.delNombre)
      for (const spec of llega)
        deClase(spec, 'migración', P.migracionNombra, `migración: nombra ${nombre}`)
    for (const { modulo, specs: llega } of m.delModulo)
      for (const spec of llega) {
        // Los del módulo, el que más dice lo que la migración crea primero (`diseno` trece veces en `planilla-guardar`).
        const texto = leer(spec) ?? ''
        const dichas = m.palabras
          .filter((p) => !modulo.startsWith(p))
          .reduce(
            (n, p) =>
              n +
              Math.min(
                P.palabraTope,
                (texto.match(new RegExp(`\\b${acentos(p)}`, 'gi')) ?? []).length,
              ),
            0,
          )
        deClase(
          spec,
          'migración',
          P.migracionModulo + Math.min(P.palabrasTope, dichas * P.migracionPalabra),
          `migración: módulo ${modulo}`,
        )
      }
  }
  // Sin un nombre que un spec o un módulo conozca: los del módulo `db`, si los hay.
  const sinNombres = migraciones.filter((m) => m.sinNombres).map((m) => m.archivo)
  const delDb = sinNombres.length > 0 ? specs.filter((s) => basename(s).startsWith('db')) : []
  for (const spec of delDb) deClase(spec, 'migración', P.migracionModulo, 'migración: módulo db')

  // Listas exactas: un texto agregado lleva los specs de su pantalla que comparan una lista exacta; pesan más los que listan textos del
  // mismo archivo (la lista de ese menú, no otra).
  const deLaLista = new Map() // spec → los textos de las listas exactas que compara
  for (const d of dondeBuscar) {
    const textos = textosDeLasListas(d.texto)
    if (textos.size === 0) continue
    for (const spec of llegaA([d.a]))
      deLaLista.set(spec, new Set([...(deLaLista.get(spec) ?? []), ...textos]))
  }
  const delArchivo = new Map()
  const textosDe = (a) => {
    if (!delArchivo.has(a))
      delArchivo.set(a, new Set(textosDeLasLineas((leer(a) ?? '').split('\n'))))
    return delArchivo.get(a)
  }
  const listas = []
  for (const [texto, deArchivos] of agregados) {
    const llega = new Map() // spec → los textos que comparte con el archivo
    for (const a of deArchivos) {
      const alcance = o.alcanceDe(a)
      for (const [spec, items] of deLaLista) {
        if (!alcance.todaPantalla && !alcance.enPantalla.has(spec)) continue
        const comparte = [...items].filter((t) => textosDe(a).has(t) && t !== texto).length
        llega.set(spec, Math.max(llega.get(spec) ?? 0, comparte))
      }
    }
    if (llega.size === 0) continue
    listas.push({ texto, specs: [...llega.keys()].sort() })
    for (const [spec, comparte] of llega)
      deClase(
        spec,
        'lista',
        P.listaExacta + P.listaComparte * Math.min(comparte, 6),
        `lista exacta, la rama agrega «${texto}»`,
      )
  }

  // Semilla: los datos que la rama cambia bajo cualquier pantalla.
  const semillas = semillasDelDiff({ archivos, cambios, leer, specsQue, specs })
  for (const m of semillas)
    for (const spec of m.specs)
      deClase(
        spec,
        'semilla',
        P.semillaNombra,
        `semilla ${basename(m.archivo)}: ${[...m.tablas, ...m.literales].slice(0, 3).join(', ')}`,
      )

  // Valores por defecto: la vista inicial de una pantalla que la rama cambia; entran los specs de esa pantalla que escriben el literal.
  const defectos = defectosDelDiff({ archivos, cambios, esFuente: esFuenteDeSrc })
  for (const d of defectos) {
    const deAca = o.alcanceDe(d.archivo).enRutas
    for (const spec of deAca) {
      const texto = leer(spec) ?? ''
      const dicho = d.literales.find((l) => texto.includes(l))
      if (dicho)
        deClase(
          spec,
          'defecto',
          P.defectoNombra,
          `valor por defecto de ${basename(d.archivo)}: «${dicho}»`,
        )
    }
  }
  return { porClase, urls, migraciones, sinNombres, delDb, listas, semillas, defectos }
}
