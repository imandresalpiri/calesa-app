import { Skeleton } from '@/shared/ui/skeleton'

// Apilado en un panel angosto y en una línea desde 36 rem (lo mide el `@container` de la tarjeta «Estado»).
export const MARCO_DE_LA_COTIZACION =
  'grid min-w-0 gap-1 @xl:grid-cols-[minmax(0,1fr)_auto] @xl:items-center @xl:gap-3'

export function EsqueletoDeLaCotizacionDelItem() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Cargando la cotización"
      className={MARCO_DE_LA_COTIZACION}
    >
      <Skeleton className="h-5 w-32 max-w-full" />
      <Skeleton className="h-11 w-36 md:h-9" />
    </div>
  )
}
