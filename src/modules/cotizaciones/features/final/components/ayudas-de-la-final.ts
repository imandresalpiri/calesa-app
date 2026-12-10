'use client'

import { createContext, useContext, type ComponentType } from 'react'
import type { Resultado } from '@/shared/lib/errores'
import type { EfectosConNombres } from '../../../entities/final/efectos'

// Lo que los diálogos de la final necesitan de otros módulos y lo pone `src/app` (`cotizaciones` no importa `vehiculos` ni la búsqueda): leer los efectos con el nombre
// del lead y del vehículo, y el buscador en línea de cada uno, para elegir ahí lo que le falta. Un contexto y no props: el hueco de la guardada se dibuja en el servidor.

export type ElegidoParaLaFinal = { id: string; nombre: string }

export type PedidoDeEfectos = { id: string; leadId?: string; vehiculoId?: string }

export type AyudasDeLaFinal = {
  leerEfectos: (pedido: PedidoDeEfectos) => Promise<Resultado<EfectosConNombres>>
  BuscadorDeLead: ComponentType<{ alElegir: (elegido: ElegidoParaLaFinal) => void }>
  BuscadorDeVehiculo: ComponentType<{
    origenId: string
    alElegir: (elegido: ElegidoParaLaFinal) => void
  }>
}

export const ContextoDeLasAyudasDeLaFinal = createContext<AyudasDeLaFinal | null>(null)

export function useAyudasDeLaFinal(): AyudasDeLaFinal {
  const ayudas = useContext(ContextoDeLasAyudasDeLaFinal)
  if (ayudas === null) {
    throw new Error('Falta `ContextoDeLasAyudasDeLaFinal` alrededor de un diálogo de la final.')
  }
  return ayudas
}
