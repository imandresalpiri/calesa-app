// Los modales de «Qué falta» en la URL: `?panel=que-falta&destino=<fase>` (los requisitos de un destino) y `?panel=mover&destino=<fase>` (la nota y mover). En el panel de un ítem de
// repuesto `?panel=` cerraría el panel: ahí la clave es `?dialogo=`. Mientras hay otra capa encima (el drawer de una tarjeta, «Pedirlo», el panel de un pago) el modal se aparta y la URL
// lo conserva. Puro.
import { CLAVE_DE_DIALOGO_DEL_ITEM } from '@/shared/lib/filtros'
import type { NodoDeLaCadena } from './cadena'
import type { FaseVista } from './fase-vista'
import { CLAVE_DE_PEDIR } from './textos'

export const DIALOGO_QUE_FALTA = 'que-falta'
export const DIALOGO_MOVER = 'mover'
export const CLAVE_DEL_DIALOGO = 'panel'
export const CLAVE_DEL_DIALOGO_DEL_ITEM = CLAVE_DE_DIALOGO_DEL_ITEM
/** La misma clave con la que el botón del siguiente abre el panel de un ítem ya con su destino (`?item=<id>&destino=<fase>`). */
export const CLAVE_DEL_DESTINO = 'destino'

export type TipoDeDialogo = typeof DIALOGO_QUE_FALTA | typeof DIALOGO_MOVER
export type DialogoDeQueFalta = { tipo: TipoDeDialogo; destino: string }

export function claveDelDialogo(
  unidad: 'vehiculo' | 'repuesto',
): typeof CLAVE_DEL_DIALOGO | typeof CLAVE_DEL_DIALOGO_DEL_ITEM {
  return unidad === 'repuesto' ? CLAVE_DEL_DIALOGO_DEL_ITEM : CLAVE_DEL_DIALOGO
}

const esDialogo = (valor: string | null): valor is TipoDeDialogo =>
  valor === DIALOGO_QUE_FALTA || valor === DIALOGO_MOVER

/** El modal que pide la URL: uno de los dos y con destino; cualquier otra cosa, ninguno. */
export function dialogoPedido(
  valor: string | null,
  destino: string | null,
): DialogoDeQueFalta | null {
  return esDialogo(valor) && destino ? { tipo: valor, destino } : null
}

export type CapasDeLaUrl = {
  panel: string | null
  // El drawer de una tarjeta en la página (`?hueco=`) y en un drawer (`?seccion=`).
  hueco: string | null
  seccion: string | null
  pedir: string | null
}

export const CLAVES_DE_LAS_CAPAS = ['hueco', 'seccion', CLAVE_DE_PEDIR] as const

/** ¿Hay otra cosa encima de «Qué falta»? `?hueco=que-falta` no es un drawer: es «Qué falta» mismo. */
export function hayOtraCapa({ panel, hueco, seccion, pedir }: CapasDeLaUrl): boolean {
  if (hueco !== null && hueco !== 'que-falta') return true
  if (seccion !== null || pedir !== null) return true
  return panel !== null && !esDialogo(panel)
}

export type ContenidoDelModal =
  | { tipo: 'destino'; vista: TipoDeDialogo; destino: string }
  | { tipo: 'indirecta'; nodo: NodoDeLaCadena & { faseId: string }; primero: string | null }
  | { tipo: 'pasada'; nodo: NodoDeLaCadena }
  // Una fase de la cadena que falta, mientras «Qué falta» aún no dice si es un destino.
  | { tipo: 'sin_saber'; nombre: string }

/** Lo que el modal muestra: el pedido por la URL manda; sin él, la fase que se mira en la cadena (`fase`); la actual, nada. */
export function contenidoDelModal(
  pedido: DialogoDeQueFalta | null,
  fase: FaseVista,
  leido: boolean,
): ContenidoDelModal | null {
  if (pedido) return { tipo: 'destino', vista: pedido.tipo, destino: pedido.destino }
  if (fase.tipo === 'actual') return null
  if (fase.tipo === 'pasada') return { tipo: 'pasada', nodo: fase.nodo }
  const { nodo } = fase
  if (!leido || nodo.faseId === null) return { tipo: 'sin_saber', nombre: nodo.nombre }
  if (fase.tipo === 'directa')
    return { tipo: 'destino', vista: DIALOGO_QUE_FALTA, destino: nodo.faseId }
  return { tipo: 'indirecta', nodo: { ...nodo, faseId: nodo.faseId }, primero: fase.primero }
}
