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
import type { FilaDeCompra } from '../../../entities/compras/compra'
import { accionesDeLaCompra, nombreDeLaCompra, type AccionesDeLaCompra } from './acciones-de-compra'
import { ComprobanteDeLaCompra } from './comprobante-de-la-compra'
import { MontoDeLaCompra } from './monto-de-la-compra'

type Props = AccionesDeLaCompra & {
  filas: readonly FilaDeCompra[]
  etiqueta: string
}

const SIN_DATO = <span className="text-(--color-ink-faint)">—</span>

// Las compras de un proyecto en escritorio, como la planilla: Fecha de compra (pegada), Repuesto, Proveedor, Monto, Comprobante, Notas (una línea) y «⋯». La fila abre la compra
// sólo si se puede editar; sin permiso o con el proyecto cerrado se lee sin «⋯».
export function TablaDeCompras({ filas, etiqueta, alEditar, alEliminar }: Props) {
  const { zonaHoraria } = useRegional()
  return (
    <TablaDeLista etiqueta={etiqueta}>
      <TableHeader>
        <TableRow>
          <CabeceraPegada lado="nombre" className="min-w-36">
            Fecha de compra
          </CabeceraPegada>
          <TableHead>Repuesto</TableHead>
          <TableHead>Proveedor</TableHead>
          <TableHead className="text-right">Monto</TableHead>
          <TableHead>Comprobante</TableHead>
          <TableHead>Notas</TableHead>
          <CabeceraPegada lado="acciones">
            <span className="sr-only">Acciones</span>
          </CabeceraPegada>
        </TableRow>
      </TableHeader>
      <TableBody>
        {filas.map((compra) => {
          const fecha = formatearFecha(compra.fecha, { zona: zonaHoraria })
          const nombre = nombreDeLaCompra(compra, fecha)
          const acciones = accionesDeLaCompra(compra, { alEditar, alEliminar })
          return (
            <FilaDeLista
              key={compra.id}
              alAbrir={
                alEditar
                  ? () => {
                      alEditar(compra)
                    }
                  : undefined
              }
            >
              <CeldaPegada lado="nombre" className="min-w-36 whitespace-nowrap">
                {alEditar ? (
                  <AbrirResumen nombre={nombre} className="font-medium text-(--color-ink)">
                    {fecha}
                  </AbrirResumen>
                ) : (
                  <span className="font-medium">{fecha}</span>
                )}
              </CeldaPegada>
              <TableCell className="max-w-56 truncate" title={compra.itemDescripcion ?? undefined}>
                {compra.itemDescripcion ?? SIN_DATO}
              </TableCell>
              <TableCell className="max-w-48 truncate" title={compra.proveedor ?? undefined}>
                {compra.proveedor ?? SIN_DATO}
              </TableCell>
              <TableCell className="text-right">
                <MontoDeLaCompra compra={compra} />
              </TableCell>
              <TableCell>
                <ComprobanteDeLaCompra ruta={compra.comprobanteRuta} nombre={nombre} />
              </TableCell>
              <TableCell className="max-w-64 truncate" title={compra.notas ?? undefined}>
                {compra.notas ?? SIN_DATO}
              </TableCell>
              <CeldaPegada lado="acciones">
                {acciones.length > 0 ? (
                  <MasAcciones nombre={nombre} acciones={acciones} id={`compra-${compra.id}-mas`} />
                ) : null}
              </CeldaPegada>
            </FilaDeLista>
          )
        })}
      </TableBody>
    </TablaDeLista>
  )
}
