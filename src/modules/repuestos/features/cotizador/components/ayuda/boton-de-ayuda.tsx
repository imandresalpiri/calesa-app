'use client'

import { CircleHelpIcon } from 'lucide-react'
import { Button } from '@/shared/ui/button'

export const ID_DE_LA_AYUDA = 'ayuda-al-cotizar'

// «Ayuda» en la cabecera de la cotización, junto a «Aceptar» y el «⋯»: abre y cierra la ayuda al cotizar.
export function BotonDeAyuda({ abierta, alternar }: { abierta: boolean; alternar: () => void }) {
  return (
    <Button
      type="button"
      variant="outline"
      className="h-11 md:h-8"
      aria-expanded={abierta}
      aria-controls={ID_DE_LA_AYUDA}
      onClick={alternar}
    >
      <CircleHelpIcon aria-hidden />
      Ayuda
    </Button>
  )
}
