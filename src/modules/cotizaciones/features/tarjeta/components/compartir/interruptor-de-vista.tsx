'use client'

import { FileTextIcon, ImageIcon, TextIcon, type LucideIcon } from 'lucide-react'
import { useRef } from 'react'
import { cn } from 'cn'
import { MOTIVO_SIN_COTIZACION } from '../../../../entities/tarjeta/compartir/motivos-del-boton'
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
  // Un vehículo sin cotización no tiene PDF: su botón queda apagado, con el motivo.
  sinPdf?: boolean
}

// El interruptor de las tres vistas de «Compartir la cotización» (imagen, texto y PDF): un grupo de botones-icono con `aria-pressed` y su
// nombre («Ver la imagen»…); un solo lugar de Tab (el de la vista a la vista) y las flechas, Inicio y Fin mueven y eligen.
export function InterruptorDeVista({ vista, alElegir, sinPdf = false }: Props) {
  const botones = useRef(new Map<VistaDeCompartir, HTMLButtonElement>())
  return (
    <div role="group" aria-label="Vista" className="flex shrink-0 gap-1">
      {VISTAS.map((v) => {
        const Icono = ICONO[v]
        const elegida = v === vista
        const apagado = sinPdf && v === 'pdf'
        const nombre = apagado
          ? `${NOMBRE_DE_LA_VISTA[v]}: ${MOTIVO_SIN_COTIZACION}`
          : NOMBRE_DE_LA_VISTA[v]
        return (
          <button
            key={v}
            ref={(nodo) => {
              if (nodo === null) botones.current.delete(v)
              else botones.current.set(v, nodo)
            }}
            type="button"
            aria-pressed={elegida}
            aria-label={nombre}
            title={nombre}
            aria-disabled={apagado ? true : undefined}
            tabIndex={elegida || (vista === null && v === VISTAS[0]) ? 0 : -1}
            data-vista-de-compartir={v}
            onClick={() => {
              if (!apagado) alElegir(v)
            }}
            onKeyDown={(evento) => {
              const vecina = vistaVecina(v, evento.key)
              if (vecina === null || (sinPdf && vecina === 'pdf')) return
              evento.preventDefault()
              alElegir(vecina)
              botones.current.get(vecina)?.focus()
            }}
            className={cn(
              BOTON,
              apagado && 'cursor-not-allowed opacity-50 hover:bg-transparent',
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
