'use client'

import type { ItemDeHoja } from '../../../entities/hoja'
import type { Corte } from '../../../entities/rejilla-de-la-hoja'
import { estiloDelItem } from './clases-de-la-posicion'
import { claseDelItem, SOLO_FUERA_DE_LA_VISTA_APILADA } from './clases-de-la-rejilla'
import { LugarDelVehiculo } from './ranura-de-la-cabecera/lugar-del-vehiculo'

// La tarjeta del vehículo como pieza de la hoja: su lugar (docs/GLOSARIO.md › «Lugar del vehículo») en su celda de la rejilla de su sección. En la vista apilada se
// esconde: ahí la tarjeta va en el lugar suelto, primero.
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
      className={`${claseDelItem(item, corte)} ${SOLO_FUERA_DE_LA_VISTA_APILADA}`}
      style={estiloDelItem(item, corte, fila)}
    >
      <LugarDelVehiculo />
    </div>
  )
}
