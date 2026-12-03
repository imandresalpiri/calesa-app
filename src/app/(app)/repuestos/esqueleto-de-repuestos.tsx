import { EsqueletoListado } from '@/shared/ui/esqueletos'
import { Skeleton } from '@/shared/ui/skeleton'

// `/repuestos` mientras carga: las dos filas de `BarraDeRepuestos` (las pestañas de origen y la de lo suyo) y la lista.
export function EsqueletoDeRepuestos() {
  return (
    <div className="grid gap-4">
      <div aria-hidden className="grid gap-1">
        <div className="flex h-11 items-center gap-3 border-b border-(--color-line) px-3 md:h-9">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-20" />
        </div>
        <div className="h-11 md:h-8" />
      </div>
      <EsqueletoListado filas={8} columnas={6} />
    </div>
  )
}
