import { Skeleton } from '@/shared/ui/skeleton'

// El lugar de las cuatro tarjetitas de datos clave, del mismo alto que ellas.
export function EsqueletoDeDatosClave() {
  return (
    <div aria-hidden className="grid grid-cols-2 gap-2">
      {[0, 1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-[4.5rem] w-full rounded-(--radius-sm)" />
      ))}
    </div>
  )
}

// El lugar de los grupos: título y rejilla.
export function EsqueletoDeLosGrupos() {
  return (
    <div aria-label="Cargando la ficha" role="status" className="grid gap-6">
      {[0, 1, 2].map((i) => (
        <div key={i} className="grid gap-3">
          <Skeleton className="h-6 w-40" />
          <Skeleton className="h-28 w-full" />
        </div>
      ))}
    </div>
  )
}
