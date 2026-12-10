import { Skeleton } from '@/shared/ui/skeleton'
import { EsqueletoDelGrupo } from './esqueleto-del-grupo'

// Mientras llega la bandeja del día: el título y cuatro grupos, en las mismas columnas que la bandeja. Fijo: no depende de lo que venga.
export function EsqueletoDeLaBandeja() {
  return (
    <div
      aria-busy="true"
      aria-label="Cargando la bandeja del día"
      className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3"
    >
      <div className="flex min-h-7 items-center">
        <Skeleton className="h-6 w-40" />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-3 lg:grid-cols-[repeat(2,minmax(0,1fr))]">
        {Array.from({ length: 4 }, (_, grupo) => (
          <EsqueletoDelGrupo key={grupo} />
        ))}
      </div>
    </div>
  )
}
