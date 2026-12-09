import { Skeleton } from '../skeleton'

type Props = {
  bloques?: number
  // Inicio: sin título a la vista, arriba va sólo el botón «Personalizar» a la derecha.
  sinTitulo?: boolean
}

// Patrón «bandeja»: el título y una grilla de bloques con su contador.
export function EsqueletoBandeja({ bloques = 6, sinTitulo = false }: Props) {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Cargando la bandeja"
      className={sinTitulo ? 'grid gap-3' : 'grid gap-5'}
    >
      {sinTitulo ? (
        <Skeleton className="h-[44px] w-32 justify-self-end md:h-8" />
      ) : (
        <div className="grid gap-2">
          <Skeleton className="h-7 w-64 max-w-full" />
          <Skeleton className="h-4 w-80 max-w-full" />
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {Array.from({ length: bloques }, (_, bloque) => (
          <Skeleton key={bloque} className="h-36 rounded-(--radius-card)" />
        ))}
      </div>
    </div>
  )
}
