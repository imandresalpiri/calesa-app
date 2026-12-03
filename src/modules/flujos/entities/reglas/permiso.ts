import { puede, type Permisos } from '@/shared/lib/permisos'
import { puedeConfigurarElFlujo, type AmbitoDeFlujo } from '../flujo'

export const MOTIVO_SIN_PERMISO_DE_REGLAS = 'No puedes configurar las reglas de este flujo.'

// Quién cambia las reglas y la oferta de un flujo: quien lo configura (`puedeConfigurarElFlujo`). Es comodidad de la pantalla y primera llave de la action:
// el permiso por origen lo decide la base. `ambito` nulo = «cualquier flujo».
export function motivoSinPermisoDeReglas(
  permisos: Permisos,
  ambito: AmbitoDeFlujo | null,
  origenId: string | null,
): string | null {
  if (ambito !== null) {
    return puedeConfigurarElFlujo(permisos, { ambito, origenId })
      ? null
      : MOTIVO_SIN_PERMISO_DE_REGLAS
  }
  return puede(permisos, 'flujos.configurar') || puede(permisos, 'repuestos.configurar')
    ? null
    : MOTIVO_SIN_PERMISO_DE_REGLAS
}
