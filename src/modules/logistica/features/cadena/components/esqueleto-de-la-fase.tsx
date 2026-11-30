import { EsqueletoListado } from '@/shared/ui/esqueletos'
import { Skeleton } from '@/shared/ui/skeleton'

// Mientras llega la lista de una fase: el encabezado y la lista con su barra de filtros, en la forma de la caja de la lista. Fijo: no depende de
// lo que venga.
export function EsqueletoDeLaFase() {
  return (
    <EsqueletoListado
      enCaja
      filas={8}
      columnas={6}
      encabezado={
        <div className="grid gap-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-7 w-48" />
        </div>
      }
    />
  )
}
