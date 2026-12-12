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

/** Lo que el popover «Transporte del repuesto» sabe del transporte guardado del ítem. */
export type TransporteGuardadoDelItem = {
  sigueAlVehiculo: boolean
  contenedor: { numero: string } | null
  embarque: object | null
  // ISO `AAAA-MM-DD`.
  zarpeEl: string | null
  etaEl: string | null
} | null

/** Lo escrito en el popover: un campo vacío es «sin dato». */
export type BorradorDeTransporteDelItem = { contenedor: string; zarpe: string; eta: string }

/** Si las fechas se escriben acá: no si van con el vehículo ni si el contenedor va en un embarque (son las de él). */
export function fechasSeEscribenAca(transporte: TransporteGuardadoDelItem): boolean {
  return !(transporte?.sigueAlVehiculo ?? false) && transporte?.embarque == null
}

/**
 * Sólo lo que cambió respecto de lo guardado (`transporte_guardar` no admite claves de más): el contenedor, salvo que vaya con el vehículo, y las fechas, salvo que sean del embarque o del
 * vehículo. Un campo vaciado manda `null`. Sin cambios, `{}`.
 */
export function cambiosDeTransporteDelItem(
  guardado: TransporteGuardadoDelItem,
  borrador: BorradorDeTransporteDelItem,
): CambiosDeTransporteDelItem {
  return {
    ...cambioDelContenedor(guardado, borrador.contenedor.trim()),
    ...(fechasSeEscribenAca(guardado)
      ? {
          ...cambioDeFecha('zarpe_el', guardado?.zarpeEl ?? null, borrador.zarpe),
          ...cambioDeFecha('eta_el', guardado?.etaEl ?? null, borrador.eta),
        }
      : {}),
  }
}

export type CambiosDeTransporteDelItem = {
  contenedor?: string | null
  zarpe_el?: string | null
  eta_el?: string | null
}

function cambioDelContenedor(guardado: TransporteGuardadoDelItem, escrito: string) {
  if (guardado?.sigueAlVehiculo ?? false) return {}
  if (escrito === (guardado?.contenedor?.numero ?? '')) return {}
  return { contenedor: escrito === '' ? null : escrito }
}

function cambioDeFecha<C extends 'zarpe_el' | 'eta_el'>(
  clave: C,
  guardada: string | null,
  escrita: string,
): { [K in C]?: string | null } {
  return escrita === (guardada ?? '')
    ? {}
    : ({ [clave]: escrita || null } as { [K in C]?: string | null })
}
