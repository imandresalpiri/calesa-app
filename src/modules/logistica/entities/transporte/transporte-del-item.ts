import { z } from 'zod'

// El transporte de un ítem de repuesto, escrito desde la tabla de su proyecto (la columna de la hoja «Pedidos»: N.º de contenedor, salida, llegada estimada y notas). Es el mismo
// `transportes` de un vehículo (`transporte_guardar` con `p_repuesto`), pero lo pide `repuestos.editar`: el ítem no tiene panel de logística propio. Puro: textos y lo que lee el
// selector del contenedor.

export const SIN_PERMISO_PARA_EL_TRANSPORTE_DEL_ITEM =
  'No tienes permiso para editar el transporte de los repuestos.'

/** Un contenedor que se ofrece para el ítem: del origen del vehículo de su proyecto (sin origen en uno externo). */
export type ContenedorParaElItem = { id: string; numero: string }

export type ContenedoresParaElItem = { filas: ContenedorParaElItem[]; hayMas: boolean }

const esquema = z.object({
  contenedores: z.array(z.object({ id: z.guid(), numero: z.string() })),
  hay_mas: z.boolean(),
})

/** Lo que devuelve `contenedores_para_el_item`; nulo si no tiene la forma esperada. */
export function contenedoresParaElItemDesde(datos: unknown): ContenedoresParaElItem | null {
  const leido = esquema.safeParse(datos)
  return leido.success ? { filas: leido.data.contenedores, hayMas: leido.data.hay_mas } : null
}
