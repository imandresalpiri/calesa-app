'use client'

import { MOTIVO_SIN_PERMISO_DE_MOVER_UN_REPUESTO } from '@/modules/flujos/client'
import { FIN_DEL_FLUJO, SIN_DESTINOS } from '../../../entities/mover/textos'
import type { UnidadAbierta } from '../../../entities/nucleo/unidad'
import type { QueFalta } from '../actions/leer-que-falta'
import { FueraDeRegla } from './fuera-de-regla'
import { LineaDeGanada } from './linea-de-ganada'
import type { ListaDeQueFalta } from './lista-de-destinos'

export const NOTA_DE_QUE_FALTA = 'text-(length:--text-sm) text-(--color-ink-soft)'

// Lo que pasa con la fase actual, antes de los renglones: fuera de regla, «La ganamos», sin permiso de mover un repuesto y por qué no hay a dónde ir.
export function AvisosDeLaLista({
  unidad,
  dato,
  lista,
  alGanar,
}: {
  unidad: UnidadAbierta
  dato: QueFalta
  lista: ListaDeQueFalta
  alGanar: () => void
}) {
  const { modo, vista, ofrecer } = lista
  const repuestoSinPermiso =
    !dato.puedeMover && unidad.tipo === 'repuesto' && vista.destinos.length > 0
  return (
    <>
      {dato.fueraDeRegla.length > 0 ? <FueraDeRegla faltan={dato.fueraDeRegla} /> : null}
      <LineaDeGanada modo={modo} ofrecer={ofrecer} alGanar={alGanar} />
      {repuestoSinPermiso ? (
        <p className={NOTA_DE_QUE_FALTA}>{MOTIVO_SIN_PERMISO_DE_MOVER_UN_REPUESTO}</p>
      ) : null}
      {vista.diceSinDestinos ? (
        <p className={NOTA_DE_QUE_FALTA}>
          {dato.faseActual?.esFinal ? FIN_DEL_FLUJO : SIN_DESTINOS}
        </p>
      ) : null}
    </>
  )
}
