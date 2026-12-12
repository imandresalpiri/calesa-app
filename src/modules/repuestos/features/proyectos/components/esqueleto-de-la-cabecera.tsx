import { Skeleton } from '@/shared/ui/skeleton'
import { MarcoDeLaCabecera } from './marco-de-la-cabecera'

// Lo que se ve mientras llega el proyecto: la misma tarjeta de la cabecera (`<MarcoDeLaCabecera>`) con sus huecos, del alto que tiene con datos.
export function EsqueletoDeLaCabecera() {
  return (
    <MarcoDeLaCabecera
      superior={<Skeleton className="h-5 w-40" />}
      cliente={
        <div className="grid min-w-0 flex-1 content-center gap-2 p-3">
          <Skeleton className="h-7 w-3/4" />
          <Skeleton className="h-5 w-1/2" />
        </div>
      }
      vehiculo={
        <div className="flex min-w-0 flex-1 items-center gap-3 p-3">
          <Skeleton className="aspect-4/3 w-24 shrink-0" />
          <div className="grid min-w-0 flex-1 gap-2">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
      }
    />
  )
}
