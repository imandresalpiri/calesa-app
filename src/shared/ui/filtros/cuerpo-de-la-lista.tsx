'use client'

import { useRef, type ReactNode } from 'react'
import { cn } from 'cn'
import { PANEL_PEGADO } from '../lista/debajo-de-la-barra.estilos'
import { PistaVerticalDeDesborde } from '../pista-de-desborde'
import { useDesbordeVertical } from '../use-desborde'

// El panel al costado: pegado debajo de la barra pegajosa, del alto de lo que lleva y nunca más que lo que queda de ventana; si no cabe se
// desplaza por dentro, con su pista y, sólo entonces, el foco del teclado.
function PanelAlCostado({ children }: { children: ReactNode }) {
  const cuerpo = useRef<HTMLDivElement>(null)
  const desborde = useDesbordeVertical(cuerpo)
  const desplazable = desborde.arriba || desborde.abajo
  return (
    <aside
      aria-label="Filtros"
      className={cn(
        'hidden flex-col overflow-hidden rounded-(--radius-card) border border-(--color-line) bg-(--color-surface) @min-[40rem]:flex',
        PANEL_PEGADO,
      )}
    >
      <div
        ref={cuerpo}
        {...(desplazable ? { tabIndex: 0, role: 'region', 'aria-label': 'Filtros' } : {})}
        className="min-h-0 overflow-y-auto overscroll-contain p-4"
      >
        {children}
      </div>
      <PistaVerticalDeDesborde {...desborde} fondo="tarjeta" />
    </aside>
  )
}

// La lista y, a su lado desde 40 rem de contenedor, el panel de filtros (el panel de la hoja del celular es otro, aparte). Mientras llega
// una lista filtrada, la anterior se atenúa.
export function CuerpoDeLaLista(props: {
  conPanel: boolean
  panel: ReactNode
  pendiente: boolean
  children: ReactNode
}) {
  return (
    <div
      className={cn(
        'grid grid-cols-[minmax(0,1fr)] items-start gap-4',
        props.conPanel && '@min-[40rem]:grid-cols-[15rem_minmax(0,1fr)]',
      )}
    >
      {props.conPanel ? <PanelAlCostado>{props.panel}</PanelAlCostado> : null}
      <div
        aria-busy={props.pendiente}
        className={cn(
          'min-w-0 transition-opacity duration-(--dur-rapida)',
          props.pendiente && 'opacity-60',
        )}
      >
        {props.children}
      </div>
    </div>
  )
}
