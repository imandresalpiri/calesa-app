// Los vehículos que se ofrecen en una lista para elegir desde la pantalla de otro módulo (el alta de un proyecto de repuestos): lo que dibuja su fila. Puro.
import { z } from 'zod'

export type VehiculoParaElegir = {
  id: string
  origenId: string
  titulo: string
  marca: string | null
  modelo: string | null
  anio: number | null
  vin: string | null
  lote: string | null
  // El lead vinculado (nulo si no tiene). Si quien mira lo ve se sabe al leer su nombre.
  leadId: string | null
  creadoEn: string
  portadaRuta: string | null
}

export const COLUMNAS_PARA_ELEGIR =
  'id, origen_id, titulo, marca, modelo, anio, vin, lote, lead_id, creado_en'

const columnas = {
  id: z.guid(),
  origen_id: z.guid(),
  titulo: z.string(),
  marca: z.string().nullable(),
  modelo: z.string().nullable(),
  anio: z.number().nullable(),
  vin: z.string().nullable(),
  lote: z.string().nullable(),
  lead_id: z.guid().nullable(),
  creado_en: z.string(),
}

// Lo que devuelve `vehiculos_inventario()`: la portada ya viene como una columna.
const delInventario = z.array(z.object({ ...columnas, portada_ruta: z.string().nullable() }))
// Lo que devuelve la tabla, con la portada embebida (`FILTRO_DE_PORTADA`).
const deLaTabla = z.array(
  z.object({ ...columnas, vehiculos_imagenes: z.array(z.object({ ruta_miniatura: z.string() })) }),
)

type Fila = z.infer<z.ZodObject<typeof columnas>>

function elegible(fila: Fila, portadaRuta: string | null): VehiculoParaElegir {
  return {
    id: fila.id,
    origenId: fila.origen_id,
    titulo: fila.titulo,
    marca: fila.marca,
    modelo: fila.modelo,
    anio: fila.anio,
    vin: fila.vin,
    lote: fila.lote,
    leadId: fila.lead_id,
    creadoEn: fila.creado_en,
    portadaRuta,
  }
}

/** Las filas de `vehiculos_inventario()`; nulo si no tienen la forma esperada. */
export function paraElegirDelInventario(filas: unknown): VehiculoParaElegir[] | null {
  const leidas = delInventario.safeParse(filas)
  return leidas.success ? leidas.data.map((fila) => elegible(fila, fila.portada_ruta)) : null
}

/** Las filas de la tabla con su portada; nulo si no tienen la forma esperada. */
export function paraElegirDeLaTabla(filas: unknown): VehiculoParaElegir[] | null {
  const leidas = deLaTabla.safeParse(filas)
  return leidas.success
    ? leidas.data.map((fila) => elegible(fila, fila.vehiculos_imagenes[0]?.ruta_miniatura ?? null))
    : null
}

// Los instantes llegan de la base con el mismo formato y huso: se comparan como texto, sin perder los microsegundos que `Date` perdería.
function deLoMasNuevo(a: VehiculoParaElegir, b: VehiculoParaElegir): number {
  if (a.creadoEn !== b.creadoEn) return a.creadoEn < b.creadoEn ? 1 : -1
  return a.id < b.id ? 1 : -1
}

/**
 * Una sola página con las lecturas de varios orígenes (cada una de hasta `tope` + 1, en el orden del inventario): los `tope` más recientes de todos y si queda
 * alguno fuera.
 */
export function masRecientes(
  lecturas: readonly (readonly VehiculoParaElegir[])[],
  tope: number,
): { filas: VehiculoParaElegir[]; hayMas: boolean } {
  const todos = lecturas.flat().sort(deLoMasNuevo)
  return { filas: todos.slice(0, tope), hayMas: todos.length > tope }
}
