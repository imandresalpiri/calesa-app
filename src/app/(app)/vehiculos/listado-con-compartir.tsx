'use client'

import type { ComponentProps } from 'react'
import {
  DialogoDeCompartirDeLaFila,
  DialogoDeCompartirDelVehiculo,
  useAbrirCompartirDeLaFila,
  useAbrirCompartirDelVehiculo,
} from '@/modules/cotizaciones/pantallas/tarjeta-compartir'
import { ListadoDeVehiculos } from '@/modules/vehiculos/pantallas/listado'

type Props = Omit<
  ComponentProps<typeof ListadoDeVehiculos>,
  'compartirAprobada' | 'compartirElVehiculo'
>

// El inventario con «Compartir la cotización» de la aprobada: el «Costo estimado» de cada tarjeta y fila abre ese panel sobre la lista (`?panel=compartir&para=<id>`) y el diálogo se monta
// una vez. «Compartir…» del «⋯» de cada fila y tarjeta abre «Compartir» de ese vehículo (`?panel=compartir-vehiculo&para=<id>`), para quien ve el vehículo. `vehiculos` no conoce `cotizaciones`: lo une esta pantalla, como la ficha. Sin `cotizaciones.ver` (`aprobadas` nulo) no hay costo ni diálogo; en Modo Live el costo no es botón.
export function ListadoConCompartir(props: Props) {
  const abrir = useAbrirCompartirDeLaFila()
  const abrirElVehiculo = useAbrirCompartirDelVehiculo()
  return (
    <>
      <ListadoDeVehiculos
        {...props}
        compartirAprobada={props.aprobadas === null ? undefined : abrir}
        compartirElVehiculo={abrirElVehiculo}
      />
      {props.aprobadas === null ? null : <DialogoDeCompartirDeLaFila />}
      <DialogoDeCompartirDelVehiculo />
    </>
  )
}
