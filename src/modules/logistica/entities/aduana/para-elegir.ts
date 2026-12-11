import { z } from 'zod'
import { TOPE_DE_VEHICULOS_DE_LA_DECLARACION } from './estado'

// La lista de «Agregar vehículos» de una declaración: lo que devuelve `declaracion_vehiculos_para_elegir()`, por qué una fila no se puede elegir y por qué el botón no agrega.
// Puro: la base vuelve a exigirlo todo al guardar (`declaracion_vehiculos_poner`).

export type VehiculoParaDeclarar = {
  id: string
  titulo: string
  vin: string | null
  lote: string | null
  fase: string | null
  // Su fase deja ponerlo en una declaración.
  permiteAduana: boolean
  portadaRuta: string | null
  // Con el id, el cursor de «Ver más».
  desde: string
  // La declaración en la que está hoy (a lo sumo una).
  declaracion: { id: string; numero: string } | null
}

export type PaginaParaDeclarar = { filas: VehiculoParaDeclarar[]; hayMas: boolean }

const esquema = z.object({
  vehiculos: z.array(
    z.object({
      id: z.guid(),
      titulo: z.string(),
      vin: z.string().nullable(),
      lote: z.string().nullable(),
      fase: z.string().nullable(),
      permite_aduana: z.boolean(),
      portada: z.string().nullable(),
      desde: z.string(),
      declaracion_id: z.guid().nullable(),
      declaracion: z.string().nullable(),
    }),
  ),
  hay_mas: z.boolean(),
})

/** Lo que devolvió `declaracion_vehiculos_para_elegir()`; nulo si no tiene la forma esperada. */
export function paginaParaDeclararDesde(datos: unknown): PaginaParaDeclarar | null {
  const leido = esquema.safeParse(datos)
  if (!leido.success) {
    return null
  }
  return {
    hayMas: leido.data.hay_mas,
    filas: leido.data.vehiculos.map((v) => ({
      id: v.id,
      titulo: v.titulo,
      vin: v.vin,
      lote: v.lote,
      fase: v.fase,
      permiteAduana: v.permite_aduana,
      portadaRuta: v.portada,
      desde: v.desde,
      declaracion:
        v.declaracion_id === null || v.declaracion === null
          ? null
          : { id: v.declaracion_id, numero: v.declaracion },
    })),
  }
}

/**
 * Por qué una fila no se puede elegir (nulo = se puede): ya está en esta declaración, está en otra (la base no deja un vehículo en dos) o su fase no permite aduana.
 */
export function motivoDeFila(
  fila: Pick<VehiculoParaDeclarar, 'id' | 'fase' | 'permiteAduana' | 'declaracion'>,
  declaracionId: string,
  yaEstan: ReadonlySet<string>,
): string | null {
  if (yaEstan.has(fila.id) || fila.declaracion?.id === declaracionId) {
    return 'Ya está'
  }
  if (fila.declaracion) {
    return `En la declaración N.º ${fila.declaracion.numero}`
  }
  if (fila.fase === null) {
    return 'No está en ninguna fase'
  }
  return fila.permiteAduana ? null : 'Su fase no permite aduana'
}

/** «VIN X · Lote Y», con lo que tenga; vacío si no tiene ninguno. */
export function vinYLote({ vin, lote }: { vin: string | null; lote: string | null }): string {
  return [vin ? `VIN ${vin}` : null, lote ? `Lote ${lote}` : null].filter(Boolean).join(' · ')
}

/** Por qué «Agregar» está apagado (nulo = agrega): no hay elegidos o la declaración pasaría de 200 vehículos. `enLaDeclaracion` cuenta los que quien mira ve. */
export function motivoParaNoAgregar(elegidos: number, enLaDeclaracion: number): string | null {
  if (elegidos === 0) {
    return 'Elige al menos un vehículo.'
  }
  const libres = Math.max(TOPE_DE_VEHICULOS_DE_LA_DECLARACION - enLaDeclaracion, 0)
  return elegidos > libres
    ? `Una declaración lleva hasta ${String(TOPE_DE_VEHICULOS_DE_LA_DECLARACION)} vehículos: caben ${String(libres)} más.`
    : null
}

export const COMPOSICION_FIJA = 'Con canal asignado, los vehículos ya no cambian.'

/** Por qué en este panel no se agregan ni se quitan vehículos (nulo = se puede). La base vuelve a exigir el permiso y el canal. */
export function motivoParaNoCambiarVehiculos(args: {
  conCanal: boolean
  puedeGestionar: boolean
  // La declaración se abrió fuera de una pestaña de Aduana: no hay origen donde buscar.
  sinOrigen: boolean
}): string | null {
  if (args.conCanal) {
    return COMPOSICION_FIJA
  }
  if (args.sinOrigen) {
    return 'Desde aquí sólo se consulta: ábrela en la pestaña Aduana de su origen para cambiarla.'
  }
  return args.puedeGestionar ? null : 'No tienes permiso para agregar ni quitar vehículos.'
}

export function textoDeAgregados(n: number): string {
  return n === 1 ? 'Se agregó 1' : `Se agregaron ${String(n)}`
}

const cuantos = (n: number) => (n === 1 ? '1 vehículo' : `${String(n)} vehículos`)

export function textoDeAgregar(elegidos: number): string {
  return elegidos === 0 ? 'Agregar vehículos' : `Agregar ${cuantos(elegidos)}`
}

export function textoDeElegidos(elegidos: number): string {
  return elegidos === 1 ? '1 elegido' : `${String(elegidos)} elegidos`
}
