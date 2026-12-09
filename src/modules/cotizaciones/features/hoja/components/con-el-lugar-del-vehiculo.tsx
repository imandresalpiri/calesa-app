'use client'

import type { ReactNode } from 'react'
import { LugarDelVehiculo } from './ranura-de-la-cabecera/lugar-del-vehiculo'

// Lo que la pantalla de cotizar dibuja en vez de la hoja («No puedes ver esta hoja», la cotización recién guardada) igual deja su lugar a la tarjeta del vehículo, arriba
// (docs/GLOSARIO.md › «Lugar del vehículo»): desde ahí se elige otro.
export function ConElLugarDelVehiculo({ children }: { children: ReactNode }) {
  return (
    <div className="grid min-w-0 gap-4">
      <LugarDelVehiculo />
      {children}
    </div>
  )
}
