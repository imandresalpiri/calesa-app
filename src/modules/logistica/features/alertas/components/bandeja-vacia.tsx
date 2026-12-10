import type { Route } from 'next'
import Link from 'next/link'
import { CircleCheckIcon } from 'lucide-react'
import { RUTAS } from '@/shared/lib/rutas'
import { buttonVariants } from '@/shared/ui/button'
import { EstadoVacio } from '@/shared/ui/estados'
import { enElOrigen } from '../../../entities/nucleo/enlaces'
import { TARJETA_DEL_GRUPO } from './aspecto-del-grupo'

// Nada pendiente hoy en el origen: todos los grupos que ve quien mira están vacíos. Centrado, con el alto de un grupo lleno y el camino a la cadena del mismo origen.
export function BandejaVacia({ origenId }: { origenId: string }) {
  return (
    <div className={`${TARJETA_DEL_GRUPO} grid min-h-92 content-center`}>
      <EstadoVacio
        compacto
        Icono={CircleCheckIcon}
        titulo="Nada pendiente hoy"
        descripcion="No hay vehículos demorados ni documentos esperando."
        accion={
          <Link
            href={enElOrigen(RUTAS.logistica, origenId) as Route}
            className={buttonVariants({ variant: 'outline', className: 'h-11 md:h-9' })}
          >
            Ver la cadena
          </Link>
        }
      />
    </div>
  )
}
