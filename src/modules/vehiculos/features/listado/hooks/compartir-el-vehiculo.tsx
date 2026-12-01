'use client'

import { createContext, useContext, type ReactNode } from 'react'

// Qué hace «Compartir…» del «⋯» de cada fila y tarjeta: abrir «Compartir» de ese vehículo. Lo da `src/app` (el modal es de `cotizaciones`, que este módulo no
// importa) y llega por contexto, como el del «Costo estimado» (`compartir-de-la-aprobada.tsx`). Nulo = no se ofrece.
export type CompartirElVehiculo = (vehiculoId: string) => void

const Contexto = createContext<CompartirElVehiculo | null>(null)

export function ProveedorDeCompartirElVehiculo({
  compartir,
  children,
}: {
  compartir: CompartirElVehiculo | null
  children: ReactNode
}) {
  return <Contexto.Provider value={compartir}>{children}</Contexto.Provider>
}

export function useCompartirElVehiculo(): CompartirElVehiculo | null {
  return useContext(Contexto)
}
