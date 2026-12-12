'use client'

import type { CSSProperties } from 'react'
import { formatearNumero } from '@/shared/lib/formato'
import {
  AbrirResumen,
  CabeceraPegada,
  CeldaPegada,
  FilaDeLista,
  MasAcciones,
  TablaDeLista,
} from '@/shared/ui/lista'
import { TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/shared/ui/table'
import { XCELL_COMPACTA } from '@/shared/ui/xcell'
import { columnasDeLaTabla } from '../../../entities/items/columnas-de-la-tabla'
import type { FilaDeLaHoja } from '../../../entities/items/hoja'
import { queEsElItem } from '../../../entities/items/que-es'
import type { ApoyoDeLaLista } from './apoyo-de-la-tabla'
import { celdaDe, EnStock } from './celdas-de-la-tabla'

// El ancho mínimo de cada columna (la primera es la pegada de `CeldaPegada`): un tracking de 22 dígitos, un precio con su moneda o una fecha no se cortan.
const ANCHO: Record<string, string> = {
  precio: 'min-w-36',
  tracking: 'min-w-56',
  estado: 'min-w-44',
  pedido: 'min-w-40',
  taller: 'min-w-40',
  bodega: 'min-w-40',
  proveedor: 'min-w-40',
  via: 'min-w-36',
  contenedor: 'min-w-40',
  salida: 'min-w-36',
  llegada_estimada: 'min-w-36',
  llegada_del_vehiculo: 'min-w-40',
  vencimiento_ap: 'min-w-36',
  orden: 'min-w-40',
  observaciones: 'min-w-64',
}

// La barra de pestañas del proyecto va pegada arriba (44 px): la cabecera de la tabla se pega justo debajo.
const DEBAJO_DE_LAS_PESTANAS = { '--alto-de-la-barra-del-listado': '2.75rem' } as CSSProperties

type Props = { filas: readonly FilaDeLaHoja[]; apoyo: ApoyoDeLaLista }

function FilaDeLaTabla({ fila, apoyo }: { fila: FilaDeLaHoja; apoyo: ApoyoDeLaLista }) {
  const queEs = queEsElItem(fila, apoyo.contexto.catalogos)
  const nombre = queEs ?? fila.descripcion
  return (
    <FilaDeLista
      data-fila-de-item={fila.id}
      data-tarjeta-de-item={fila.id}
      alAbrir={() => {
        apoyo.alAbrir(fila.id)
      }}
    >
      <CeldaPegada lado="nombre" className="align-top">
        <div className="grid min-w-0 gap-0.5 py-1">
          <AbrirResumen nombre={nombre} className="min-w-0 font-medium [overflow-wrap:anywhere]">
            {nombre}
          </AbrirResumen>
          {queEs === null ? null : (
            <span
              title={fila.descripcion}
              className="truncate text-(length:--text-sm) text-(--color-ink-soft)"
            >
              {fila.descripcion}
            </span>
          )}
          <span className="text-(length:--text-xs) text-(--color-ink-soft) tabular-nums">
            Cantidad: {formatearNumero(fila.cantidad)}
          </span>
          <EnStock fila={fila} />
        </div>
      </CeldaPegada>
      {columnasDeLaTabla(apoyo.proveedores !== null)
        .slice(1)
        .map((columna) => (
          <TableCell key={columna.clave} className="align-top">
            {celdaDe(columna.clave as Exclude<typeof columna.clave, 'repuesto'>, fila, apoyo)}
          </TableCell>
        ))}
      <CeldaPegada lado="acciones" className="align-top">
        <MasAcciones nombre={fila.descripcion} id={fila.id} acciones={apoyo.acciones(fila)} />
      </CeldaPegada>
    </FilaDeLista>
  )
}

// Los repuestos del proyecto como la hoja «Pedidos» de la persona: una fila por repuesto con sus 16 columnas en el orden de la hoja. El repuesto va pegado a la izquierda y el «⋯» a la derecha; los
// encabezados quedan fijos bajo las pestañas y la tabla se desplaza de lado dentro de su tarjeta, nunca la página. Cada celda se edita ahí mismo; un clic en cualquier otra parte de la fila abre
// su panel.
export function TablaDeItems({ filas, apoyo }: Props) {
  const columnas = columnasDeLaTabla(apoyo.proveedores !== null)
  return (
    <div style={DEBAJO_DE_LAS_PESTANAS} className={XCELL_COMPACTA}>
      <TablaDeLista etiqueta="Repuestos del proyecto">
        <TableHeader>
          <TableRow>
            {columnas.map((columna) =>
              columna.clave === 'repuesto' ? (
                <CabeceraPegada key={columna.clave} lado="nombre">
                  {columna.titulo}
                </CabeceraPegada>
              ) : (
                <TableHead
                  key={columna.clave}
                  className={`whitespace-nowrap ${ANCHO[columna.clave] ?? ''}`}
                >
                  {columna.titulo}
                </TableHead>
              ),
            )}
            <CabeceraPegada lado="acciones">
              <span className="sr-only">Acciones</span>
            </CabeceraPegada>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filas.map((fila) => (
            <FilaDeLaTabla key={fila.id} fila={fila} apoyo={apoyo} />
          ))}
        </TableBody>
      </TablaDeLista>
    </div>
  )
}
