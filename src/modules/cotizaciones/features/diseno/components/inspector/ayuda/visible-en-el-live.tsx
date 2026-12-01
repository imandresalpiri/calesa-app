'use client'

import type { ReactNode } from 'react'
import { Checkbox } from '@/shared/ui/checkbox'

export const EN_EL_MODO_LIVE = 'En el Modo Live'
export const SE_VE_EN_EL_LIVE = 'Se ve en el Live'

// El grupo «En el Modo Live» de un bloque: un rótulo (no un encabezado: el bloque ya lleva el suyo) y lo que se elige adentro.
export function GrupoDelLive({ nombre, children }: { nombre: string; children: ReactNode }) {
  return (
    <div
      role="group"
      aria-labelledby={`${nombre}-live`}
      className="grid min-w-0 gap-2 border-t border-(--color-line) pt-2"
    >
      <p id={`${nombre}-live`} className="text-(length:--text-sm) font-medium text-(--color-ink)">
        {EN_EL_MODO_LIVE}
      </p>
      {children}
    </div>
  )
}

// Una casilla «Se ve en el Live» (de un bloque entero, una columna o una fila), con su texto y el alto táctil.
export function CasillaDelLive({
  etiqueta,
  visible,
  deshabilitada,
  alCambiar,
}: {
  etiqueta: string
  visible: boolean
  deshabilitada: boolean
  alCambiar: (visible: boolean) => void
}) {
  return (
    <label className="flex min-h-11 min-w-0 items-center gap-2 text-(length:--text-sm) break-words text-(--color-ink) md:min-h-8">
      <Checkbox
        aria-label={etiqueta}
        checked={visible}
        disabled={deshabilitada}
        onCheckedChange={(marcada) => {
          alCambiar(marcada)
        }}
      />
      {etiqueta}
    </label>
  )
}

type Props = {
  nombre: string
  visible: boolean
  ocupado: boolean
  alCambiar: (visible: boolean) => void
}

// «Se ve en el Live» de un título, un texto o unos enlaces: apagado, con el Modo Live encendido ese bloque no llega al navegador.
export function VisibleEnElLive({ nombre, visible, ocupado, alCambiar }: Props) {
  return (
    <GrupoDelLive nombre={nombre}>
      <CasillaDelLive
        etiqueta={SE_VE_EN_EL_LIVE}
        visible={visible}
        deshabilitada={ocupado}
        alCambiar={alCambiar}
      />
    </GrupoDelLive>
  )
}
