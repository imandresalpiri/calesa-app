// Los avisos del vehículo de la hoja de cotizar (docs/GLOSARIO.md › «Avisos del vehículo»): qué dice el botón de la tarjeta que los junta y qué
// acciones ofrece cada uno en su modal. Sin React ni I/O; qué avisos hay lo decide `src/app` con lo que lee.
import { resolverDelAviso, type DatosDelAviso } from './subasta-cerrada'

export type AvisoDelVehiculo =
  // El vehículo que pide la URL de una guardada no se puede usar (no se ve, está en la papelera o es de otro origen).
  { tipo: 'no_se_puede_usar' } | { tipo: 'subasta_cerrada'; datos: DatosDelAviso }

export type TipoDeAviso = AvisoDelVehiculo['tipo']

export type TonoDeLosAvisos = 'peligro' | 'aviso' | 'neutro'

// El de más peso va primero: es el que nombra el botón y el primer renglón del modal.
const PESO: Record<TipoDeAviso, number> = { no_se_puede_usar: 0, subasta_cerrada: 1 }

const NOMBRE: Record<TipoDeAviso, string> = {
  no_se_puede_usar: 'No se puede usar',
  subasta_cerrada: 'Subasta cerrada',
}

const TONO: Record<TipoDeAviso, Exclude<TonoDeLosAvisos, 'neutro'>> = {
  no_se_puede_usar: 'peligro',
  subasta_cerrada: 'aviso',
}

export function ordenarLosAvisos(avisos: readonly AvisoDelVehiculo[]): AvisoDelVehiculo[] {
  return [...avisos].sort((a, b) => PESO[a.tipo] - PESO[b.tipo])
}

// Lo que dice el botón: el aviso de más peso («Subasta cerrada»; con varios, «No se puede usar (2)») en su tono. Tras «Cotizar igual», «Avisos: n»
// en tono neutro: siguen a mano, sin llamar la atención. Sin avisos no hay botón (null).
export function botonDeLosAvisos(
  avisos: readonly AvisoDelVehiculo[],
  cotizarIgual: boolean,
): { texto: string; tono: TonoDeLosAvisos } | null {
  const [primero] = ordenarLosAvisos(avisos)
  if (primero === undefined) return null
  if (cotizarIgual) return { texto: `Avisos: ${String(avisos.length)}`, tono: 'neutro' }
  const nombre = NOMBRE[primero.tipo]
  return {
    texto: avisos.length === 1 ? nombre : `${nombre} (${String(avisos.length)})`,
    tono: TONO[primero.tipo],
  }
}

export type AccionDeUnAviso = 'refrescar' | 'la_ganamos' | 'no_la_ganamos' | 'elegir_otro'

export const ETIQUETA_DE_LA_ACCION: Record<AccionDeUnAviso, string> = {
  refrescar: 'Refrescar la subasta',
  la_ganamos: 'La ganamos',
  no_la_ganamos: 'No la ganamos',
  elegir_otro: 'Elegir otro vehículo',
}

// Las que se hacen de un toque: todas menos refrescar, que pide confirmar en línea (gasta cuota) y por eso nunca va al «⋯».
export type AccionDirecta = Exclude<AccionDeUnAviso, 'refrescar'>

// Una acción a la vista (la que destraba primero) y las demás en el «⋯» del renglón.
export type AccionesDeUnAviso = { principal: AccionDeUnAviso; secundarias: AccionDirecta[] }

// Las de una subasta cerrada, en orden: refrescar (apibara encendida y quien mira edita el vehículo), resolverla (sólo «Sin resolver» y con
// permiso: «La ganamos», «No la ganamos») y elegir otro vehículo, que siempre está.
export function accionesDelAvisoDeSubasta(
  datos: Pick<DatosDelAviso, 'situacion' | 'puedeRefrescar' | 'puedeResolver'>,
): AccionesDeUnAviso {
  const resolver = resolverDelAviso({ situacion: datos.situacion, puede: datos.puedeResolver })
  const directas: AccionDirecta[] = [
    ...(resolver.laGanamos ? (['la_ganamos'] as const) : []),
    ...(resolver.noLaGanamos ? (['no_la_ganamos'] as const) : []),
    'elegir_otro',
  ]
  if (datos.puedeRefrescar) return { principal: 'refrescar', secundarias: directas }
  const [principal = 'elegir_otro', ...secundarias] = directas
  return { principal, secundarias }
}

export function accionesDelAviso(aviso: AvisoDelVehiculo): AccionesDeUnAviso {
  return aviso.tipo === 'no_se_puede_usar'
    ? { principal: 'elegir_otro', secundarias: [] }
    : accionesDelAvisoDeSubasta(aviso.datos)
}

// Sin red las acciones de los avisos quedan apagadas con este motivo; «Cotizar igual» no pide nada y sigue.
export const MOTIVO_SIN_RED_DEL_AVISO = 'Sin conexión: vuelve a intentarlo cuando vuelva la red.'

// Lo que dice el modal abierto sin avisos (se refrescaron o ya no queda ninguno); abierto así desde la URL, es el aviso que lo cierra.
export const SIN_AVISOS = 'El vehículo ya no tiene avisos.'
