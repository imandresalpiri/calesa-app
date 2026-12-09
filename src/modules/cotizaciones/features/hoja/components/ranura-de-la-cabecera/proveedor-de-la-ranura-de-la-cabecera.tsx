'use client'

import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react'
import { ContextoDeLaRanuraDeLaCabecera } from './contexto'

// Lo pone `src/app` sobre las barras y la hoja (fuera de la `key` de la hoja): la ranura vive en la fila de las barras y la hoja, que se vuelve a montar al elegir, pone su
// cabecera ahí; la tarjeta del vehículo, al revés, baja a su lugar en la hoja. Los lugares se guardan con un `ref` en el estado, nunca leyendo el DOM al dibujar.
export function ProveedorDeLaRanuraDeLaCabecera({
  reservaDelVehiculo = null,
  children,
}: {
  // La tarjeta del vehículo quieta (sin `data-barra-del-vehiculo`), que el lugar dibuja mientras la de verdad no llegó.
  reservaDelVehiculo?: ReactNode
  children: ReactNode
}) {
  const [elemento, setElemento] = useState<HTMLElement | null>(null)
  const [pasos, setPasos] = useState<HTMLElement | null>(null)
  const [lugares, setLugares] = useState<ReadonlySet<HTMLElement>>(() => new Set())
  const foco = useRef<HTMLElement | null>(null)
  const anotarFocoDelVehiculo = useCallback((elemento: HTMLElement) => {
    foco.current = elemento
  }, [])
  const tomarFocoDelVehiculo = useCallback(() => {
    const anotado = foco.current
    foco.current = null
    return anotado
  }, [])
  const ponerLugarDelVehiculo = useCallback((lugar: HTMLElement) => {
    setLugares((antes) => new Set(antes).add(lugar))
    return () => {
      setLugares((antes) => {
        const despues = new Set(antes)
        despues.delete(lugar)
        return despues
      })
    }
  }, [])
  const valor = useMemo(
    () => ({
      poner: setElemento,
      elemento,
      ponerPasos: setPasos,
      pasos,
      ponerLugarDelVehiculo,
      lugaresDelVehiculo: lugares,
      reservaDelVehiculo,
      anotarFocoDelVehiculo,
      tomarFocoDelVehiculo,
    }),
    [
      elemento,
      pasos,
      ponerLugarDelVehiculo,
      lugares,
      reservaDelVehiculo,
      anotarFocoDelVehiculo,
      tomarFocoDelVehiculo,
    ],
  )
  return <ContextoDeLaRanuraDeLaCabecera value={valor}>{children}</ContextoDeLaRanuraDeLaCabecera>
}
