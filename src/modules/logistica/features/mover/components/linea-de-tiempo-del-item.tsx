'use client'

import { useCallback } from 'react'
import { formatearFechaHora } from '@/shared/lib/fechas'
import { Button } from '@/shared/ui/button'
import { useRegional } from '@/shared/ui/regional'
import { Skeleton } from '@/shared/ui/skeleton'
import {
  leerHistorialDeLaUnidad,
  NO_SE_LEYO_EL_HISTORIAL,
} from '../../../areas/mover/composicion.client'
import {
  CAMBIOS_DEL_SEGUIMIENTO,
  lineaDelCambio,
  quienHizoElCambio,
} from '../../../entities/mover/historial'
import type { PedidoDeLaLista } from '../../../entities/mover/pagina-de-la-unidad'
import type { UnidadAbierta } from '../../../entities/nucleo/unidad'
import { useListaDeLaUnidad } from '../hooks/use-lista-de-la-unidad'

// El alto de la caja: cinco cambios de dos líneas. Cargando, vacío, con uno o con cinco, la caja mide lo mismo y nada de lo que sigue se mueve.
const CAJA = 'h-50 min-w-0'

// Los últimos cambios de fase de un ítem como una línea de tiempo corta (`docs/UX.md` › «Panel del ítem»): fase a la que pasó, quién, cuándo y su nota, hasta `CAMBIOS_DEL_SEGUIMIENTO`. Lee la
// primera página del historial (la misma del hueco «Historial», por `historial_fases_repuesto_idx`) cuando se monta y otra vez al cambiar la fase del ítem. El resto está en «Ver todo» (`verTodo`),
// que lo pone quien la aloja: abre el hueco entero en su drawer.
export function LineaDeTiempoDelItem({
  unidad,
  verTodo,
}: {
  unidad: UnidadAbierta
  verTodo: () => void
}) {
  const { zonaHoraria } = useRegional()
  const leer = useCallback((pedido: PedidoDeLaLista) => leerHistorialDeLaUnidad(pedido), [])
  const lista = useListaDeLaUnidad(unidad, leer, NO_SE_LEYO_EL_HISTORIAL, zonaHoraria)
  const { filas, error } = lista
  return (
    <div className="grid min-w-0 gap-1" data-linea-de-tiempo-del-item>
      <div className={CAJA}>
        {filas === null && error === null ? (
          <div aria-busy="true" aria-label="Cargando el historial" className="grid gap-2">
            <Skeleton className="h-9" />
            <Skeleton className="h-9" />
          </div>
        ) : filas === null ? (
          <div className="flex flex-wrap items-center gap-2 text-(length:--text-sm)">
            <p className="text-(--color-peligro-ink)">{error?.mensaje}</p>
            <Button type="button" variant="outline" size="sm" onClick={lista.reintentar}>
              Reintentar
            </Button>
          </div>
        ) : filas.length === 0 ? (
          <p className="text-(length:--text-sm) text-(--color-ink-soft)">
            Todavía no hay cambios de fase.
          </p>
        ) : (
          <ol className="grid auto-rows-[2.5rem] border-s border-(--color-line-strong)">
            {filas.slice(0, CAMBIOS_DEL_SEGUIMIENTO).map((cambio) => (
              <li key={cambio.id} className="relative min-w-0 ps-3 text-(length:--text-sm)">
                <span
                  aria-hidden
                  className="absolute top-1.5 -left-[3px] size-1.5 rounded-full bg-(--color-ink-soft)"
                />
                <p className="truncate font-medium" title={lineaDelCambio(cambio)}>
                  {lineaDelCambio(cambio)}
                </p>
                <p
                  className="truncate text-(length:--text-xs) text-(--color-ink-soft)"
                  title={cambio.nota ?? undefined}
                >
                  {quienHizoElCambio(cambio)} ·{' '}
                  <time dateTime={cambio.creadoEn}>
                    {formatearFechaHora(cambio.creadoEn, { zona: zonaHoraria })}
                  </time>
                  {cambio.nota ? ` · ${cambio.nota}` : ''}
                </p>
              </li>
            ))}
          </ol>
        )}
      </div>
      <div>
        <Button type="button" variant="ghost" size="sm" onClick={verTodo}>
          Ver todo
        </Button>
      </div>
    </div>
  )
}
