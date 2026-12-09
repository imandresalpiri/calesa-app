'use client'

import { SOLO_EN_LA_VISTA_APILADA } from './clases-de-la-rejilla'
import { LugarDelVehiculo } from './ranura-de-la-cabecera/lugar-del-vehiculo'

// El lugar suelto de la tarjeta del vehículo (docs/GLOSARIO.md › «Lugar del vehículo»): primero, a todo el ancho de las secciones, arriba de su rejilla (va dentro de
// su contenedor, `@container/secciones`). Con la pieza en el diseño (`conPieza`) sólo se ve en la vista apilada, donde la pieza se esconde.
export function VehiculoSuelto({ conPieza }: { conPieza: boolean }) {
  return (
    <div
      data-vehiculo-suelto=""
      className={conPieza ? `mb-4 min-w-0 ${SOLO_EN_LA_VISTA_APILADA}` : 'mb-4 min-w-0'}
    >
      <LugarDelVehiculo />
    </div>
  )
}
