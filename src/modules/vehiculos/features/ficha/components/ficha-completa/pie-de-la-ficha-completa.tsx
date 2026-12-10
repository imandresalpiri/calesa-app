'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { RUTAS } from '@/shared/lib/rutas'
import { buttonVariants } from '@/shared/ui/button'

// El pie quieto de la ficha completa: «Abrir en Vehículos», principal y a todo el ancho. Una acción más iría encima, secundaria, en la misma rejilla.
export function PieDeLaFichaCompleta({ vehiculoId }: { vehiculoId: string }) {
  return (
    <div className="grid w-full gap-2">
      <Link
        href={`${RUTAS.vehiculos}/${vehiculoId}` as Route}
        className={buttonVariants({ className: 'min-h-[44px] w-full md:min-h-9' })}
      >
        Abrir en Vehículos
      </Link>
    </div>
  )
}
