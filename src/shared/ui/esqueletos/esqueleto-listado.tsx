import type { ReactNode } from 'react'
import { cn } from 'cn'
import { ALTO_DEL_LISTADO, CAJA, ENVOLTORIO_DEL_AREA } from '../lista/caja-de-la-lista.estilos'
import { Skeleton } from '../skeleton'

type Props = {
  // Cuántas pestañas se esperan arriba (0 = el listado no tiene).
  pestanas?: number
  filas?: number
  columnas?: number
  // La fila lleva una miniatura adelante.
  conMiniatura?: boolean
  // Si la lista que carga va en la caja de la lista (`<CajaDeLaLista>`, todo `<FilterShell>`): en escritorio el esqueleto llena la ventana igual
  // que ella. Sin caja (`/actividad`, un panel, una hoja, lo diferido de una pantalla), del alto de sus filas.
  enCaja?: boolean
  // Lo que el listado dibuja arriba de la barra (el encabezado de una fase), ya en su forma de esqueleto.
  encabezado?: ReactNode
}

// Patrón «tabla + panel de filtros»: pestañas, barra con el botón de filtros y la búsqueda, el panel al costado desde 40 rem de listado y las
// filas de la altura de la densidad. Es la forma de `<FilterShell>`, con las mismas clases de la caja: mide lo mismo que lo que llega.
export function EsqueletoListado({
  pestanas = 0,
  filas = 8,
  columnas = 5,
  conMiniatura = false,
  enCaja = false,
  encabezado,
}: Props) {
  return (
    <div role="status" aria-busy="true" aria-label="Cargando la lista" className="@container/lista">
      <div className={cn('grid gap-3', enCaja && ALTO_DEL_LISTADO)}>
        {encabezado}
        {pestanas > 0 ? (
          <div className="flex gap-2 border-b border-(--color-line) pb-2">
            {Array.from({ length: pestanas }, (_, pestana) => (
              <Skeleton key={pestana} className="h-8 w-28" />
            ))}
          </div>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Skeleton className="size-[44px] shrink-0 md:size-9" />
          <Skeleton className="h-11 min-w-0 flex-1 basis-56 md:h-9" />
          <Skeleton className="h-11 w-40 md:h-9" />
        </div>
        <div
          className={cn(
            'grid items-start gap-4 @min-[40rem]:grid-cols-[15rem_minmax(0,1fr)]',
            enCaja && 'caja:flex-1 caja:items-stretch',
          )}
        >
          <div className="hidden content-start gap-4 overflow-hidden rounded-(--radius-card) border border-(--color-line) bg-(--color-surface) p-4 @min-[40rem]:grid">
            {Array.from({ length: 5 }, (_, filtro) => (
              <div key={filtro} className="grid gap-2">
                <Skeleton className="h-3.5 w-24" />
                <Skeleton className="h-9 w-full" />
              </div>
            ))}
          </div>
          <div
            className={cn(
              'overflow-hidden rounded-(--radius-card) border border-(--color-line) bg-(--color-surface)',
              enCaja && CAJA,
            )}
          >
            <div className={cn(enCaja && ENVOLTORIO_DEL_AREA)}>
              <div className={cn(enCaja && 'caja:absolute caja:inset-0 caja:overflow-hidden')}>
                {Array.from({ length: filas + 1 }, (_, fila) => (
                  <div
                    key={fila}
                    className="flex min-h-(--fila) items-center gap-4 border-b border-(--color-line) px-4 py-1.5 last:border-b-0"
                  >
                    {conMiniatura ? (
                      <Skeleton className="aspect-4/3 w-14 shrink-0 rounded-(--radius-sm)" />
                    ) : null}
                    {Array.from({ length: columnas }, (_, columna) => (
                      <Skeleton key={columna} className="h-3.5 flex-1" />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
