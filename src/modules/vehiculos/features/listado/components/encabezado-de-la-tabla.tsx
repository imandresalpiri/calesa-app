'use client'

import type { ReactNode } from 'react'
import { CabeceraPegada } from '@/shared/ui/lista'
import { TableHead, TableHeader, TableRow } from '@/shared/ui/table'
import type { CampoDeVehiculo } from '../../../entities/campo'
import { etiquetaDeComun } from '../../../entities/comunes'
import {
  ROTULO_DE_LA_COMPRA_DIRECTA,
  type ColumnaDeCompraDirecta,
} from '../../../entities/compra-directa-de-la-fila'
import { ROTULO_DEL_COSTO_ESTIMADO } from '../../../entities/cotizacion-aprobada-de-la-fila'
import type { ColumnaDePrecio } from '../../../entities/precio-de-la-fila'
import { CasillaDeSeleccion } from '../../papelera/components/casilla-de-seleccion'
import type { SeleccionDelListado } from '../../papelera/hooks/use-papelera-del-listado'
import { ROTULO_DEL_CIERRE } from './jerarquia-de-la-subasta'
import { EncabezadoDePrecio } from './precio-de-la-fila'

type QueColumnas = {
  // Los campos «en tarjeta» del layout, una columna cada uno.
  columnas: readonly CampoDeVehiculo[]
  // En un origen de subasta, «Lote» y «Compra directa».
  columnaCompra: ColumnaDeCompraDirecta
  esSubasta: boolean
  // «Costo estimado»: sólo si quien mira ve cotizaciones.
  conCosto: boolean
  conMenu: boolean
}

type Props = QueColumnas & {
  encabezado: ReactNode
  seleccion: SeleccionDelListado
  columnaPrecio: ColumnaDePrecio
}

// Cuántas columnas dibuja `<EncabezadoDeLaTabla>` (lo que ocupa una fila que las cruza): el nombre, la fase, el año y el precio, más las que dependen del origen y de
// quien mira.
export function cantidadDeColumnas(que: QueColumnas): number {
  const propias = que.columnas.length + (que.columnaCompra.tipo === 'no_aplica' ? 0 : 2)
  return 4 + propias + [que.esSubasta, que.conCosto, que.conMenu].filter(Boolean).length
}

// La cabecera de la tabla del inventario: las mismas columnas, en el mismo orden, que cada fila (`tabla-de-vehiculos.tsx`).
export function EncabezadoDeLaTabla({
  encabezado,
  seleccion,
  columnas,
  columnaPrecio,
  columnaCompra,
  esSubasta,
  conCosto,
  conMenu,
}: Props) {
  return (
    <TableHeader>
      <TableRow>
        <CabeceraPegada lado="nombre">
          <div className="flex items-center gap-3">
            {seleccion.seleccionables.size > 0 ? (
              <CasillaDeSeleccion
                etiqueta="Seleccionar todos"
                elegida={seleccion.elegidas.size === seleccion.seleccionables.size}
                alCambiar={seleccion.alternarTodas}
              />
            ) : null}
            {encabezado}
          </div>
        </CabeceraPegada>
        {esSubasta ? <TableHead>{ROTULO_DEL_CIERRE}</TableHead> : null}
        {esSubasta && conCosto ? (
          <TableHead className="text-right">{ROTULO_DEL_COSTO_ESTIMADO}</TableHead>
        ) : null}
        <TableHead>Fase</TableHead>
        <TableHead className="text-right">Año</TableHead>
        {columnaCompra.tipo === 'no_aplica' ? null : (
          <TableHead>{etiquetaDeComun('lote')}</TableHead>
        )}
        <TableHead className="text-right">
          <EncabezadoDePrecio columna={columnaPrecio} />
        </TableHead>
        {columnaCompra.tipo === 'no_aplica' ? null : (
          <TableHead className="text-right">{ROTULO_DE_LA_COMPRA_DIRECTA}</TableHead>
        )}
        {!conCosto || esSubasta ? null : (
          <TableHead className="text-right">{ROTULO_DEL_COSTO_ESTIMADO}</TableHead>
        )}
        {columnas.map((campo) => (
          <TableHead key={campo.clave}>{campo.etiqueta}</TableHead>
        ))}
        {conMenu ? (
          <CabeceraPegada lado="acciones">
            <span className="sr-only">Acciones</span>
          </CabeceraPegada>
        ) : null}
      </TableRow>
    </TableHeader>
  )
}
