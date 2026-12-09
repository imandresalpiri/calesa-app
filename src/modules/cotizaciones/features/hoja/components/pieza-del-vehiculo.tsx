'use client'

import type { ItemDeHoja } from '../../../entities/hoja'
import type { Corte } from '../../../entities/rejilla-de-la-hoja'
import { estiloDelItem } from './clases-de-la-posicion'
import { claseDelItem } from './clases-de-la-rejilla'
import { MuestraDelVehiculo } from './ranura-de-la-cabecera/muestra-del-vehiculo'

// La tarjeta del vehículo como pieza de la hoja, en su celda de la rejilla de su sección.
export function PiezaDelVehiculo({
  item,
  corte,
  fila,
}: {
  item: Extract<ItemDeHoja, { tipo: 'vehiculo' }>
  corte: Corte | 'siempre' | undefined
  fila: number | undefined
}) {
  return (
    <div
      data-pieza-del-vehiculo=""
      className={claseDelItem(item, corte)}
      style={estiloDelItem(item, corte, fila)}
    >
      <MuestraDelVehiculo />
    </div>
  )
}
