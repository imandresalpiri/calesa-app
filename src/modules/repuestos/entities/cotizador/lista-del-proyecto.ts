// Lo que dibuja la pestaña «Cotizaciones» de un proyecto además de la fila de la cotización (T930): cuántos repuestos lleva en cada bloque y quién la creó.
// Puro: la lectura (`infra/cotizador/cotizaciones.ts`) arma las filas con `filasDeLaListaDesde` y la pantalla las reparte con `repartirLaLista`. Un conteo que
// no se pudo leer es nulo (la tarjeta no lo dice), nunca 0.
import { z } from 'zod'
import {
  COLUMNAS_DE_COTIZACION,
  aFilaDeCotizacion,
  camposDeCotizacion,
  type FilaDeCotizacion,
} from './cotizacion'

// La cotización con sus líneas (sólo el bloque de cada una: la base no guarda más de 200 por cotización, así que lo leído no crece con la tabla) y quien la creó.
export const COLUMNAS_DE_LA_LISTA = `${COLUMNAS_DE_COTIZACION}, creador:perfiles!repuestos_cotizaciones_creado_por_fkey(nombre), lineas:repuestos_cotizaciones_lineas(bloque)`

export type FilaDeLaLista = FilaDeCotizacion & {
  // Repuestos (líneas) por bloque.
  importados: number
  locales: number
  // El nombre de quien la creó; nulo si ya no está o no se ve.
  creadaPor: string | null
}

const esquemaDeFila = z.object({
  ...camposDeCotizacion,
  creador: z.object({ nombre: z.string() }).nullable(),
  lineas: z.array(z.object({ bloque: z.enum(['importado', 'local']) })),
})

/** Las filas de la lista con sus conteos; nulo si alguna no tiene la forma esperada. */
export function filasDeLaListaDesde(datos: unknown): FilaDeLaLista[] | null {
  const leido = z.array(esquemaDeFila).safeParse(datos)
  if (!leido.success) return null
  return leido.data.map((f) => ({
    ...aFilaDeCotizacion(f),
    importados: f.lineas.filter((l) => l.bloque === 'importado').length,
    locales: f.lineas.filter((l) => l.bloque === 'local').length,
    creadaPor: f.creador?.nombre.trim() || null,
  }))
}

/** «6 importados · 2 locales»; un bloque vacío no se nombra y sin repuestos dice «Sin repuestos». */
export function textoDeLosRepuestos(importados: number, locales: number): string {
  const partes = [
    importados > 0
      ? `${String(importados)} ${importados === 1 ? 'importado' : 'importados'}`
      : null,
    locales > 0 ? `${String(locales)} ${locales === 1 ? 'local' : 'locales'}` : null,
  ].filter((p) => p !== null)
  return partes.length === 0 ? 'Sin repuestos' : partes.join(' · ')
}

/** «8 repuestos» o «1 repuesto». */
export function totalDeRepuestos(importados: number, locales: number): string {
  const n = importados + locales
  return n === 0 ? 'Sin repuestos' : `${String(n)} ${n === 1 ? 'repuesto' : 'repuestos'}`
}

/** La aceptada (si hay) va arriba sola; las demás en su orden (la más nueva primero) con las anuladas al final. */
export function repartirLaLista(filas: readonly FilaDeLaLista[]): {
  aceptada: FilaDeLaLista | null
  demas: FilaDeLaLista[]
} {
  const aceptada = filas.find((f) => f.estado === 'aceptada') ?? null
  const resto = filas.filter((f) => f !== aceptada)
  return {
    aceptada,
    demas: [
      ...resto.filter((f) => f.estado !== 'anulada'),
      ...resto.filter((f) => f.estado === 'anulada'),
    ],
  }
}
