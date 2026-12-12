'use client'

import { formatearFecha } from '@/shared/lib/fechas'
import { cn } from 'cn'
import { AbrirResumen, MasAcciones, TarjetaDeLista, type AccionDeMenu } from '@/shared/ui/lista'
import { Monto } from '@/shared/ui/monto'
import { useRegional } from '@/shared/ui/regional'
import {
  textoDeLosRepuestos,
  totalDeRepuestos,
  type FilaDeLaLista,
} from '../../../entities/cotizador/lista-del-proyecto'
import { EstadoDeCotizacion } from './estado-de-cotizacion'

type Props = {
  fila: FilaDeLaLista
  acciones: readonly AccionDeMenu[]
  alAbrir: () => void
}

/** El título de una cotización en la lista: el mismo que el de su hoja («Cotización N.º 3»). */
export function tituloDeLaCotizacion(numero: number): string {
  return `Cotización N.º ${String(numero)}`
}

// La tarjeta de una cotización que no es la aceptada: número y estado, el total que guardó la base (nulo es «Sin total», nunca 0), cuántos repuestos y de qué
// bloque, y cuándo la creó y quién. Siempre las mismas líneas (sin repuestos dice «Sin repuestos»), en una grilla de filas iguales: todas miden lo mismo. Una anulada
// se atenúa con el color suave del texto (no con transparencia: se lee igual). Tocarla abre su hoja; el «⋯» va en su esquina de arriba a la derecha.
export function TarjetaDeCotizacion({ fila: c, acciones, alAbrir }: Props) {
  const { zonaHoraria } = useRegional()
  const titulo = tituloDeLaCotizacion(c.numero)
  const anulada = c.estado === 'anulada'
  return (
    <TarjetaDeLista
      estirada
      alAbrir={alAbrir}
      acciones={<MasAcciones nombre={titulo} id={`cotizacion-${c.id}-mas`} acciones={acciones} />}
    >
      <div
        className={cn('grid content-start gap-2', anulada && 'text-(--color-ink-soft)')}
        data-anulada={anulada ? '' : undefined}
      >
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <AbrirResumen nombre={titulo} className="min-w-0 font-medium break-words">
            {titulo}
          </AbrirResumen>
          <EstadoDeCotizacion estado={c.estado} />
        </div>
        <p className="min-h-7 text-(length:--text-lg)">
          {c.total === null ? (
            <span className="text-(length:--text-base) text-(--color-ink-soft)">Sin total</span>
          ) : (
            <Monto
              valor={Number(c.total)}
              moneda={c.moneda}
              className={cn('font-semibold', anulada && 'line-through')}
            />
          )}
        </p>
        <p className="min-w-0 text-(length:--text-sm) break-words">
          {totalDeRepuestos(c.importados, c.locales)}
          {c.importados + c.locales > 0
            ? ` · ${textoDeLosRepuestos(c.importados, c.locales)}`
            : null}
        </p>
        <p className="min-w-0 text-(length:--text-sm) break-words text-(--color-ink-soft)">
          Creada el {formatearFecha(c.creadoEn, { zona: zonaHoraria })}
          {c.creadaPor ? ` por ${c.creadaPor}` : null}
        </p>
      </div>
    </TarjetaDeLista>
  )
}
