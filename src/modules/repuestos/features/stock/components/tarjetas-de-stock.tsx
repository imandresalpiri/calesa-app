'use client'

import { formatearFecha } from '@/shared/lib/fechas'
import { formatearNumero } from '@/shared/lib/formato'
import { Badge } from '@/shared/ui/badge'
import { AbrirResumen, MasAcciones, TarjetaDeLista } from '@/shared/ui/lista'
import { Monto } from '@/shared/ui/monto'
import { useRegional } from '@/shared/ui/regional'
import {
  clienteDelStock,
  haceCuantoEnStock,
  tipoYCondicionDelStock,
  vehiculoDelStock,
} from '../../../entities/stock/vista'
import { DondeEstaElStock } from './donde-esta-el-stock'
import type { PropsDeLaListaDeStock } from './tabla-de-stock'

const SIN_DATO = '—'

// El stock en tarjetas (celular, o escritorio si así se eligió): todas del mismo alto, con las mismas líneas siempre (lo que falta dice «—»): el repuesto grande y su cantidad
// en una insignia; de qué vehículo y cliente vino; dónde está y desde cuándo; el precio y la observación. Un toque abre su panel de stock; el «⋯» va arriba a la derecha.
export function TarjetasDeStock({ filas, alAbrir, menu, ahora }: PropsDeLaListaDeStock) {
  const { zonaHoraria } = useRegional()
  return (
    <ul className="grid auto-rows-fr grid-cols-[minmax(0,1fr)] gap-2 md:grid-cols-[repeat(2,minmax(0,1fr))] xl:grid-cols-[repeat(3,minmax(0,1fr))]">
      {filas.map((fila) => {
        const tipo = tipoYCondicionDelStock(fila)
        return (
          <TarjetaDeLista
            key={fila.id}
            estirada
            alAbrir={() => {
              alAbrir(fila)
            }}
            acciones={<MasAcciones nombre={fila.descripcion} id={fila.id} acciones={menu(fila)} />}
          >
            <div className="flex min-w-0 flex-wrap items-start justify-between gap-x-3 gap-y-1">
              <AbrirResumen
                nombre={`ítem ${fila.descripcion}`}
                className="line-clamp-2 min-w-0 flex-1 text-(length:--text-lg) leading-snug font-semibold break-words text-(--color-ink)"
              >
                {fila.descripcion}
              </AbrirResumen>
              <Badge variant="secondary" className="shrink-0 tabular-nums">
                En stock: {formatearNumero(fila.stockCantidad)}
              </Badge>
            </div>
            <p className="min-h-5 truncate text-(length:--text-sm) text-(--color-ink-soft)">
              {tipo ?? SIN_DATO}
            </p>
            <p className="line-clamp-2 text-(length:--text-sm) [overflow-wrap:anywhere]">
              <span className="tabular-nums">#{fila.proyectoNumero}</span> ·{' '}
              {vehiculoDelStock(fila)}
              {fila.vehiculoVin ? ` · ${fila.vehiculoVin}` : ''}
              {fila.proyectoCerradoEn ? ' · Cerrado' : ''}
            </p>
            <p className="truncate text-(length:--text-sm)">
              <span className="text-(--color-ink-soft)">Cliente: </span>
              {clienteDelStock(fila) ?? SIN_DATO}
            </p>
            <p className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-(length:--text-sm)">
              <DondeEstaElStock fila={fila} />
              <span className="text-(--color-ink-soft)">
                desde {formatearFecha(fila.enStockDesde, { zona: zonaHoraria })} ·{' '}
                {haceCuantoEnStock(fila.enStockDesde, ahora)}
              </span>
            </p>
            <p className="text-(length:--text-sm)">
              <span className="text-(--color-ink-soft)">Precio: </span>
              {fila.precioCliente === null ? (
                SIN_DATO
              ) : (
                <Monto
                  valor={fila.precioCliente}
                  {...(fila.moneda ? { moneda: fila.moneda } : {})}
                />
              )}
            </p>
            <p className="line-clamp-2 min-h-10 text-(length:--text-sm) [overflow-wrap:anywhere] text-(--color-ink-soft)">
              {fila.notas ?? SIN_DATO}
            </p>
          </TarjetaDeLista>
        )
      })}
    </ul>
  )
}
