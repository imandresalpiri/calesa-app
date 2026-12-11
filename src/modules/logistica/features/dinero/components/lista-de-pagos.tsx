'use client'

import { UnaSolaVista } from '@/shared/ui/lista'
import { accionesDelPago } from '../../../entities/dinero/acciones-del-pago'
import type { PropsDeLaListaDePagos } from './props-de-la-lista-de-pagos'
import { FilaDePago } from './fila-de-pago'
import { TablaDePagosDelProyecto } from './tabla-de-pagos-del-proyecto'
import { TarjetasDePagosDelProyecto } from './tarjetas-de-pagos-del-proyecto'

type Props = PropsDeLaListaDePagos & {
  // La pestaña «Pagos» de un proyecto: tabla desde 768 px y tarjetas debajo. El hueco de un vehículo, estrecho, dibuja siempre sus tarjetas.
  enTabla?: boolean
}

// Los pagos de la unidad, de los más recientes a los más viejos. Sin ninguna suma: lo cobrado es la «Venta» del margen (la base la da). Una columna `minmax(0, 1fr)`: con el texto al 200 %
// nada ensancha el panel.
export function ListaDePagos({
  enTabla = false,
  pagos,
  etiqueta,
  permisos,
  alEditar,
  alEliminar,
  alConfirmar,
  alAnular,
}: Props) {
  if (enTabla) {
    const props = { pagos, etiqueta, permisos, alEditar, alEliminar, alConfirmar, alAnular }
    return (
      <UnaSolaVista
        tabla={() => <TablaDePagosDelProyecto {...props} />}
        tarjetas={() => <TarjetasDePagosDelProyecto {...props} />}
      />
    )
  }
  return (
    <ul className="grid grid-cols-[minmax(0,1fr)] gap-2" aria-label={etiqueta}>
      {pagos.map((pago) => (
        <FilaDePago
          key={pago.id}
          pago={pago}
          acciones={accionesDelPago(pago, permisos)}
          alEditar={() => {
            alEditar(pago.id)
          }}
          alEliminar={() => {
            alEliminar(pago.id)
          }}
          alConfirmar={() => {
            alConfirmar(pago.id)
          }}
          alAnular={() => {
            alAnular(pago.id)
          }}
        />
      ))}
    </ul>
  )
}
