import { cn } from 'cn'
import { badgeVariants } from '@/shared/ui/badge'
import {
  ETIQUETA_DE_ESTA,
  ETIQUETA_DE_VENCIDA,
  type FilaDeEsteVehiculo,
} from '../../../../entities/aprobada/de-este-vehiculo'
import {
  ETIQUETA_DE_APROBADA,
  ETIQUETA_DE_CLASE,
} from '../../../../entities/historial-del-vehiculo'

// Las insignias de una fila de «De este vehículo»: «Esta · la que estás viendo», «Aprobada», «Final» y «Vencida». Un `<span>` con las clases de `<Badge>` (sin el primitivo de Base UI).
export function InsigniasDeLaFila({
  fila,
  esta,
}: {
  fila: Pick<FilaDeEsteVehiculo, 'aprobada' | 'clase' | 'vencida'>
  esta: boolean
}) {
  const insignias = [
    esta && { clave: 'esta', texto: ETIQUETA_DE_ESTA, variant: 'outline' as const },
    fila.aprobada && {
      clave: 'aprobada',
      texto: ETIQUETA_DE_APROBADA,
      variant: 'secondary' as const,
    },
    fila.clase === 'final' && {
      clave: 'final',
      texto: ETIQUETA_DE_CLASE.final,
      variant: 'default' as const,
    },
    fila.vencida && {
      clave: 'vencida',
      texto: ETIQUETA_DE_VENCIDA,
      variant: 'destructive' as const,
    },
  ].filter((insignia) => insignia !== false)
  if (insignias.length === 0) {
    return null
  }
  return (
    <p className="flex flex-wrap gap-1">
      {insignias.map((insignia) => (
        <span
          key={insignia.clave}
          // «Esta · la que estás viendo» es larga: en una tarjeta angosta se parte en vez de cortarse.
          className={cn(
            badgeVariants({ variant: insignia.variant }),
            'h-auto min-h-5 max-w-full shrink whitespace-normal',
          )}
        >
          {insignia.texto}
        </span>
      ))}
    </p>
  )
}
