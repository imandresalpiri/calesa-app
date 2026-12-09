import { Skeleton } from '@/shared/ui/skeleton'

// El marco del renglón «Paso»: apilado en un panel angosto y en una línea desde 36 rem (lo mide el `@container` de la tarjeta «Estado»).
export const MARCO_DEL_PASO =
  'grid min-w-0 gap-1 @xl:grid-cols-[minmax(0,1fr)_auto] @xl:items-center @xl:gap-3'

// El renglón mientras llegan su código o su lectura: ocupa lo mismo que lo que viene.
export function EsqueletoDelPaso() {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Cargando lo que sigue"
      className={MARCO_DEL_PASO}
    >
      <Skeleton className="h-5 w-40 max-w-full" />
      <Skeleton className="h-11 w-32 md:h-9" />
    </div>
  )
}
