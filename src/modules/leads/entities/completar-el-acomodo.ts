// El acomodo de «Nuevo lead» al día con el layout: lo que dibuja el alta y de lo que parte el editor (`completarElAcomodo()` y `limpiarParaGuardar()`
// de `@/shared/lib/acomodo/modelo`, con el modelo de leads). Puras.
import {
  completarElAcomodo as completarCon,
  limpiarParaGuardar as limpiarCon,
} from '@/shared/lib/acomodo/modelo'
import type { AcomodoDelAlta, LecturaDelAcomodo } from './acomodo-del-alta'
import type { CampoDeLead } from './campo'
import { modeloDelAltaDeLeads } from './modelo-del-acomodo'

export const completarElAcomodo = (
  lectura: LecturaDelAcomodo,
  layout: readonly CampoDeLead[],
): AcomodoDelAlta => completarCon(lectura, modeloDelAltaDeLeads(layout))

export const limpiarParaGuardar = (
  acomodo: AcomodoDelAlta,
  layout: readonly CampoDeLead[],
): AcomodoDelAlta => limpiarCon(acomodo, modeloDelAltaDeLeads(layout))
