import type { Route } from 'next'
import Link from 'next/link'

// «+N finales» bajo la ranura de la ficha del lead: lleva al listado filtrado por el lead y la clase.
export function FinalesDeMas({ texto, ruta }: { texto: string; ruta: string }) {
  return (
    <Link
      href={ruta as Route}
      className="flex min-h-11 items-center justify-center rounded-(--radius-card) border border-(--color-line) px-3 text-(length:--text-sm) font-medium text-(--color-primario) outline-none hover:bg-(--color-surface-2) focus-visible:shadow-(--shadow-focus)"
    >
      {texto}
    </Link>
  )
}
