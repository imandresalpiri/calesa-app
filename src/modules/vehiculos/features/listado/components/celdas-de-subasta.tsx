'use client'

import { TableCell } from '@/shared/ui/table'
import {
  aprobadaDeLaFila,
  type AprobadasDeLaPagina,
  type CotizacionAprobadaDeLaFila,
} from '../../../entities/cotizacion-aprobada-de-la-fila'
import type { Vehiculo } from '../../../entities/vehiculo'
import { CuentaRegresivaDelCierre } from '../../subasta/components/cuenta-regresiva-del-cierre'
import { CeldaDeCostoEstimado } from './costo-estimado'
import { CLASES_DE_LA_CUENTA, CLASES_DEL_COSTO_DESTACADO } from './jerarquia-de-la-subasta'

const VACIO = <span className="text-(--color-ink-faint)">—</span>

// La cuenta regresiva del cierre, en la columna pegada al nombre (sólo en un origen de subasta): la de un vehículo en subasta o, si no, «—» (el lugar no queda vacío).
function CeldaDelCierre({
  vehiculo,
  ahora,
}: {
  vehiculo: Pick<Vehiculo, 'situacion' | 'cierreSubastaEn'>
  ahora: string
}) {
  return (
    <TableCell className="whitespace-nowrap">
      {vehiculo.situacion === 'en_subasta' ? (
        <CuentaRegresivaDelCierre
          cierre={vehiculo.cierreSubastaEn}
          ahora={ahora}
          className={CLASES_DE_LA_CUENTA}
        />
      ) : (
        VACIO
      )}
    </TableCell>
  )
}

// El «Costo estimado» de la fila (a la derecha); en un origen de subasta va junto al cierre y destacado.
export function CeldaDelCosto({
  aprobada,
  destacado,
}: {
  aprobada: CotizacionAprobadaDeLaFila | null
  destacado: boolean
}) {
  return (
    <TableCell className={destacado ? `text-right ${CLASES_DEL_COSTO_DESTACADO}` : 'text-right'}>
      <CeldaDeCostoEstimado aprobada={aprobada} />
    </TableCell>
  )
}

// Lo que va pegado al nombre en un origen de subasta: el cierre y, con `cotizaciones.ver`, el «Costo estimado».
export function CeldasDelCierreYDelCosto({
  vehiculo,
  ahora,
  aprobadas,
}: {
  vehiculo: Pick<Vehiculo, 'id' | 'situacion' | 'cierreSubastaEn'>
  ahora: string
  aprobadas: AprobadasDeLaPagina | null
}) {
  return (
    <>
      <CeldaDelCierre vehiculo={vehiculo} ahora={ahora} />
      {aprobadas === null ? null : (
        <CeldaDelCosto aprobada={aprobadaDeLaFila(aprobadas, vehiculo.id)} destacado />
      )}
    </>
  )
}
