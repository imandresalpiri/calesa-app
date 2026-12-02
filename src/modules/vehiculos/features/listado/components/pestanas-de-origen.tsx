import type { OrigenResumen } from '@/modules/origenes/client'
import { RUTAS } from '@/shared/lib/rutas'
import { EnlacesDeOrigen } from '@/shared/ui/enlaces-de-origen'

type Props = {
  origenes: readonly OrigenResumen[]
  actual: string
}

// Una pestaña por origen donde la persona ve vehículos. Son enlaces limpios (`?origen=`): al
// cambiar de origen no se arrastran los filtros del anterior, que salen de otro layout.
export function PestanasDeOrigen({ origenes, actual }: Props) {
  return (
    <EnlacesDeOrigen
      actual={actual}
      enlaces={origenes.map((origen) => ({
        clave: origen.id,
        nombre: origen.nombre,
        color: origen.color,
        activo: origen.activo,
        href: `${RUTAS.vehiculos}?origen=${origen.id}`,
      }))}
    />
  )
}
