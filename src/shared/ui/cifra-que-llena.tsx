'use client'

import type { ReactNode } from 'react'

// Una cifra de una ayuda que, al tocarla, se escribe en una celda: lo que se ve no cambia (subrayado de puntos) y el nombre dice qué hace
// («Usar 70,00 US$ en «Logística»»). La usan la ayuda de la celda de la hoja de vehículos y la ayuda al cotizar repuestos. `apagada`: por qué no se
// puede usar ahora (su `title`); `descritaPor`: el id del texto que dice dónde va a parar.
export function CifraQueLlena({
  nombre,
  alElegir,
  apagada = null,
  descritaPor,
  children,
}: {
  nombre: string
  alElegir: () => void
  apagada?: string | null
  descritaPor?: string
  children: ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={nombre}
      aria-describedby={descritaPor}
      disabled={apagada !== null}
      title={apagada ?? undefined}
      className="-mx-2 -my-1 inline-flex min-h-11 min-w-11 cursor-pointer items-center justify-end rounded-(--radius-sm) px-2 font-medium text-(--color-primario-ink) underline decoration-dotted underline-offset-4 outline-none hover:bg-(--color-paper-dim) focus-visible:shadow-(--shadow-focus) disabled:cursor-not-allowed disabled:opacity-60"
      onClick={alElegir}
    >
      {children}
    </button>
  )
}
