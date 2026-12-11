'use client'

import { formatearFecha } from '@/shared/lib/fechas'
import {
  AbrirResumen,
  CabeceraPegada,
  CeldaPegada,
  FilaDeLista,
  MasAcciones,
  TablaDeLista,
} from '@/shared/ui/lista'
import { useRegional } from '@/shared/ui/regional'
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'
import { ComprobanteDelPago } from './comprobante-del-pago'
import { InsigniaDelPago } from './insignia-del-pago'
import { menuDeLaFilaDePago } from './menu-del-pago'
import { MontoDeLaFila } from './monto-de-la-fila'
import type { PropsDeLaListaDePagos } from './props-de-la-lista-de-pagos'

const SIN_DATO = <span className="text-(--color-ink-faint)">—</span>

// Los pagos del cliente de un proyecto en escritorio: Fecha (pegada), Concepto, Método, Monto, Estado, Comprobante y «⋯» (confirmar, editar, ver el comprobante, eliminar y anular,
// según su estado y su permiso). La fila abre el pago: su formulario o, confirmado o sin permiso de editar, su lectura.
export function TablaDePagosDelProyecto(props: PropsDeLaListaDePagos) {
  const { pagos, etiqueta, alEditar } = props
  const { zonaHoraria } = useRegional()
  return (
    <TablaDeLista etiqueta={etiqueta}>
      <TableHeader>
        <TableRow>
          <CabeceraPegada lado="nombre" className="min-w-36">
            Fecha
          </CabeceraPegada>
          <TableHead>Concepto</TableHead>
          <TableHead>Método</TableHead>
          <TableHead className="text-right">Monto</TableHead>
          <TableHead>Estado</TableHead>
          <TableHead>Comprobante</TableHead>
          <CabeceraPegada lado="acciones">
            <span className="sr-only">Acciones</span>
          </CabeceraPegada>
        </TableRow>
      </TableHeader>
      <TableBody>
        {pagos.map((pago) => {
          const nombre = `pago ${pago.concepto}`
          const fecha = formatearFecha(pago.fecha, { zona: zonaHoraria })
          const menu = menuDeLaFilaDePago(pago, props)
          return (
            <FilaDeLista
              key={pago.id}
              alAbrir={() => {
                alEditar(pago.id)
              }}
            >
              <CeldaPegada lado="nombre" className="min-w-36 whitespace-nowrap">
                <AbrirResumen nombre={nombre} className="font-medium text-(--color-ink)">
                  {fecha}
                </AbrirResumen>
              </CeldaPegada>
              <TableCell className="max-w-64 truncate" title={pago.concepto}>
                {pago.concepto}
              </TableCell>
              <TableCell className="max-w-40 truncate" title={pago.metodo ?? undefined}>
                {pago.metodo ?? SIN_DATO}
              </TableCell>
              <TableCell className="text-right">
                <MontoDeLaFila monto={pago.monto} moneda={pago.moneda} montoBase={pago.montoBase} />
              </TableCell>
              <TableCell>
                <InsigniaDelPago pago={pago} />
              </TableCell>
              <TableCell>
                <ComprobanteDelPago ruta={pago.comprobanteRuta} nombre={nombre} />
              </TableCell>
              <CeldaPegada lado="acciones">
                {menu.length > 0 ? (
                  <MasAcciones nombre={nombre} acciones={menu} id={`pago-${pago.id}-mas`} />
                ) : null}
              </CeldaPegada>
            </FilaDeLista>
          )
        })}
      </TableBody>
    </TablaDeLista>
  )
}
