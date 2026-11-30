'use client'

import { useRef, type ReactNode } from 'react'
import { cn } from 'cn'
import { PistaVerticalDeDesborde } from '../pista-de-desborde'
import { useDesbordeVertical } from '../use-desborde'

// El panel al costado: en la caja de la lista (variante `caja:`) mide lo mismo que la caja y se desplaza por dentro, con su pista y, sólo si se
// desborda, el foco del teclado; si no, del alto de lo que lleva.
function PanelAlCostado({ children }: { children: ReactNode }) {
  const caja = useRef<HTMLDivElement>(null)
  const desborde = useDesbordeVertical(caja)
  const desplazable = desborde.arriba || desborde.abajo
  return (
    <aside
      aria-label="Filtros"
      className="relative hidden overflow-hidden rounded-(--radius-card) border border-(--color-line) bg-(--color-surface) @min-[40rem]:block"
    >
      <div
        ref={caja}
        {...(desplazable ? { tabIndex: 0, role: 'region', 'aria-label': 'Filtros' } : {})}
        className="caja:absolute caja:inset-0 caja:overflow-y-auto caja:overscroll-contain p-4"
      >
        {children}
      </div>
      <PistaVerticalDeDesborde {...desborde} fondo="tarjeta" />
    </aside>
  )
}

// La lista y, a su lado desde 40 rem de contenedor, el panel de filtros (el panel de la hoja del celular es otro, aparte). Mientras llega
// una lista filtrada, la anterior se atenúa. En la caja de la lista llena el alto que queda (`caja:flex-1`) y se lo pasa a la lista.
export function CuerpoDeLaLista(props: {
  conPanel: boolean
  panel: ReactNode
  pendiente: boolean
  children: ReactNode
}) {
  return (
    <div
      className={cn(
        'caja:flex-1 caja:items-stretch grid items-start gap-4',
        props.conPanel && '@min-[40rem]:grid-cols-[15rem_minmax(0,1fr)]',
      )}
    >
      {props.conPanel ? <PanelAlCostado>{props.panel}</PanelAlCostado> : null}
      <div
        aria-busy={props.pendiente}
        className={cn(
          'caja:flex caja:flex-col min-w-0 transition-opacity duration-(--dur-rapida)',
          props.pendiente && 'opacity-60',
        )}
      >
        {props.children}
      </div>
    </div>
  )
}
