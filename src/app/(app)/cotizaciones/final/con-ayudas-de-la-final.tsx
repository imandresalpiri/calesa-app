'use client'

import type { ReactNode } from 'react'
import {
  ContextoDeLasAyudasDeLaFinal,
  type AyudasDeLaFinal,
} from '@/modules/cotizaciones/pantallas/final-ayudas'
import { diferido } from '@/shared/ui/diferido'
import { leerEfectosConNombres } from './efectos'

// Los buscadores se piden sólo si al marcar falta algo.
const AYUDAS: AyudasDeLaFinal = {
  leerEfectos: leerEfectosConNombres,
  BuscadorDeLead: diferido(() => import('./buscadores').then((m) => m.BuscadorDeLead)),
  BuscadorDeVehiculo: diferido(() => import('./buscadores').then((m) => m.BuscadorDeVehiculo)),
}

// Lo que los diálogos de la final necesitan de otros módulos (`cotizaciones` no los importa): envuelve donde se montan.
export function ConAyudasDeLaFinal({ children }: { children: ReactNode }) {
  return (
    <ContextoDeLasAyudasDeLaFinal.Provider value={AYUDAS}>
      {children}
    </ContextoDeLasAyudasDeLaFinal.Provider>
  )
}
