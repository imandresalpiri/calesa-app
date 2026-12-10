'use client'

import { useEnLinea } from '@/shared/ui/use-en-linea'

// La razón de los botones apagados, a la vista (en un toque no hay `title`). Ocupa su lugar en la fila del título: nada se mueve al irse la conexión.
export function AvisoSinConexion() {
  const enLinea = useEnLinea()
  return (
    <p role="status" className="min-w-0 truncate text-(length:--text-xs) text-(--color-aviso-ink)">
      {enLinea ? '' : 'Sin conexión: acciones apagadas.'}
    </p>
  )
}
