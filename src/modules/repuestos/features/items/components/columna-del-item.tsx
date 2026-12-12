'use client'

import { useMemo, type ReactNode } from 'react'
import type { CatalogosDeLaHoja, FilaDeLaHoja, MonedaDeLaHoja } from '../../../entities/items/hoja'
import type { FilaDeItem } from '../../../entities/nucleo/item'
import { CabeceraDelItem } from './cabecera-del-item'
import type { ContextoDeLaHoja } from './contexto-de-la-hoja'
import { useItemAbiertoEnLaHoja, type ItemAbiertoEnLaHoja } from './contexto-del-item-abierto'
import { DatosDelPedido } from './datos-del-pedido'
import { EstadoDelItem } from './estado-del-item'
import { TransporteDelItem } from './transporte-del-item'

// Lo que el servidor lee del ítem para mostrarlo sin la hoja (la Cadena): sólo lectura.
export type LecturaDelItem = {
  fila: FilaDeItem
  catalogos: CatalogosDeLaHoja
  monedas: readonly MonedaDeLaHoja[]
  cerrado: boolean
  // El instante de la lectura (ISO) y la zona de la empresa: «desde hace N días» cuenta contra el servidor.
  ahora: string
  zona: string
}

type Props = {
  // La fase como la leyó el servidor (el panel se relee al mover): se usa si la fila no está.
  fase: { nombre: string; color: string } | null
  // Lo que sigue del ítem («Qué falta», lo dibuja `logistica`, ya con su `?destino=`) y cómo va su cotización al cliente.
  queFalta: ReactNode
  cotizacion: ReactNode
  // Los últimos cambios de fase (la línea de tiempo de `logistica`); nulo si quien mira no ve el historial.
  historial: ReactNode
  // «Proveedor: …» de la última compra, sólo con `repuestos.costos.ver`; nulo, no hay dato.
  proveedor: ReactNode
  // «Cliente · Vehículo» en una línea que abre su ficha; nulo, ninguna.
  ubicacion: ReactNode
  // Sin panel de la hoja (la Cadena), lo que leyó el servidor.
  lectura?: LecturaDelItem
}

const SIN_GUARDAR = () => Promise.resolve()
const NADA = () => undefined

function contextoDeSoloLectura(l: LecturaDelItem): ContextoDeLaHoja {
  return {
    editable: false,
    catalogos: l.catalogos,
    monedas: l.monedas,
    monedaPorDefecto: l.monedas[0]?.codigo ?? null,
    errores: {},
    guardar: SIN_GUARDAR,
    alConfirmarNumero: NADA,
    alReiniciar: NADA,
  }
}

type Datos = {
  fila: FilaDeLaHoja | null
  contexto: ContextoDeLaHoja
  // Lo de la hoja (el transporte y lo del proyecto); nulo en la Cadena, que lo lee todo del servidor y no muestra el transporte.
  delPanel: ItemAbiertoEnLaHoja | null
  ahora: string | null
  zona: string | null
}

// Lo que dibuja la columna: lo vivo de la hoja si hay panel de la hoja; si no, lo que leyó el servidor, de sólo lectura.
function useDatos(lectura: LecturaDelItem | undefined): Datos | null {
  const delPanel = useItemAbiertoEnLaHoja()
  const soloLectura = useMemo(
    () => (lectura === undefined ? null : contextoDeSoloLectura(lectura)),
    [lectura],
  )
  if (delPanel !== null) {
    return {
      fila: delPanel.fila,
      contexto: delPanel.contexto,
      delPanel,
      ahora: delPanel.proyecto.ahora,
      zona: delPanel.proyecto.zona,
    }
  }
  if (lectura === undefined || soloLectura === null) return null
  return {
    fila: lectura.fila,
    contexto: soloLectura,
    delPanel: null,
    ahora: lectura.ahora,
    zona: lectura.zona,
  }
}

// Lo que el estado sabe de la fila: su fase (la de la fila manda sobre la que leyó el servidor), desde cuándo y contra qué reloj se cuenta.
function delEstado(datos: Datos | null, fase: Props['fase']) {
  return {
    fase: datos?.fila?.fase ?? fase,
    faseDesde: datos?.fila?.faseDesde ?? null,
    ahora: datos?.ahora ?? null,
    zona: datos?.zona ?? null,
  }
}

// El transporte sólo está dentro de la hoja (la Cadena no tiene el popover ni el proyecto).
function Transporte({ datos }: { datos: Datos & { fila: FilaDeLaHoja } }) {
  const { delPanel, fila } = datos
  if (delPanel === null) return null
  return (
    <TransporteDelItem
      fila={fila}
      transporte={delPanel.transporte}
      editable={delPanel.contexto.editable}
      llegadaDelVehiculo={delPanel.proyecto.llegadaDelVehiculo}
      apVenceEl={delPanel.proyecto.apVenceEl}
    />
  )
}

// El panel del ítem, de arriba abajo y en un solo nivel de secciones: la cabecera (qué es), su estado y seguimiento (el paso, la cotización al cliente y sus últimos cambios de fase), los datos del
// pedido, editables en su lugar, y el transporte. Sin la fila del ítem (no está en la hoja), sólo el estado.
export function ColumnaDelItem({
  fase,
  queFalta,
  cotizacion,
  historial,
  proveedor,
  ubicacion,
  lectura,
}: Props) {
  const datos = useDatos(lectura)
  const conFila = datos !== null && datos.fila !== null ? { ...datos, fila: datos.fila } : null
  return (
    <div className="@container grid min-w-0 gap-3" data-columna-del-item>
      {conFila === null ? null : (
        <CabeceraDelItem fila={conFila.fila} contexto={conFila.contexto} ubicacion={ubicacion} />
      )}
      <EstadoDelItem
        {...delEstado(datos, fase)}
        queFalta={queFalta}
        cotizacion={cotizacion}
        historial={historial}
      />
      {conFila === null ? null : (
        <>
          <DatosDelPedido fila={conFila.fila} contexto={conFila.contexto} proveedor={proveedor} />
          <Transporte datos={conFila} />
        </>
      )}
    </div>
  )
}
