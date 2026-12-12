// El vencimiento AP de un proyecto (la columna «Vencimiento AP» de la hoja «Pedidos»): un día por proyecto, nulo si no se sabe. Se guarda sólo por `repuesto_proyecto_ap_guardar`, con la
// versión que se vio. Puro: los textos y cómo se dice lo que la base rechaza.
import type { ResultadoDeAccion } from '@/shared/lib/enviar-accion'
import { errorDePostgrest } from '@/shared/lib/errores'

export const SIN_PERMISO_PARA_EL_VENCIMIENTO_AP =
  'No tienes permiso para cambiar el vencimiento AP de un proyecto.'
export const AP_GUARDADO_CONFLICTO =
  'Otra persona cambió este proyecto. Recarga para ver el vencimiento AP de ahora.'
export const MENSAJE_DEL_VENCIMIENTO_AP = 'Escribe el vencimiento AP como día, mes y año.'

/** Lo que se pide guardar: el día (ISO `AAAA-MM-DD`; nulo lo vacía) y la versión del proyecto que se vio. */
export type PedidoDelVencimientoAp = {
  proyectoId: string
  apVenceEl: string | null
  actualizadoEn: string
}

/** Lo que devuelve la base: la versión nueva del proyecto (la misma si el día no cambió) y el día guardado. */
export type VencimientoAp = { id: string; actualizadoEn: string; apVenceEl: string | null }

export type ErrorDelVencimientoAp = { code?: string | null; message: string; hint?: string | null }

/** Un `PT409` es un conflicto (la versión cambió, o el proyecto ya no está o no se ve) y conserva el texto de la base; cerrado (23514) dice que hay que reabrirlo; sin permiso, el texto propio. */
export function rechazoDelVencimientoAp(error: ErrorDelVencimientoAp): ResultadoDeAccion<never> {
  if (error.code === '42501') {
    return {
      ok: false,
      error: { codigo: 'sin_permiso', mensaje: SIN_PERMISO_PARA_EL_VENCIMIENTO_AP },
    }
  }
  // Un día que no existe no llega a la función: `date` lo rechaza al convertir (22007, 22008).
  if (error.code === '22007' || error.code === '22008') {
    return {
      ok: false,
      error: { codigo: 'regla', mensaje: MENSAJE_DEL_VENCIMIENTO_AP },
      porCampo: { apVenceEl: MENSAJE_DEL_VENCIMIENTO_AP },
    }
  }
  const app = errorDePostgrest({ code: error.code ?? null, message: error.message })
  if (app.codigo === 'conflicto' && error.message.trim() === '') {
    return { ok: false, error: { codigo: 'conflicto', mensaje: AP_GUARDADO_CONFLICTO } }
  }
  return { ok: false, error: app }
}
