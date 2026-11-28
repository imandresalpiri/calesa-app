'use client'

import { useMemo } from 'react'
import {
  valoresDelArte,
  variablesDelArte,
  type ArteParaCompartir,
  type ParaResolver,
  type ValoresDelArte,
} from '@/modules/artes/client'

// Con qué se llena una plantilla de arte: los valores de esta cotización y con qué se resuelven sus capas (`capasConDatos()` de artes).
export type ConQueSeLlena = { valores: ValoresDelArte; para: ParaResolver }

// Los dos juegos de la apertura: con moneda (lo que se copia y se comparte) y sin moneda (lo que se ve con el Modo Live).
export type ArteParaDibujar = { con: ConQueSeLlena; sin: ConQueSeLlena }

export const conQueSeLlena = (dibujo: ArteParaDibujar, sinMoneda: boolean) =>
  sinMoneda ? dibujo.sin : dibujo.con

export function useArteParaDibujar(arte: ArteParaCompartir | null): ArteParaDibujar | null {
  return useMemo(() => {
    if (arte === null) return null
    const catalogo = variablesDelArte(arte.origen)
    const juego = (sinMoneda: boolean): ConQueSeLlena => ({
      valores: valoresDelArte(arte.datos, { sinMoneda, catalogo }),
      para: { logos: arte.logos, datos: arte.datos, sinMoneda, catalogo },
    })
    return { con: juego(false), sin: juego(true) }
  }, [arte])
}
