'use client'

import { PaperclipIcon } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { verComprobante } from './ver-comprobante'

// El comprobante de una compra en su fila: un ícono que lo abre (la URL firmada se pide al tocarlo, nunca al leer la lista) o «—» sin archivo. El ícono lleva su nombre accesible.
export function ComprobanteDeLaCompra({ ruta, nombre }: { ruta: string | null; nombre: string }) {
  if (!ruta) {
    return (
      <span className="text-(--color-ink-faint)" aria-label="Sin comprobante">
        —
      </span>
    )
  }
  return (
    <Button
      variant="ghost"
      size="icon"
      data-no-abre=""
      className="max-md:size-[44px]"
      aria-label={`Ver comprobante de la ${nombre}`}
      title="Ver comprobante"
      onClick={() => void verComprobante(ruta)}
    >
      <PaperclipIcon aria-hidden />
    </Button>
  )
}
