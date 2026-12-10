// Las cotizaciones de la ficha del lead y de la del vehículo como tarjetas en una fila que se desliza (`docs/GLOSARIO.md` › «Fila de tarjetas»): lo que se dibuja de cada una, el
// orden y el tope. Nada de React ni de Supabase.
import { TARJETAS_EN_LA_FICHA } from '@/shared/lib/paginacion'
import type { Database } from '@/shared/types/database.types'
import { ETIQUETA_DE_APROBADA, ETIQUETA_DE_CLASE } from './historial-del-vehiculo'

// Lo que dibuja una tarjeta de una ficha: lo mismo que la tarjeta de la lista, sin lo que la ficha no muestra. Lo llenan el listado (el lead) y `aprobada` (el vehículo).
export type DatosDeLaTarjeta = {
  id: string
  numero: number
  titulo: string | null
  vehiculo: string | null
  clase: Database['public']['Enums']['clase_cotizacion']
  estado: Database['public']['Enums']['estado_cotizacion']
  aprobada: boolean
  totalBase: number
  modo: string | null
  autor: string
  creadoEn: string
  venceEl: string
  vencida: boolean
  cliente: string | null
  leadId: string | null
  // La insignia «Privada»: sólo llega la ajena a quien tiene `cotizaciones.privadas.ver` del origen (lo decide la base).
  privada: boolean
}

// Las que se dibujan: las primeras `TARJETAS_EN_LA_FICHA`, cada cotización una vez, y si había más (otra página o una de más que el tope: la aprobada fijada suma una a las diez).
export function tarjetasALaVista<F extends { id: string }>(
  filas: readonly F[],
  hayOtraPagina: boolean,
): { filas: F[]; hayMas: boolean } {
  const vistas = new Set<string>()
  const unicas = filas.filter((fila) => {
    if (vistas.has(fila.id)) {
      return false
    }
    vistas.add(fila.id)
    return true
  })
  return {
    filas: unicas.slice(0, TARJETAS_EN_LA_FICHA),
    hayMas: hayOtraPagina || unicas.length > TARJETAS_EN_LA_FICHA,
  }
}

type Destacable = Pick<DatosDeLaTarjeta, 'clase' | 'estado' | 'aprobada'>

// La final que sigue valiendo: una inválida no se destaca ni lleva marca.
export function esFinalVigente(fila: Pick<DatosDeLaTarjeta, 'clase' | 'estado'>): boolean {
  return fila.clase === 'final' && fila.estado !== 'invalida'
}

// La marca de una tarjeta de una ficha: «Final», «Aprobada» o, si es las dos, «Final · Aprobada». `final` pide el candado y el borde.
export type MarcaDeLaTarjeta = { final: boolean; texto: string }

export function marcaDeLaTarjeta(fila: Destacable): MarcaDeLaTarjeta | null {
  const final = esFinalVigente(fila)
  const partes = [
    final ? ETIQUETA_DE_CLASE.final : null,
    fila.aprobada ? ETIQUETA_DE_APROBADA : null,
  ].filter((parte) => parte !== null)
  return partes.length === 0 ? null : { final, texto: partes.join(' · ') }
}

// La cotización destacada (la de la ranura fija) y el resto de la fila: la primera final vigente y, si no hay, la primera aprobada, en el orden en que llegan.
export function separarLaDestacada<F extends Destacable>(
  filas: readonly F[],
): { destacada: F | null; resto: F[] } {
  const destacada = filas.find(esFinalVigente) ?? filas.find((fila) => fila.aprobada) ?? null
  return { destacada, resto: filas.filter((fila) => fila !== destacada) }
}

// Lo que el servidor sabe de la ranura antes de que lleguen las tarjetas, para reservar justo eso: sola (no hay otra que ver), con la fila al lado, o además con la
// línea de «+N finales».
export type RanuraReservada = 'ninguna' | 'sola' | 'con-fila' | 'con-fila-y-finales'

// `clases`: las de las aprobadas que se ven (la final también es la aprobada de su vehículo). `hayOtras`: se ve alguna cotización más que la de la ranura.
export function ranuraAReservar(
  clases: readonly DatosDeLaTarjeta['clase'][],
  hayOtras: boolean,
): RanuraReservada {
  if (clases.length === 0) {
    return 'ninguna'
  }
  if (clases.filter((clase) => clase === 'final').length > 1) {
    return 'con-fila-y-finales'
  }
  return hayOtras ? 'con-fila' : 'sola'
}
