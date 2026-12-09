import { cn } from 'cn'
import { Skeleton } from '@/shared/ui/skeleton'

// El resumen de una tarjeta mientras llega del servidor: dos barras y el renglón del aviso, del mismo alto que `ResumenDeLaTarjeta` (nada salta). `lineas={3}` para la que
// dirá tres (Dinero con sus tres vistas): en laptop la tarjeta mide lo de su contenido. Compatible con servidor.
export function EsqueletoDelResumen({ lineas = 2 }: { lineas?: 2 | 3 }) {
  return (
    <>
      <div
        className={cn(
          'grid min-h-10 content-start gap-1.5 pt-0.5',
          lineas === 3
            ? 'unidad-en-laptop:min-h-[calc(3*1.375*var(--text-sm))]'
            : 'unidad-en-laptop:min-h-9',
        )}
      >
        <Skeleton className="h-3.5 w-4/5" />
        <Skeleton className="h-3.5 w-3/5" />
      </div>
      <div className="h-5" />
    </>
  )
}

// Una tarjeta entera mientras llega la página (`loading.tsx`): el alto de `TarjetaDeLaUnidad` (en laptop, el de dos líneas).
export function EsqueletoDeLaTarjeta() {
  return <Skeleton className="unidad-en-laptop:h-25.5 h-36 rounded-(--radius-card)" />
}
