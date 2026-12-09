// El modal de los embudos de un lead desde su tarjeta de `/leads` (`?panel=embudos-del-lead&para=<leadId>`): el bloque «Oportunidades» de la ficha.
// Ningún modal abre otro: adentro, «Nueva», «Editar» y soltar en una perdida llevan a la ficha con ese panel abierto. Cero I/O.
import { CLAVE_DE_PANEL } from '@/shared/lib/filtros'
import {
  CLAVE_DE_ETAPA_A_MOVER,
  CLAVE_DE_OPORTUNIDAD,
  PANEL_MOVER_OPORTUNIDAD,
  PANEL_NUEVA_OPORTUNIDAD,
} from './oportunidad'
import { rutaDeLasOportunidadesDe } from './oportunidad-rapida'
import type { AbiertaEnEmbudo } from './oportunidad-unica'

export const MOTIVO_LEAD_FUERA_DE_LA_PAGINA = 'Ese lead no está en esta página.'

// El embudo que se ve al abrir: el primero con una abierta del lead distinto del de la pista (para verlo se tocó «+N embudos»); si no hay, el
// de la pista.
export function embudoInicialDelModal(
  abiertas: readonly AbiertaEnEmbudo[],
  embudoDeLaPista: string | null,
): string | null {
  return abiertas.find((a) => a.embudoId !== embudoDeLaPista)?.embudoId ?? embudoDeLaPista
}

// Adónde lleva cada salida del bloque dentro del modal: la ficha en «Oportunidades», con su panel.
export const salidasALaFicha = {
  nueva: (leadId: string) =>
    `${rutaDeLasOportunidadesDe(leadId)}&${CLAVE_DE_PANEL}=${PANEL_NUEVA_OPORTUNIDAD}`,
  editar: (leadId: string, oportunidadId: string) =>
    rutaDeLasOportunidadesDe(leadId, oportunidadId),
  perdida: (leadId: string, oportunidadId: string, etapaId: string) =>
    `${rutaDeLasOportunidadesDe(leadId)}&${CLAVE_DE_PANEL}=${PANEL_MOVER_OPORTUNIDAD}&${CLAVE_DE_OPORTUNIDAD}=${oportunidadId}&${CLAVE_DE_ETAPA_A_MOVER}=${etapaId}`,
}

// Por qué la URL no abre el modal (nulo = abre): el lead no está entre los de la página (una URL escrita a mano, otra página).
export function motivoParaNoAbrirLosEmbudos(
  leadId: string | null,
  idsDeLaPagina: readonly string[],
): string | null {
  return leadId !== null && idsDeLaPagina.includes(leadId) ? null : MOTIVO_LEAD_FUERA_DE_LA_PAGINA
}
