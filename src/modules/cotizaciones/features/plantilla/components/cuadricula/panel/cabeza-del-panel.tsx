'use client'

import type { ComponentType } from 'react'
import type { PlantillaEnCuadricula } from '../../../../../entities/cuadricula-de-la-tarjeta'
import { VARIAS } from '../../../../../entities/plantilla/edicion/lo-elegido'
import type { TonoDelCatalogo } from '../../../../../entities/plantilla/lectura-de-la-plantilla'
import { lecturaEnCuadricula } from '../../../../../entities/plantilla/lectura-en-cuadricula'
import type { ContextoDePlantilla } from '../../../../../entities/plantilla/validar-plantilla'
import type { PropsDelLienzoDeLaPlantilla } from '../../../../../entities/vista-previa-de-la-plantilla'

// Con qué se dibuja la muestra: el mismo lienzo y la misma referencia que la tarjeta de al lado (nula: cifras de ejemplo).
export type ConQueSeDibuja = {
  Lienzo: ComponentType<PropsDelLienzoDeLaPlantilla>
  referencia: PropsDelLienzoDeLaPlantilla['referencia']
}

type Props = {
  // «B4 · Texto», «Fila 3».
  titulo: string
  // La cuadrícula recortada a lo elegido; nula si las celdas elegidas muestran cosas distintas («Varias»).
  recorte: PlantillaEnCuadricula | null
  contexto: ContextoDePlantilla
  tonos: readonly TonoDelCatalogo[]
  dibujo: ConQueSeDibuja
}

// Arriba del panel, qué es lo elegido: su línea y la muestra de cómo se dibuja, en una caja de alto fijo (nada salta al elegir otra cosa).
export function CabezaDelPanel({ titulo, recorte, contexto, tonos, dibujo }: Props) {
  const { Lienzo, referencia } = dibujo
  return (
    <div className="grid min-w-0 gap-2">
      <p className="font-medium [overflow-wrap:anywhere]" data-ruta-de-la-seleccion="">
        {titulo}
      </p>
      <div
        className="h-24 min-w-0 overflow-hidden rounded-(--radius-md) border border-(--color-line) bg-(--color-surface-2) p-2"
        data-muestra-del-panel=""
      >
        {recorte === null ? (
          <p className="grid h-full place-items-center text-(length:--text-sm) text-(--color-ink-soft)">
            {VARIAS}
          </p>
        ) : (
          <Lienzo
            muestra
            escala="ajustar"
            lectura={lecturaEnCuadricula(recorte, contexto, tonos)}
            referencia={referencia}
          />
        )}
      </div>
    </div>
  )
}
