'use client'

import { cn } from 'cn'
import { Button } from '@/shared/ui/button'

type Props = {
  titulo: string
  mensaje: string
  alReintentar: () => void
  // La otra salida, después de «Reintentar» («Usar la tarjeta» cuando falla una plantilla de arte).
  otra?: { etiqueta: string; alHacer: () => void } | undefined
  // Dentro del área de compartir: sin su propio marco (el área ya lo tiene) y centrado.
  enElArea?: boolean
}

const BOTON = 'min-h-11 md:min-h-8'

// Lo que se dice en el lugar de una parte que no llegó (la imagen, el texto, las fotos), con «Reintentar»: lo demás del panel sigue.
export function ErrorConReintentar({
  titulo,
  mensaje,
  alReintentar,
  otra,
  enElArea = false,
}: Props) {
  return (
    <div
      role="alert"
      className={cn(
        'grid gap-2 text-(length:--text-sm)',
        enElArea
          ? 'content-center justify-items-center p-4 text-center'
          : 'justify-items-start rounded-(--radius-md) border border-(--color-line) p-3',
      )}
    >
      <p className="font-medium text-(--color-ink)">{titulo}</p>
      {mensaje === titulo ? null : <p className="text-(--color-ink-soft)">{mensaje}</p>}
      <div className="flex flex-wrap justify-center gap-2">
        <Button type="button" variant="outline" className={BOTON} onClick={alReintentar}>
          Reintentar
        </Button>
        {otra === undefined ? null : (
          <Button type="button" variant="outline" className={BOTON} onClick={otra.alHacer}>
            {otra.etiqueta}
          </Button>
        )}
      </div>
    </div>
  )
}
