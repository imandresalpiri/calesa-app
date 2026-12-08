import { cn } from 'cn'
import type { ReactNode } from 'react'

// La `<section>` y el título de un bloque. Se ven mientras el cuerpo carga o falla. `doble`: dos columnas, donde la rejilla las tiene.
export function MarcoDeBloque({
  clave,
  titulo,
  doble = false,
  children,
}: {
  clave: string
  titulo: string
  doble?: boolean
  children: ReactNode
}) {
  return (
    <section
      aria-labelledby={`bandeja-${clave}`}
      className={cn(
        'flex min-w-0 flex-col rounded-(--radius-card) border border-(--color-line) bg-(--color-surface)',
        doble && '@xl:col-span-2',
      )}
    >
      <h2
        id={`bandeja-${clave}`}
        className="border-b border-(--color-line) px-4 py-3 text-(length:--text-base) font-medium text-(--color-ink)"
      >
        {titulo}
      </h2>
      {children}
    </section>
  )
}
