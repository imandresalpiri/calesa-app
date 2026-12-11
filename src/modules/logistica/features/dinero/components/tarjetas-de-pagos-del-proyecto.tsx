'use client'

import { formatearFecha } from '@/shared/lib/fechas'
import { AbrirResumen, MasAcciones, TarjetaDeLista } from '@/shared/ui/lista'
import { useRegional } from '@/shared/ui/regional'
import { textoDelSello } from '../../../entities/dinero/pago'
import { ComprobanteDelPago } from './comprobante-del-pago'
import { InsigniaDelPago } from './insignia-del-pago'
import { menuDeLaFilaDePago } from './menu-del-pago'
import { MontoDeLaFila } from './monto-de-la-fila'
import type { PropsDeLaListaDePagos } from './props-de-la-lista-de-pagos'

// Los pagos de un proyecto en el celular: una tarjeta por pago, del mismo alto (el método y el sello reservan su renglón) y el «⋯» arriba a la derecha.
export function TarjetasDePagosDelProyecto(props: PropsDeLaListaDePagos) {
  const { pagos, etiqueta, alEditar } = props
  const { zonaHoraria } = useRegional()
  return (
    <ul className="grid grid-cols-[minmax(0,1fr)] gap-2" aria-label={etiqueta}>
      {pagos.map((pago) => {
        const nombre = `pago ${pago.concepto}`
        const menu = menuDeLaFilaDePago(pago, props)
        return (
          <TarjetaDeLista
            key={pago.id}
            alAbrir={() => {
              alEditar(pago.id)
            }}
            acciones={
              menu.length > 0 ? (
                <MasAcciones nombre={nombre} acciones={menu} id={`pago-${pago.id}-mas`} />
              ) : null
            }
          >
            <div className="grid min-w-0 gap-0.5 pr-10">
              <AbrirResumen nombre={nombre} className="min-w-0 font-medium break-words">
                {pago.concepto}
              </AbrirResumen>
              <span className="min-h-5 text-(length:--text-sm) break-words text-(--color-ink-soft)">
                {formatearFecha(pago.fecha, { zona: zonaHoraria })}
                {pago.metodo ? ` · ${pago.metodo}` : ''}
              </span>
            </div>
            <div className="flex min-h-[44px] min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <MontoDeLaFila monto={pago.monto} moneda={pago.moneda} montoBase={pago.montoBase} />
              <ComprobanteDelPago ruta={pago.comprobanteRuta} nombre={nombre} />
            </div>
            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
              <InsigniaDelPago pago={pago} />
              <span className="min-h-5 min-w-0 text-(length:--text-xs) break-words text-(--color-ink-soft)">
                {textoDelSello(pago, zonaHoraria) ?? ''}
              </span>
            </div>
          </TarjetaDeLista>
        )
      })}
    </ul>
  )
}
