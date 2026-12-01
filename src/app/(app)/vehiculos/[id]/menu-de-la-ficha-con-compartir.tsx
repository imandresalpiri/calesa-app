'use client'

import type { ComponentProps } from 'react'
import { useAbrirCompartirDelVehiculo } from '@/modules/cotizaciones/pantallas/tarjeta-compartir'
import { MenuDeVehiculoDeLaFicha } from '@/modules/vehiculos/pantallas/ficha'

// El «⋯» de la ficha con «Compartir…»: abre «Compartir» de este vehículo sobre la ficha (`?panel=compartir-vehiculo&para=<id>`) y el diálogo ya está montado (`paneles.tsx`).
// `vehiculos` no conoce `cotizaciones`: lo une esta pantalla, como el inventario (`listado-con-compartir.tsx`).
export function MenuDeLaFichaConCompartir(
  props: Omit<ComponentProps<typeof MenuDeVehiculoDeLaFicha>, 'compartir'>,
) {
  const abrir = useAbrirCompartirDelVehiculo()
  return (
    <MenuDeVehiculoDeLaFicha
      {...props}
      compartir={() => {
        abrir(props.vehiculo.id)
      }}
    />
  )
}
