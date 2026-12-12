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
}

// Mientras llegan las cotizaciones de una ficha (hasta acercarse, mientras llega su código y mientras lee): tres tarjetas, con letrero para quien lee en voz alta. Aparte de
// los componentes para que `diferidos.tsx` no los arrastre a la carga en frío. Del alto de la tarjeta que llega.
export function EsqueletoDeLasTarjetas({ sinPie = false }: Props) {
  const reservada = useContext(RanuraPorLlegar)
  // El alto de la tarjeta que llega (la del lead 314 px; la del vehículo suma el botón de «Aprobar esta»).
  const alto = sinPie ? 'h-78.5' : 'h-89.5'
  const fila = (
    <div className="flex gap-3 overflow-hidden">
      <Skeleton className={`${alto} w-68 shrink-0`} />
      <Skeleton className={`${alto} w-68 shrink-0`} />
      <Skeleton className={`${alto} w-68 shrink-0 max-md:hidden`} />
    </div>
  )
  return (
    <div aria-busy="true" aria-label="Cargando las cotizaciones">
      {reservada === 'ninguna' ? (
        fila
      ) : (
        <ConRanura
          ranura={<RanuraEnEspera />}
          debajo={reservada === 'con-fila-y-finales' ? <Skeleton className="h-11 w-full" /> : null}
        >
          {reservada === 'sola' ? null : fila}
        </ConRanura>
      )}
    </div>
  )
}

// La tarjeta de la ranura: del ancho y el alto de la tarjeta que llega (17 rem, 314 px); junto a la fila, se estira a su alto. La destacada nunca ofrece «Aprobar esta».
function RanuraEnEspera() {
  return <Skeleton className="h-full min-h-78.5 w-full" />
}
