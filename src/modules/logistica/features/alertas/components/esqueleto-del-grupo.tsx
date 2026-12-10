import { Skeleton } from '@/shared/ui/skeleton'
import { TARJETA_DEL_GRUPO } from './aspecto-del-grupo'

// Un grupo mientras llega: la misma cabecera y cinco filas del mismo alto que las de verdad.
export function EsqueletoDelGrupo() {
  return (
    <div data-esqueleto-del-grupo="" className={TARJETA_DEL_GRUPO}>
      <div className="flex h-12 items-center gap-2 border-b border-(--color-line) px-3">
        <Skeleton className="size-7" />
        <Skeleton className="h-4 w-36" />
      </div>
      {Array.from({ length: 5 }, (_, fila) => (
        <div
          key={fila}
          className="flex h-16 items-center gap-3 border-b border-(--color-line) px-3 last:border-b-0"
        >
          <Skeleton className="h-9 w-12 shrink-0" />
          <div className="grid min-w-0 flex-1 gap-1.5">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-3 w-1/2" />
          </div>
          <Skeleton className="h-8 w-20 shrink-0" />
        </div>
      ))}
    </div>
  )
}
