'use client'

import { createContext, useContext } from 'react'
import { Skeleton } from '@/shared/ui/skeleton'
import type { RanuraReservada } from '../../../entities/tarjetas-de-la-ficha'
import { ConRanura } from './con-ranura'

// Lo que la ficha ya sabe de su cotización destacada (lo leyó el servidor): el esqueleto le reserva la ranura y al llegar nada salta.
export const RanuraPorLlegar = createContext<RanuraReservada>('ninguna')

type Props = {
  // La del vehículo suma «Aprobar esta»; la del lead, `sinPie`, no.
  sinPie?: boolean
  // Donde nunca hay ranura (la lupa del lead).
  sinRanura?: boolean
}

// Mientras llegan las cotizaciones de una ficha (hasta acercarse, mientras llega su código y mientras lee): tres tarjetas, con letrero para quien lee en voz alta. Aparte de
// los componentes para que `diferidos.tsx` no los arrastre a la carga en frío. Del alto de la tarjeta que llega.
export function EsqueletoDeLasTarjetas({ sinPie = false, sinRanura = false }: Props) {
  const reservada = useContext(RanuraPorLlegar)
  const alto = sinPie ? 'h-84' : 'h-96'
  const fila = (
    <div className="flex gap-3 overflow-hidden">
      <Skeleton className={`${alto} w-68 shrink-0`} />
      <Skeleton className={`${alto} w-68 shrink-0`} />
      <Skeleton className={`${alto} w-68 shrink-0 max-md:hidden`} />
    </div>
  )
  return (
    <div aria-busy="true" aria-label="Cargando las cotizaciones">
      {reservada === 'ninguna' || sinRanura ? (
        fila
      ) : (
        <ConRanura
          ranura={<RanuraEnEspera />}
          debajo={reservada === 'ranura-con-mas' ? <Skeleton className="h-11 w-full" /> : null}
        >
          {fila}
        </ConRanura>
      )}
    </div>
  )
}

// La tarjeta de la ranura a lo ancho que tenga (con la ranura arriba, todo el de la ficha): la imagen en su proporción y, debajo, el alto fijo de los datos. La destacada
// nunca ofrece «Aprobar esta»; junto a la fila, se estira a su alto.
function RanuraEnEspera() {
  return (
    <div className="grid h-full content-start gap-2 rounded-(--radius-card) border border-(--color-line) p-3">
      <Skeleton className="aspect-15/8 w-full" />
      <Skeleton className="h-42" />
    </div>
  )
}
