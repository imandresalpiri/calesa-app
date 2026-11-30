'use client'

import { FileTextIcon, ImageIcon, TextIcon, type LucideIcon } from 'lucide-react'
import { useRef } from 'react'
import { cn } from 'cn'
import {
  NOMBRE_DE_LA_VISTA,
  VISTAS,
  vistaVecina,
  type VistaDeCompartir,
} from '../../../../entities/tarjeta/compartir/vistas'

const ICONO: Record<VistaDeCompartir, LucideIcon> = {
  imagen: ImageIcon,
  texto: TextIcon,
  pdf: FileTextIcon,
}

// El estilo del «⋯» con borde de las tarjetas de la lista (`MasAcciones conBorde`), en tres botones pegados.
const BOTON =
  'grid size-[44px] place-items-center rounded-(--radius-md) border border-(--color-line) text-(--color-ink-soft) outline-none transition hover:bg-(--color-surface-3) focus-visible:shadow-(--shadow-focus) md:size-9'

type Props = {
  // Nula mientras no se sabe en cuál abre: ninguna marcada y la primera lleva el Tab.
  vista: VistaDeCompartir | null
  alElegir: (vista: VistaDeCompartir) => void
}

// El interruptor de las tres vistas de «Compartir la cotización» (imagen, texto y PDF): un grupo de botones-icono con `aria-pressed` y su
// nombre («Ver la imagen»…); un solo lugar de Tab (el de la vista a la vista) y las flechas, Inicio y Fin mueven y eligen.
export function InterruptorDeVista({ vista, alElegir }: Props) {
  const botones = useRef(new Map<VistaDeCompartir, HTMLButtonElement>())
  return (
    <div role="group" aria-label="Vista" className="flex shrink-0 gap-1">
      {VISTAS.map((v) => {
        const Icono = ICONO[v]
        const elegida = v === vista
        return (
          <button
            key={v}
            ref={(nodo) => {
              if (nodo === null) botones.current.delete(v)
              else botones.current.set(v, nodo)
            }}
            type="button"
            aria-pressed={elegida}
            aria-label={NOMBRE_DE_LA_VISTA[v]}
            title={NOMBRE_DE_LA_VISTA[v]}
            tabIndex={elegida || (vista === null && v === VISTAS[0]) ? 0 : -1}
            data-vista-de-compartir={v}
            onClick={() => {
              alElegir(v)
            }}
            onKeyDown={(evento) => {
              const vecina = vistaVecina(v, evento.key)
              if (vecina === null) return
              evento.preventDefault()
              alElegir(vecina)
              botones.current.get(vecina)?.focus()
            }}
            className={cn(
              BOTON,
              elegida &&
                'border-(--color-primario) bg-(--color-surface-3) text-(--color-ink) hover:bg-(--color-surface-3)',
            )}
          >
            <Icono aria-hidden className="size-4" />
          </button>
        )
      })}
    </div>
  )
}
