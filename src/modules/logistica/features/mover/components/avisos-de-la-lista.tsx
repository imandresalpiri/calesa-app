'use client'

import { FIN_DEL_FLUJO, SIN_DESTINOS } from '../../../entities/mover/textos'
import type { QueFalta } from '../actions/leer-que-falta'
import { FueraDeRegla } from './fuera-de-regla'
import { LineaDeGanada } from './linea-de-ganada'
import type { ListaDeQueFalta } from './lista-de-destinos'

export const NOTA_DE_QUE_FALTA = 'text-(length:--text-sm) text-(--color-ink-soft)'

// Lo que pasa con la fase actual, antes de los renglones: fuera de regla, «La ganamos» y por qué no hay a dónde ir.
export function AvisosDeLaLista({
  dato,
  lista,
  alGanar,
}: {
  dato: QueFalta
  lista: ListaDeQueFalta
  alGanar: () => void
}) {
  const { modo, vista, ofrecer } = lista
  return (
    <>
      {dato.fueraDeRegla.length > 0 ? <FueraDeRegla faltan={dato.fueraDeRegla} /> : null}
      <LineaDeGanada modo={modo} ofrecer={ofrecer} alGanar={alGanar} />
      {vista.diceSinDestinos ? (
        <p className={NOTA_DE_QUE_FALTA}>
          {dato.faseActual?.esFinal ? FIN_DEL_FLUJO : SIN_DESTINOS}
        </p>
      ) : null}
    </>
  )
}
