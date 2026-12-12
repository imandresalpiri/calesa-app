import { Skeleton } from '@/shared/ui/skeleton'

// Una tarjeta de proyecto que todavía no llegó: las mismas líneas y alturas que la de verdad (cliente y teléfono, vehículo con su portada y su VIN, la barra con su resumen, el pie), para
// que al llegar los datos nada se mueva.
function EsqueletoDeUnProyecto() {
  return (
    <li className="min-w-0">
      <div className="grid min-h-11 content-start gap-2 rounded-(--radius-card) border border-(--color-line) bg-(--color-surface) p-3">
        <div className="grid gap-1">
          <Skeleton className="h-6 w-3/5" />
          <Skeleton className="h-5 w-2/5" />
        </div>
        <div className="flex items-start gap-3">
          <Skeleton className="aspect-4/3 w-14 shrink-0 rounded-(--radius-sm)" />
          <div className="grid min-w-0 flex-1 gap-1">
            <Skeleton className="h-5 w-4/5" />
            <Skeleton className="h-5 w-3/5" />
          </div>
        </div>
        <div className="grid gap-1">
          <Skeleton className="h-2 w-full rounded-full" />
          <Skeleton className="h-10 w-full" />
        </div>
        <Skeleton className="h-10 w-full" />
      </div>
    </li>
  )
}

// `/repuestos` mientras carga: las dos filas de `BarraDeRepuestos` (las pestañas de origen y la de lo suyo), la fila de filtros y los proyectos en tarjetas del mismo alto, que es la
// vista de quien no eligió otra (en el celular, la única).
export function EsqueletoDeRepuestos() {
  return (
    <div role="status" aria-busy="true" aria-label="Cargando la lista" className="grid gap-4">
      <div aria-hidden className="grid gap-1">
        <div className="flex h-11 items-center gap-3 border-b border-(--color-line) px-3 md:h-9">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-20" />
        </div>
        <div className="h-11 md:h-8" />
      </div>
      <div aria-hidden className="grid gap-3">
        <div className="flex flex-wrap gap-2">
          <Skeleton className="size-[44px] shrink-0 md:size-9" />
          <Skeleton className="h-11 min-w-0 flex-1 basis-56 md:h-9" />
          <Skeleton className="h-11 w-40 md:h-9" />
        </div>
        <ul className="grid auto-rows-fr grid-cols-[minmax(0,1fr)] gap-2 md:grid-cols-[repeat(2,minmax(0,1fr))] xl:grid-cols-[repeat(3,minmax(0,1fr))]">
          {Array.from({ length: 6 }, (_, tarjeta) => (
            <EsqueletoDeUnProyecto key={tarjeta} />
          ))}
        </ul>
      </div>
    </div>
  )
}
