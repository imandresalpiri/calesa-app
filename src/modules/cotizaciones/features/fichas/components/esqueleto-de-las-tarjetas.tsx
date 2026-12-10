import { Skeleton } from '@/shared/ui/skeleton'

// Mientras llegan las cotizaciones de una ficha (hasta acercarse, mientras llega su código y mientras lee): tres tarjetas, con letrero para quien lee en voz alta. Aparte de
// los componentes para que `diferidos.tsx` no los arrastre a la carga en frío. Del alto de la tarjeta que llega: la del vehículo suma «Aprobar esta»; la del lead, `sinPie`, no.
export function EsqueletoDeLasTarjetas({ sinPie = false }: { sinPie?: boolean }) {
  const alto = sinPie ? 'h-84' : 'h-96'
  return (
    <div
      aria-busy="true"
      aria-label="Cargando las cotizaciones"
      className="flex gap-3 overflow-hidden"
    >
      <Skeleton className={`${alto} w-68 shrink-0`} />
      <Skeleton className={`${alto} w-68 shrink-0`} />
      <Skeleton className={`${alto} w-68 shrink-0 max-md:hidden`} />
    </div>
  )
}
