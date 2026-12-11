// La vista «Stock» de `/repuestos` (8.10-3, C7): `?vista=stock` y sus paneles. Puro. Las claves las comparten el servidor (qué vista lee la página) y el navegador (qué panel
// abre la fila).
import { RUTAS } from '@/shared/lib/rutas'
import type { FilaDeStock } from './listado'
import { CLAVE_DE_ITEM_DE_STOCK, PANEL_STOCK } from './paneles'

export const CLAVE_DE_VISTA_DE_REPUESTOS = 'vista'
export const VISTA_DE_STOCK = 'stock'

export const PANEL_REASIGNAR_STOCK = 'reasignar-stock'
export const PANEL_VENDER_STOCK = 'vender-stock'
export const PANEL_DEVOLVER_STOCK = 'devolver-stock'
export const MENSAJE_YA_NO_ESTA_EN_STOCK = 'Ese ítem ya no está en stock.'

/** `?vista=stock` elige la vista «Stock»; cualquier otra cosa (o nada) es «Proyectos». */
export function esVistaDeStock(texto: string | null | undefined): boolean {
  return texto === VISTA_DE_STOCK
}

/** El ítem en la hoja de su proyecto, con su panel de stock abierto (el historial y «Pasar a stock», 8.10-2). */
export function rutaDelStockDelItem(fila: Pick<FilaDeStock, 'id' | 'proyectoId'>): string {
  const parametros = new URLSearchParams({ panel: PANEL_STOCK, [CLAVE_DE_ITEM_DE_STOCK]: fila.id })
  return `${RUTAS.repuestos}/${fila.proyectoId}?${parametros.toString()}`
}

/** Cómo se nombra el vehículo del proyecto de origen: el título si quien mira lo ve; si es externo, su etiqueta. */
export function vehiculoDelStock(
  fila: Pick<FilaDeStock, 'vehiculoId' | 'vehiculoTitulo' | 'vehiculoEtiqueta'>,
): string {
  if (fila.vehiculoId !== null) return fila.vehiculoTitulo ?? 'Vehículo que no puedes ver'
  return fila.vehiculoEtiqueta ? `Externo · ${fila.vehiculoEtiqueta}` : 'Externo'
}

export const CLIENTE_DEL_STOCK_QUE_NO_PUEDES_VER = 'Cliente que no puedes ver'
export const VEHICULO_DEL_STOCK_QUE_NO_PUEDES_VER = 'Vehículo que no puedes ver'
export const SIN_FASE_EN_EL_STOCK = 'Sin fase'

/** El cliente de origen: el nombre, «Cliente que no puedes ver» si hay un lead que quien mira no ve, o nulo sin cliente. */
export function clienteDelStock(
  fila: Pick<FilaDeStock, 'clienteNombre' | 'clienteOculto'>,
): string | null {
  if (fila.clienteOculto) return CLIENTE_DEL_STOCK_QUE_NO_PUEDES_VER
  const nombre = fila.clienteNombre?.trim() ?? ''
  return nombre === '' ? null : nombre
}

/** Debajo del repuesto, chico: su tipo y su condición («Bomba de agua» · «Usado»). */
export function tipoYCondicionDelStock(
  fila: Pick<FilaDeStock, 'tipoPieza' | 'condicion'>,
): string | null {
  const partes = [fila.tipoPieza, fila.condicion].filter((p): p is string => !!p && p !== '')
  return partes.length === 0 ? null : partes.join(' · ')
}

const MS_POR_DIA = 86_400_000

/** «hoy», «hace 1 día», «hace N días»: cuánto lleva en stock, por días corridos (el instante `ahora` lo da el servidor). */
export function haceCuantoEnStock(desde: string, ahora: string): string {
  const dias = Math.max(0, Math.floor((Date.parse(ahora) - Date.parse(desde)) / MS_POR_DIA))
  if (dias === 0) return 'hoy'
  return dias === 1 ? 'hace 1 día' : `hace ${String(dias)} días`
}
