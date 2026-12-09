'use client'

import { createContext, type ReactNode } from 'react'

// La ranura de la cabecera de la hoja (glosario: «Ranura de la cabecera»): el lugar, en la fila de las barras de arriba de la hoja, donde la hoja pone su cabecera (los
// modos, «Ver total en moneda local» y el ⚙) por un portal. `poner` es el `ref` del lugar (estable); `elemento`, el lugar ya montado (nulo mientras no).
// `ponerPasos` y `pasos`: lo mismo para la ranura de los pasos (glosario: «Ranura de los pasos»), donde la hoja pone sus tarjetas propias de la fila de pasos («Privada»).
// Al revés, los lugares del vehículo (glosario: «Lugar del vehículo»): la hoja registra los suyos (`ponerLugarDelVehiculo`, estable, devuelve cómo quitarlo) y la tarjeta,
// que vive fuera de la `key` de la hoja, baja al que está a la vista (`AlLugarDelVehiculo`); `reservaDelVehiculo` es la tarjeta quieta que el lugar dibuja debajo, y
// `anotarFocoDelVehiculo` y `tomarFocoDelVehiculo`, el elemento de la tarjeta que tenía el foco cuando su lugar se fue (se le devuelve en el lugar nuevo).
export type RanuraDeLaCabecera = {
  poner: (elemento: HTMLElement | null) => void
  elemento: HTMLElement | null
  ponerPasos: (elemento: HTMLElement | null) => void
  pasos: HTMLElement | null
  ponerLugarDelVehiculo: (lugar: HTMLElement) => () => void
  lugaresDelVehiculo: ReadonlySet<HTMLElement>
  reservaDelVehiculo: ReactNode
  anotarFocoDelVehiculo: (elemento: HTMLElement) => void
  tomarFocoDelVehiculo: () => HTMLElement | null
}

export const ContextoDeLaRanuraDeLaCabecera = createContext<RanuraDeLaCabecera | null>(null)
