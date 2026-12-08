import type { ReactNode } from 'react'

// Una sección del panel del editor: su título y lo suyo, a la vista (como el inspector de V1: «Contenido», «Color», «Formato»…), con una línea que la separa de la
// anterior.
export function SeccionDelPanel({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section
      aria-label={titulo}
      className="grid min-w-0 gap-2 not-first:border-t not-first:border-(--color-line) not-first:pt-3"
    >
      <h4 className="text-(length:--text-xs) font-semibold tracking-wide text-(--color-ink-soft) uppercase">
        {titulo}
      </h4>
      {children}
    </section>
  )
}
