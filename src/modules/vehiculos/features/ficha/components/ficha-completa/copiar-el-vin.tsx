'use client'

import { CopyIcon } from 'lucide-react'
import { copiarTexto } from '@/shared/lib/compartir'
import { Button } from '@/shared/ui/button'
import { avisar } from '@/shared/ui/toasts'

// Copiar el VIN al portapapeles. Un blanco de 44 px; si el navegador no deja copiar, dice cómo hacerlo a mano.
export function CopiarElVin({ vin }: { vin: string }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      aria-label="Copiar el VIN"
      className="-my-2 size-[44px] shrink-0"
      onClick={() => {
        void copiarTexto(vin).then(
          () => {
            avisar('VIN copiado')
          },
          () => {
            avisar('No pudimos copiar: selecciónalo y cópialo a mano.')
          },
        )
      }}
    >
      <CopyIcon aria-hidden />
    </Button>
  )
}
