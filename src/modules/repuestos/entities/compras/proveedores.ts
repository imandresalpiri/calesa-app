import { z } from 'zod'

// El proveedor de varios ítems a la vez, para la tabla del proyecto: el de la compra viva más reciente de cada uno (`repuestos_proveedores_de_items`, el espejo en la base de
// `proveedorDeLaUltimaCompra`). Es un costo: sólo con `repuestos.costos.ver`; sin él la action no llama a la base y la base devuelve vacío. Puro.

/** Por id de ítem, su proveedor: nulo si no tiene compras o la última no lo dice. Un ítem que no está (eliminado, de otro proyecto que no se ve) no tiene clave. */
export type ProveedoresDeItems = Readonly<Record<string, string | null>>

const esquema = z.array(z.object({ item_id: z.guid(), proveedor: z.string().nullable() }))

/** Las filas de la base como un registro por ítem; nulo si no tienen la forma esperada. */
export function proveedoresDesde(datos: unknown): ProveedoresDeItems | null {
  const leido = esquema.safeParse(datos)
  if (!leido.success) return null
  return Object.fromEntries(
    leido.data.map((f) => {
      const proveedor = f.proveedor?.trim() ?? ''
      return [f.item_id, proveedor === '' ? null : proveedor]
    }),
  )
}
