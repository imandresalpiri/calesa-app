import { Skeleton } from '@/shared/ui/skeleton'
import { EsqueletoDelGrupo } from './esqueleto-del-grupo'

// Mientras llega la página de un grupo: el camino de vuelta, el título y sus filas.
export function EsqueletoDeLaPaginaDelGrupo() {
  return (
    <div
      aria-busy="true"
      aria-label="Cargando el grupo"
      className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4"
    >
      <div className="grid gap-2">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-6 w-56" />
      </div>
      <EsqueletoDelGrupo />
    </div>
  )
}
