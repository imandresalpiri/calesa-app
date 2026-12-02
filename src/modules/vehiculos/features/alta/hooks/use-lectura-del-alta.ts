'use client'

import { useLecturaAlMontar } from '@/shared/ui/use-lectura-al-montar'
import { altaDelOrigenEnMemoria, leerAltaDelOrigen } from '../../../composicion.client'
import { ALTA_DE_FABRICA, type AltaParaCrear } from '../../../entities/alta-por-origen'

export type LecturaDelAlta = { leyendo: boolean; alta: AltaParaCrear }

// El acomodo y el campo que abre activo del alta de un origen, leídos al abrirla (un minuto en memoria: reabrir no espera). Si la lectura falla,
// el de fábrica sin avisar: no traba el alta, y se vuelve a leer al reabrir.
export function useLecturaDelAlta(origenId: string): LecturaDelAlta {
  const enMemoria = altaDelOrigenEnMemoria(origenId)
  const { lectura } = useLecturaAlMontar(() => leerAltaDelOrigen(origenId), origenId)
  if (enMemoria) {
    return { leyendo: false, alta: enMemoria }
  }
  if (lectura.estado === 'leyendo') {
    return { leyendo: true, alta: ALTA_DE_FABRICA }
  }
  return { leyendo: false, alta: lectura.estado === 'leido' ? lectura.dato : ALTA_DE_FABRICA }
}
