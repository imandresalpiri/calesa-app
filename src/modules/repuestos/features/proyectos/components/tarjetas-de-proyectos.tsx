'use client'

import { Fragment } from 'react'
import { formatearFecha } from '@/shared/lib/fechas'
import { SeparadorEnLista } from '@/shared/ui/filtros'
import { AbrirResumen, SufijoDeVisto, TarjetaDeLista } from '@/shared/ui/lista'
import { useRegional } from '@/shared/ui/regional'
import {
  estadoDeLaFila,
  textoDeItems,
  vehiculoDeLaFila,
  type FilaDeProyecto,
} from '../../../entities/proyectos/listado'
import type { OrdenDelListado } from '../../../entities/proyectos/pagina-ordenada'
import { EstadoDelProyecto } from './estado-del-proyecto'

type Props = {
  proyectos: readonly FilaDeProyecto[]
  // Cuántos de la página, los primeros, cumplen los filtros; nulo si los filtros filtran.
  orden: OrdenDelListado | null
  alAbrir: (id: string) => void
}

// Los proyectos de la página en el celular: una tarjeta por proyecto, con lo mismo que la fila de la tabla. Un toque abre el proyecto.
export function TarjetasDeProyectos({ proyectos, orden, alAbrir }: Props) {
  const { zonaHoraria } = useRegional()
  return (
    <ul className="grid grid-cols-[minmax(0,1fr)] gap-2">
      {proyectos.map((proyecto, indice) => {
        const vehiculo = vehiculoDeLaFila(proyecto)
        return (
          <Fragment key={proyecto.id}>
            {orden?.cumplen === indice ? <SeparadorEnLista /> : null}
            <TarjetaDeLista
              idDeVisto={proyecto.id}
              alAbrir={() => {
                alAbrir(proyecto.id)
              }}
            >
              <div className="flex min-w-0 flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <AbrirResumen
                  nombre={`proyecto ${String(proyecto.numero)}`}
                  className="min-w-0 font-medium break-words text-(--color-ink) tabular-nums"
                >
                  #{proyecto.numero} · {vehiculo.titulo}
                </AbrirResumen>
                {/* Fuera del botón: su `aria-label` tapa a los hijos. */}
                <SufijoDeVisto id={proyecto.id} />
                <EstadoDelProyecto estado={estadoDeLaFila(proyecto)} />
              </div>
              {vehiculo.detalle ? (
                <p className="text-(length:--text-sm) [overflow-wrap:anywhere] text-(--color-ink-soft)">
                  {vehiculo.detalle}
                </p>
              ) : null}
              <p className="text-(length:--text-sm) [overflow-wrap:anywhere] text-(--color-ink-soft)">
                {proyecto.clienteNombre ?? 'Sin cliente'} · {textoDeItems(proyecto.items)} ítems ·{' '}
                {formatearFecha(proyecto.ultimaActividad, { zona: zonaHoraria })}
              </p>
            </TarjetaDeLista>
          </Fragment>
        )
      })}
    </ul>
  )
}
