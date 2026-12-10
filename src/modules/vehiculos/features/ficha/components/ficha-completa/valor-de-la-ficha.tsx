'use client'

import { cn } from 'cn'
import { ValorMostrado } from '@/shared/ui/campos'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/ui/popover'
import type { DatoDeLaFicha } from '../../../../entities/ficha-completa'

// Un `<span>` con forma de insignia, como `BadgeDeSituacion`: texto y color, nunca sólo color.
function SiONo({ valor }: { valor: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-(--radius-pill) border px-2 py-0.5 text-(length:--text-xs) font-medium',
        valor
          ? 'border-(--color-info) bg-(--color-info-soft) text-(--color-info-ink)'
          : 'border-(--color-line) bg-(--color-paper-dim) text-(--color-ink-soft)',
      )}
    >
      {valor ? 'Sí' : 'No'}
    </span>
  )
}

// Un texto que no cabe: seis líneas y «Ver todo», que lo muestra entero encima (el `title` con el puntero; al tocarlo, también en el celular). Sin acordeón.
function TextoCortado({ etiqueta, texto }: { etiqueta: string; texto: string }) {
  return (
    <>
      <p className="line-clamp-6 whitespace-pre-wrap">{texto}</p>
      <Popover>
        <PopoverTrigger
          render={
            <button
              type="button"
              title={texto}
              aria-label={`Ver todo: ${etiqueta}`}
              className="min-h-[44px] text-(length:--text-sm) text-(--color-ink-soft) underline decoration-dotted underline-offset-2 md:min-h-8"
            >
              Ver todo
            </button>
          }
        />
        <PopoverContent
          align="start"
          className="max-h-[50svh] w-[min(28rem,calc(100vw-2rem))] overflow-y-auto break-words whitespace-pre-wrap"
        >
          {texto}
        </PopoverContent>
      </Popover>
    </>
  )
}

// Cada valor con su formato: sí o no como insignia, el dinero con `<Monto>`, los enlaces como enlaces y «—» en gris para lo vacío.
export function ValorDeLaFicha({ dato }: { dato: DatoDeLaFicha }) {
  const { valor } = dato
  if (valor.tipo === 'si_no') return <SiONo valor={valor.valor} />
  if (dato.cortado && valor.tipo === 'texto') {
    return <TextoCortado etiqueta={dato.etiqueta} texto={valor.texto} />
  }
  return <ValorMostrado valor={valor} />
}
