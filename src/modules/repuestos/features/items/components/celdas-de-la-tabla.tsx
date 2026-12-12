'use client'

import type { ReactNode } from 'react'
import { formatearFecha } from '@/shared/lib/fechas'
import { formatearNumero } from '@/shared/lib/formato'
import { Badge } from '@/shared/ui/badge'
import { LARGO_MAXIMO_DE_NUMERO_DE_ORDEN } from '../../../entities/items/celda'
import { haceCuantoEnElEstado } from '../../../entities/items/dias'
import type { ClaveDeColumnaDeLaTabla } from '../../../entities/items/columnas-de-la-tabla'
import type { ClaveDeCatalogoDeLaHoja, FilaDeLaHoja } from '../../../entities/items/hoja'
import type { ApoyoDeLaLista } from './apoyo-de-la-tabla'
import { CeldaDeFecha } from './celda-de-fecha'
import { CeldaDeSeleccion } from './celda-de-seleccion'
import { CeldaDeTexto } from './celda-de-texto'
import { CeldaDeTransporte } from './celdas-de-transporte'
import { de, errorDe, opcionesDeCatalogo, precioDeItem, textoDeItem } from './controles-de-item'
import { FaseDelItemInsignia } from './fase-del-item'

const VACIO = <span className="text-(--color-ink-faint)">—</span>

// Una celda de catálogo editable (taller, bodega, vía): el valor guardado manda; «Sin definir» deja el ítem sin él.
export function CeldaDeCatalogo({
  fila,
  apoyo,
  catalogo,
  columna,
  campo,
  etiqueta,
}: {
  fila: FilaDeLaHoja
  apoyo: Pick<ApoyoDeLaLista, 'contexto'>
  catalogo: ClaveDeCatalogoDeLaHoja
  columna: 'taller_id' | 'bodega_id' | 'modo_transporte_id'
  campo: 'tallerId' | 'bodegaId' | 'modoTransporteId'
  etiqueta: string
}) {
  const c = apoyo.contexto
  const actual = fila[campo]
  return (
    <CeldaDeSeleccion
      etiqueta={de(fila, etiqueta)}
      columna={columna}
      valor={actual}
      opciones={opcionesDeCatalogo(c.catalogos[catalogo].valores, actual)}
      vacio="Sin definir"
      editable={c.editable}
      error={errorDe(fila, c, columna)}
      alGuardar={(valor) => c.guardar(fila.id, columna, valor)}
    />
  )
}

// El estado de un ítem: su fase (o «Sin estado»), desde cuándo y el botón del siguiente (o «Elegir fase»).
export function EstadoConDias({ fila, apoyo }: { fila: FilaDeLaHoja; apoyo: ApoyoDeLaLista }) {
  return (
    <div className="grid min-w-0 justify-items-start gap-1">
      {fila.fase === null ? (
        <Badge variant="outline">Sin estado</Badge>
      ) : (
        <FaseDelItemInsignia fase={fila.fase} />
      )}
      {fila.fase !== null && fila.faseDesde !== null ? (
        <span className="text-(length:--text-xs) text-(--color-ink-soft)">
          {haceCuantoEnElEstado(fila.faseDesde, apoyo.ahora, apoyo.zona)}
        </span>
      ) : null}
      {apoyo.siguiente(fila)}
    </div>
  )
}

// Lo que el repuesto tiene en stock (nada si no hay): va con su nombre, en la tabla y en la tarjeta.
export function EnStock({ fila }: { fila: FilaDeLaHoja }) {
  if (fila.stockCantidad <= 0) return null
  return (
    <Badge variant="outline" className="w-fit tabular-nums">
      En stock: {formatearNumero(fila.stockCantidad)}
    </Badge>
  )
}

function Fecha({ fecha, nota }: { fecha: string | null; nota?: string }) {
  if (fecha === null) return VACIO
  return (
    <span className="whitespace-nowrap tabular-nums">
      {formatearFecha(fecha)}
      {nota ? <span className="text-(--color-ink-soft)"> {nota}</span> : null}
    </span>
  )
}

export function Pedido({
  fila,
  apoyo,
}: {
  fila: FilaDeLaHoja
  apoyo: Pick<ApoyoDeLaLista, 'contexto'>
}) {
  const c = apoyo.contexto
  return (
    <CeldaDeFecha
      etiqueta={de(fila, 'Fecha de pedido')}
      columna="pedido_el"
      valor={fila.pedidoEl}
      editable={c.editable}
      error={errorDe(fila, c, 'pedido_el')}
      alGuardar={(valor) => c.guardar(fila.id, 'pedido_el', valor)}
    />
  )
}

export function NumeroDeOrden({
  fila,
  apoyo,
}: {
  fila: FilaDeLaHoja
  apoyo: Pick<ApoyoDeLaLista, 'contexto'>
}) {
  const c = apoyo.contexto
  return (
    <CeldaDeTexto
      etiqueta={de(fila, 'N.º de orden')}
      columna="numero_de_orden"
      valor={fila.numeroDeOrden}
      editable={c.editable}
      maximo={LARGO_MAXIMO_DE_NUMERO_DE_ORDEN}
      error={errorDe(fila, c, 'numero_de_orden')}
      alGuardar={(valor) => c.guardar(fila.id, 'numero_de_orden', valor)}
    />
  )
}

type Renderizador = (fila: FilaDeLaHoja, apoyo: ApoyoDeLaLista) => ReactNode

function catalogoDe(
  catalogo: ClaveDeCatalogoDeLaHoja,
  columna: 'taller_id' | 'bodega_id' | 'modo_transporte_id',
  campo: 'tallerId' | 'bodegaId' | 'modoTransporteId',
  etiqueta: string,
): Renderizador {
  return function renderizarCatalogo(fila, apoyo) {
    return (
      <CeldaDeCatalogo
        fila={fila}
        apoyo={apoyo}
        catalogo={catalogo}
        columna={columna}
        campo={campo}
        etiqueta={etiqueta}
      />
    )
  }
}

function transporteDe(campo: 'contenedor' | 'salida' | 'llegada_estimada'): Renderizador {
  return function renderizarTransporte(fila, apoyo) {
    return <CeldaDeTransporte fila={fila} campo={campo} apoyo={apoyo} />
  }
}

function Proveedor({ fila, apoyo }: { fila: FilaDeLaHoja; apoyo: ApoyoDeLaLista }) {
  const proveedor = apoyo.proveedores?.[fila.id] ?? null
  return proveedor === null ? VACIO : <span className="[overflow-wrap:anywhere]">{proveedor}</span>
}

// Lo de cada columna de la tabla, salvo la primera (el repuesto, que arma la fila): la misma pieza para la tabla y para las tarjetas.
const CELDAS: Record<Exclude<ClaveDeColumnaDeLaTabla, 'repuesto'>, Renderizador> = {
  precio: (fila, apoyo) => precioDeItem(fila, apoyo.contexto),
  tracking: (fila, apoyo) => textoDeItem(fila, apoyo.contexto, 'tracking'),
  estado: (fila, apoyo) => <EstadoConDias fila={fila} apoyo={apoyo} />,
  pedido: (fila, apoyo) => <Pedido fila={fila} apoyo={apoyo} />,
  taller: catalogoDe('taller', 'taller_id', 'tallerId', 'Taller'),
  bodega: catalogoDe('bodega', 'bodega_id', 'bodegaId', 'Bodega'),
  proveedor: (fila, apoyo) => <Proveedor fila={fila} apoyo={apoyo} />,
  via: catalogoDe('modo_transporte', 'modo_transporte_id', 'modoTransporteId', 'Vía de transporte'),
  contenedor: transporteDe('contenedor'),
  salida: transporteDe('salida'),
  llegada_estimada: transporteDe('llegada_estimada'),
  llegada_del_vehiculo: (_fila, apoyo) => (
    <Fecha
      fecha={apoyo.llegadaDelVehiculo?.fecha ?? null}
      {...(apoyo.llegadaDelVehiculo?.estimada ? { nota: '(estimada)' } : {})}
    />
  ),
  vencimiento_ap: (_fila, apoyo) => <Fecha fecha={apoyo.apVenceEl} />,
  orden: (fila, apoyo) => <NumeroDeOrden fila={fila} apoyo={apoyo} />,
  observaciones: (fila, apoyo) => textoDeItem(fila, apoyo.contexto, 'notas'),
}

export function celdaDe(
  clave: Exclude<ClaveDeColumnaDeLaTabla, 'repuesto'>,
  fila: FilaDeLaHoja,
  apoyo: ApoyoDeLaLista,
): ReactNode {
  return CELDAS[clave](fila, apoyo)
}
