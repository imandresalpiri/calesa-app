import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

type Props = {
  Icono: LucideIcon
  texto: string
  // El botón principal del bloque, como salida; nada sin permiso.
  children?: ReactNode
}

// El vacío de un bloque en tarjeta: una línea con su icono y, al lado, la salida.
export function VacioDeBloque({ Icono, texto, children }: Props) {
  return (
    <div
      data-vacio-de-bloque
      className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 text-(length:--text-sm) text-(--color-ink-soft)"
    >
      <span
        aria-hidden
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-(--color-surface-3)"
      >
        <Icono className="size-4" />
      </span>
      <p className="min-w-0">{texto}</p>
      {children}
    </div>
  )
}
