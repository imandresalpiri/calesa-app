'use client'

import { EstadoError } from '@/shared/ui/estados'

// No se pudo leer el layout del origen: el aviso ocupa todo el cuerpo (el modal mide lo mismo) y ofrece «Reintentar».
export function ErrorDeLaFichaCompleta({ alReintentar }: { alReintentar: () => void }) {
  return (
    <div role="alert" data-ficha-completa="" className="grid content-center">
      <EstadoError titulo="No se pudo cargar la ficha" alReintentar={alReintentar} />
    </div>
  )
}
