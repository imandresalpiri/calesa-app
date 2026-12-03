import type { ResultadoDeAccion } from '@/shared/lib/enviar-accion'
import { fallo } from '@/shared/lib/errores'
import type { Permisos } from '@/shared/lib/permisos'
import { puedeConfigurarAlgunFlujo, type AmbitoDeFlujo } from '../../../entities/flujo'
import type { ResultadoDeTransicion } from '../../../entities/transiciones/repositorios'

export const MOTIVO_SIN_PERMISO_DE_TRANSICIONES = 'No puedes configurar las salidas de este flujo.'

// Quién cambia las salidas de un flujo: quien lo configura (`flujos.configurar`, o `repuestos.configurar` para el de los proyectos sin vehículo; acá sólo
// llega el ámbito, así que cuál de los dos y en qué origen lo decide la base). Es la primera llave: la base vuelve a exigirlo.
export function motivoSinPermisoDeTransiciones(
  permisos: Permisos,
  ambito: AmbitoDeFlujo,
): string | null {
  return puedeConfigurarAlgunFlujo(permisos, ambito) ? null : MOTIVO_SIN_PERMISO_DE_TRANSICIONES
}

export function sinPermisoDeTransiciones(motivo: string) {
  return fallo('sin_permiso', motivo)
}

// Lo que vuelve del repositorio, dicho como resultado de una action: el motivo junto a su campo.
export function comoResultado<T>(resultado: ResultadoDeTransicion<T>): ResultadoDeAccion<T> {
  if (resultado.ok) {
    return resultado
  }
  const { campo, error } = resultado
  return { ok: false, error, ...(campo ? { porCampo: { [campo]: error.mensaje } } : {}) }
}
