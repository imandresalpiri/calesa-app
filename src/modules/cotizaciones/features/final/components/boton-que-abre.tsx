'use client'

import { useId, type ComponentProps } from 'react'
import { Button } from '@/shared/ui/button'
import { useEnLinea } from '@/shared/ui/use-en-linea'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import { PANEL_MARCAR_FINAL, PANEL_QUITAR_FINAL } from '../../../entities/final/url'

type Props = {
  panel: string
  variant?: ComponentProps<typeof Button>['variant']
  etiqueta: string
  marca: 'data-boton-marcar-final' | 'data-boton-quitar-final'
}

// Un botón que abre un diálogo de la final por la URL. Sin conexión queda apagado y lo dice.
function BotonQueAbre({ panel, variant, etiqueta, marca }: Props) {
  const url = usePanelPorUrl(panel)
  const enLinea = useEnLinea()
  const idDelMotivo = useId()
  return (
    <span className="grid gap-1">
      <Button
        variant={variant}
        className="min-h-11 md:min-h-8"
        disabled={!enLinea}
        aria-describedby={enLinea ? undefined : idDelMotivo}
        {...{ [marca]: '' }}
        onClick={() => {
          url.abrir()
        }}
      >
        {etiqueta}
      </Button>
      {enLinea ? null : (
        <span id={idDelMotivo} className="text-(length:--text-sm) text-(--color-ink-soft)">
          Sin conexión.
        </span>
      )}
    </span>
  )
}

// El botón principal de la cabecera de una preventa.
export function BotonMarcarFinal() {
  return (
    <BotonQueAbre
      panel={PANEL_MARCAR_FINAL}
      etiqueta="Marcar final"
      marca="data-boton-marcar-final"
    />
  )
}

export function BotonQuitarFinal() {
  return (
    <BotonQueAbre
      panel={PANEL_QUITAR_FINAL}
      variant="outline"
      etiqueta="Quitar final…"
      marca="data-boton-quitar-final"
    />
  )
}
