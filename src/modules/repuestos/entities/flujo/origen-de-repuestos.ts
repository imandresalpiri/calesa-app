import type { Route } from 'next'
import { puede, type Permisos } from '@/shared/lib/permisos'
import { RUTAS, rutaDelFlujoDeRepuestos } from '@/shared/lib/rutas'
import type { FlujoDeRepuestos } from '../nucleo/flujo'
import {
  CLAVE_DE_ORIGEN_DE_LA_CADENA,
  claveDelFlujo,
  type FlujoVisible,
} from './flujo-del-proyecto'

// El origen que se está mirando en `/repuestos` (`docs/UX.md` › «Repuestos»): qué pestañas se ofrecen, cuál queda elegida y a dónde lleva cada una. Puro.

export type VistaDeRepuestos = 'proyectos' | 'cadena' | 'stock'

export const AVISO_DE_ORIGEN_SIN_REPUESTOS = 'Este origen no usa repuestos'

/**
 * Las pestañas de una vista, en el orden de la base («Sin vehículo» al final): los orígenes que usan repuestos o conservan proyectos abiertos; en «Stock», además, un apagado
 * que sólo guarda stock.
 */
export function origenesOfrecidos(
  visibles: readonly FlujoVisible[],
  vista: VistaDeRepuestos,
): FlujoVisible[] {
  return visibles.filter((flujo) => vista === 'stock' || flujo.usaRepuestos || flujo.tieneAbiertos)
}

export type OrigenElegido<F> = {
  // Nulo sólo si no hay ninguna pestaña.
  flujo: F | null
  // Si hay que guardarlo como «Último origen»: la persona lo pidió por la URL y no era ya el último.
  recordar: boolean
}

/**
 * El flujo que se mira: con `?proyecto=` (la Cadena), el de ese proyecto, aunque su pestaña ya no se ofrezca; si no, el de `?origen=`; si falta o no se ofrece, el último que la
 * persona usó en Repuestos y, si tampoco, el primero.
 */
export function elegirElOrigen<F extends FlujoDeRepuestos>(args: {
  ofrecidos: readonly F[]
  delProyecto: F | FlujoDeRepuestos | null
  pedido: string | null | undefined
  ultimo: string | null
}): OrigenElegido<F | FlujoDeRepuestos> {
  const { ofrecidos, delProyecto, pedido, ultimo } = args
  if (delProyecto) return { flujo: delProyecto, recordar: false }
  const con = (clave: string | null | undefined) =>
    ofrecidos.find((flujo) => claveDelFlujo(flujo) === clave)
  const pedida = con(pedido)
  if (pedida) return { flujo: pedida, recordar: claveDelFlujo(pedida) !== ultimo }
  return { flujo: con(ultimo) ?? ofrecidos[0] ?? null, recordar: false }
}

/** La URL de una pestaña: la misma vista, sin filtros, cursor ni paneles (serían de otro origen). */
export function rutaDelOrigen(clave: string, vista: VistaDeRepuestos): Route {
  const parametros = new URLSearchParams(vista === 'proyectos' ? {} : { vista })
  parametros.set(CLAVE_DE_ORIGEN_DE_LA_CADENA, clave)
  return `${RUTAS.repuestos}?${parametros.toString()}` as Route
}

export type EnlaceDelFlujo = { href: Route; etiqueta: string }

/**
 * «Configurar el flujo de <origen>», a sus Fases de repuestos: con `origenes.gestionar` ahí y lo que abre esa pestaña. El de «Sin vehículo» no lo lleva: es el ⚙ de Repuestos.
 */
export function enlaceDelFlujoDelOrigen(
  permisos: Permisos,
  flujo: Pick<FlujoDeRepuestos, 'origenId' | 'nombre'>,
): EnlaceDelFlujo | null {
  const { origenId, nombre } = flujo
  if (origenId === null || !puede(permisos, 'origenes.gestionar', origenId)) return null
  const abreFases =
    puede(permisos, 'flujos.configurar', origenId) ||
    puede(permisos, 'logistica.catalogos.gestionar', origenId)
  return abreFases
    ? { href: rutaDelFlujoDeRepuestos(origenId), etiqueta: `Configurar el flujo de ${nombre}` }
    : null
}
