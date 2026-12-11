'use client'

import { formatearFecha } from '@/shared/lib/fechas'
import { AbrirResumen, MasAcciones, TarjetaDeLista } from '@/shared/ui/lista'
import { useRegional } from '@/shared/ui/regional'
import type { FilaDeCompra } from '../../../entities/compras/compra'
import { accionesDeLaCompra, nombreDeLaCompra, type AccionesDeLaCompra } from './acciones-de-compra'
import { ComprobanteDeLaCompra } from './comprobante-de-la-compra'
import { MontoDeLaCompra } from './monto-de-la-compra'

type Props = AccionesDeLaCompra & {
  filas: readonly FilaDeCompra[]
  etiqueta: string
}

// Las compras en el celular: una tarjeta por compra, del mismo alto (los renglones se reservan aunque no tengan dato) y el «⋯» arriba a la derecha. El título reserva su hueco.
export function TarjetasDeCompras({ filas, etiqueta, alEditar, alEliminar }: Props) {
  const { zonaHoraria } = useRegional()
  return (
    <ul className="grid grid-cols-[minmax(0,1fr)] gap-2" aria-label={etiqueta}>
      {filas.map((compra) => {
        const fecha = formatearFecha(compra.fecha, { zona: zonaHoraria })
        const nombre = nombreDeLaCompra(compra, fecha)
        const acciones = accionesDeLaCompra(compra, { alEditar, alEliminar })
        return (
          <TarjetaDeLista
            key={compra.id}
            alAbrir={
              alEditar
                ? () => {
                    alEditar(compra)
                  }
                : undefined
            }
            acciones={
              acciones.length > 0 ? (
                <MasAcciones nombre={nombre} acciones={acciones} id={`compra-${compra.id}-mas`} />
              ) : null
            }
          >
            <div className="grid min-w-0 gap-0.5 pr-10">
              {alEditar ? (
                <AbrirResumen nombre={nombre} className="min-w-0 font-medium break-words">
                  {compra.itemDescripcion ?? 'Sin repuesto'}
                </AbrirResumen>
              ) : (
                <span className="min-w-0 font-medium break-words">
                  {compra.itemDescripcion ?? 'Sin repuesto'}
                </span>
              )}
              <span className="text-(length:--text-sm) break-words text-(--color-ink-soft)">
                {compra.proveedor ?? 'Sin proveedor'} · {fecha}
              </span>
            </div>
            <div className="flex min-h-[44px] min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <MontoDeLaCompra compra={compra} />
              <ComprobanteDeLaCompra ruta={compra.comprobanteRuta} nombre={nombre} />
            </div>
            <p
              className="min-h-5 min-w-0 truncate text-(length:--text-sm) text-(--color-ink-soft)"
              title={compra.notas ?? undefined}
            >
              {compra.notas ?? ''}
            </p>
          </TarjetaDeLista>
        )
      })}
    </ul>
  )
}
