// Cómo va la cotización al cliente de un ítem (`docs/GLOSARIO.md` › «Estado del ítem»): de las cotizaciones de su proyecto que lo llevan en una línea, la aceptada o, si no hay, el borrador más
// nuevo (una anulada no cuenta). Puro: qué dice su renglón y cuál es su única acción. Leer cotizaciones pide `repuestos.cotizar` o `repuestos.costos.ver`; abrirlas y crearlas, `repuestos.cotizar`.
import { z } from 'zod'

export type CotizacionDelItem = { id: string; numero: number; estado: 'borrador' | 'aceptada' }

export type LecturaDeLaCotizacionDelItem =
  // Quien mira no puede leer cotizaciones: no se sabe si la tiene.
  | { tipo: 'sin_acceso' }
  | { tipo: 'error' }
  | { tipo: 'leida'; cotizacion: CotizacionDelItem | null }

export type RenglonDeCotizacion = {
  estado: string
  accion: { tipo: 'nueva' | 'reintentar' } | { tipo: 'ver'; id: string; texto: string } | null
  // A quién pedírselo cuando quien mira no puede.
  pedir: string | null
}

export const POR_COTIZAR = 'Por cotizar'
export const PIDE_LA_COTIZACION = 'Pídela a quien cotiza repuestos.'
export const PIDE_VER_LA_COTIZACION = 'Para abrirla, pide ayuda a quien cotiza repuestos.'

const esquema = z.array(
  z.object({ id: z.guid(), numero: z.number().int(), estado: z.enum(['borrador', 'aceptada']) }),
)

/** La primera de las filas leídas (ya vienen en orden); `undefined` si no tienen la forma esperada. */
export function cotizacionDelItemDesde(filas: unknown): CotizacionDelItem | null | undefined {
  const leidas = esquema.safeParse(filas)
  return leidas.success ? (leidas.data[0] ?? null) : undefined
}

export function renglonDeLaCotizacion(
  lectura: LecturaDeLaCotizacionDelItem,
  // `soloLectura`: el proyecto está cerrado o el ítem llegó a una fase final: no se le ofrece una cotización nueva.
  { puedeCotizar, soloLectura }: { puedeCotizar: boolean; soloLectura: boolean },
): RenglonDeCotizacion {
  if (lectura.tipo === 'sin_acceso') {
    return { estado: 'No tienes acceso a verla', accion: null, pedir: PIDE_LA_COTIZACION }
  }
  if (lectura.tipo === 'error') {
    return { estado: 'No se pudo leer', accion: { tipo: 'reintentar' }, pedir: null }
  }
  const { cotizacion } = lectura
  if (cotizacion === null) {
    const accion = puedeCotizar && !soloLectura ? { tipo: 'nueva' as const } : null
    const pedir = !puedeCotizar && !soloLectura ? PIDE_LA_COTIZACION : null
    return { estado: POR_COTIZAR, accion, pedir }
  }
  const numero = `#${String(cotizacion.numero)}`
  const aceptada = cotizacion.estado === 'aceptada'
  if (!puedeCotizar) {
    return {
      estado: aceptada ? `Aceptada en ${numero}` : `Cotizado en ${numero}`,
      accion: null,
      pedir: PIDE_VER_LA_COTIZACION,
    }
  }
  return {
    estado: aceptada ? 'Aceptada' : `Cotizado en ${numero}`,
    accion: { tipo: 'ver', id: cotizacion.id, texto: `Ver cotización ${numero}` },
    pedir: null,
  }
}
