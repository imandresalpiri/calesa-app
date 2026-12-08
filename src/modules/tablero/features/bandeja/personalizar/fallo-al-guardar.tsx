'use client'

import { Button } from '@/shared/ui/button'

// Lo elegido que todavía no quedó guardado: se dice por qué y se puede volver a intentar.
export function FalloAlGuardar({
  motivo,
  alReintentar,
}: {
  motivo: string
  alReintentar: () => void
}) {
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-2">
      <p role="status" className="min-w-0 text-(length:--text-sm) text-(--color-peligro-ink)">
        {motivo}
      </p>
      <Button
        variant="outline"
        size="sm"
        className="min-h-[44px] md:min-h-8"
        onClick={alReintentar}
      >
        Reintentar
      </Button>
    </div>
  )
}
