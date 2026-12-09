'use client'

import { use, useLayoutEffect, useRef } from 'react'
import { ContextoDeLaRanuraDeLaCabecera } from './contexto'
import { MuestraDelVehiculo } from './muestra-del-vehiculo'

// Un lugar de la tarjeta del vehículo en la hoja (docs/GLOSARIO.md › «Lugar del vehículo»): el suelto, arriba de las secciones, y el de la pieza. La tarjeta de verdad
// vive fuera de la `key` de la hoja y baja al que está a la vista (`AlLugarDelVehiculo`). Debajo, en la misma celda, la reserva quieta: el SSR y la hidratación no
// saltan, y se vuelve invisible (sin dejar de medir) cuando la tarjeta llegó. Sin la página que trae la tarjeta (el lienzo, la hoja de prueba, las pruebas), la de ejemplo.
export function LugarDelVehiculo() {
  const ranura = use(ContextoDeLaRanuraDeLaCabecera)
  const ref = useRef<HTMLDivElement>(null)
  const poner = ranura?.ponerLugarDelVehiculo
  const anotar = ranura?.anotarFocoDelVehiculo
  useLayoutEffect(() => {
    const lugar = ref.current
    if (poner === undefined || anotar === undefined || lugar === null) return
    const quitar = poner(lugar)
    return () => {
      // El lugar se va con la tarjeta adentro (la hoja se vuelve a montar): el foco se perdería, se anota para devolvérselo en el lugar nuevo.
      const activo = document.activeElement
      if (activo instanceof HTMLElement && lugar.contains(activo)) anotar(activo)
      quitar()
    }
  }, [poner, anotar])
  if (ranura === null) return <MuestraDelVehiculo />
  return (
    <div ref={ref} data-lugar-del-vehiculo="" className="group/lugar grid min-w-0">
      <div
        aria-hidden
        inert
        data-reserva-del-vehiculo=""
        className="min-w-0 [grid-area:1/1] group-has-[[data-al-lugar]>*]/lugar:invisible"
      >
        {ranura.reservaDelVehiculo}
      </div>
    </div>
  )
}
