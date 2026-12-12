'use client'

import type { ReactNode } from 'react'
import { Monto } from '@/shared/ui/monto'
import type { CotizacionLeida } from '../../../entities/cotizador/hoja-de-lectura'
import { EstadoDeCotizacion } from './estado-de-cotizacion'

// Lo que se cotiza, ya resuelto por `src/app`: el título del vehículo del proyecto (o la etiqueta del externo) y su VIN; sin VIN no se dibuja.
export type QueSeCotiza = { titulo: string; vin: string | null }

type Props = {
  cotizacion: CotizacionLeida
  queSeCotiza: QueSeCotiza
  // El cliente del proyecto, ya dibujado por `src/app` (`repuestos` no cruza áreas): el mismo de la cabecera de `/repuestos/<id>`.
  cliente: ReactNode
  // El total que se muestra: el de la base en una hoja de lectura, el calculado en vivo en la borrador; nulo es «Sin total», nunca 0.
  total: string | null
  // «Aceptar» y el «⋯», a la derecha.
  acciones?: ReactNode
  // «Ayuda» (la ayuda al cotizar), en la misma fila que las acciones.
  ayuda?: ReactNode
}

// La cabecera de una cotización de repuestos, igual en las dos hojas: una tarjeta a todo el ancho. A la izquierda lo que se cotiza (el vehículo en grande, su
// VIN debajo y, chico, el cliente del proyecto); a la derecha «Cotización N.º», el estado, el TOTAL en grande y las acciones. Alto mínimo fijo en escritorio y el total con
// su ancho reservado: cambiar de cifra o de estado no mueve nada.
export function CabeceraDeCotizacion({
  cotizacion,
  queSeCotiza,
  cliente,
  total,
  acciones,
  ayuda,
}: Props) {
  return (
    <header className="grid gap-4 rounded-(--radius-card) border border-(--color-line) bg-(--color-surface) p-4 md:min-h-52 md:grid-cols-[minmax(0,1fr)_auto]">
      <div className="grid min-w-0 content-start gap-1">
        <p
          data-vehiculo-de-la-cotizacion=""
          className="line-clamp-2 text-(length:--text-xl) font-bold [overflow-wrap:anywhere]"
        >
          {queSeCotiza.titulo}
        </p>
        {queSeCotiza.vin ? (
          <p className="text-(length:--text-sm) [overflow-wrap:anywhere] tabular-nums">
            VIN: {queSeCotiza.vin}
          </p>
        ) : null}
        <p className="min-w-0 text-(length:--text-xs) text-(--color-ink-soft)">
          <span>Cliente: </span>
          {cliente}
        </p>
      </div>
      <div className="grid content-start gap-2 md:justify-items-end">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-(length:--text-lg) font-semibold">
            Cotización N.º {String(cotizacion.numero)}
          </h1>
          <EstadoDeCotizacion estado={cotizacion.estado} />
        </div>
        <div className="grid gap-0.5 md:justify-items-end">
          <span className="text-(length:--text-xs) font-medium tracking-wide text-(--color-ink-soft) uppercase">
            Total
          </span>
          <span
            data-total-de-la-cotizacion=""
            className="inline-flex h-10 items-center tabular-nums md:min-w-52 md:justify-end"
          >
            {total === null ? (
              <span className="text-(length:--text-lg) text-(--color-ink-soft)">Sin total</span>
            ) : (
              <Monto
                valor={Number(total)}
                moneda={cotizacion.moneda}
                className="text-(length:--text-2xl) font-bold"
              />
            )}
          </span>
        </div>
        {acciones || ayuda ? (
          <div className="flex flex-wrap items-start gap-2 md:justify-end">
            {/* En el celular, «Ayuda» va sola en su fila: si compartiera la de «Aceptar», el largo del motivo de abajo decidiría si cabe, y la
                cabecera cambiaría de alto al cambiar el motivo (al tocar una celda). */}
            {ayuda ? <div className="basis-full md:basis-auto">{ayuda}</div> : null}
            {acciones ? <div className="grid gap-1 md:justify-items-end">{acciones}</div> : null}
          </div>
        ) : null}
      </div>
    </header>
  )
}
