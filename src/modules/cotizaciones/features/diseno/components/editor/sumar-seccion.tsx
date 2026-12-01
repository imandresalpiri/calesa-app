'use client'

import { PlusIcon } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import type { SeccionDeDiseno } from '../../../../entities/diseno'

type Props = {
  ocupado: boolean
  alSumar: (presentacion: SeccionDeDiseno['presentacion']) => void
}

// «+ Sección principal» y «+ Sección avanzada» sobre el lienzo, dos botones iguales que se reparten todo el ancho: la sección nace vacía, con su título, y queda elegida
// (no se guarda vacía).
export function SumarSeccion({ ocupado, alSumar }: Props) {
  return (
    <div data-sumar-seccion="" className="grid min-w-0 grid-cols-[repeat(2,minmax(0,1fr))] gap-2">
      <Button
        variant="outline"
        className="min-h-11 w-full min-w-0 md:min-h-8"
        disabled={ocupado}
        onClick={() => {
          alSumar('principal')
        }}
      >
        <PlusIcon aria-hidden />
        Sección principal
      </Button>
      <Button
        variant="outline"
        className="min-h-11 w-full min-w-0 md:min-h-8"
        disabled={ocupado}
        onClick={() => {
          alSumar('avanzado')
        }}
      >
        <PlusIcon aria-hidden />
        Sección avanzada
      </Button>
    </div>
  )
}
