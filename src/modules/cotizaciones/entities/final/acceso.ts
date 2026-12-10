// Quién ve «Marcar final» (4.25-2). Lo que le falte (el lead o el vehículo) se elige en el diálogo. Lo decide la base (`cotizacion_marcar_final`); esto sólo elige qué se dibuja. Nada de
// React ni de Supabase.
import { puede, type Permisos } from '@/shared/lib/permisos'

import type { CotizacionDeLaHoja } from '../hoja-de-una-guardada'

// Lo ve, en una preventa, quien gestiona finales en el origen de la cotización. La cartera del lead y las preventas que no puede mandar a la papelera no se
// adivinan: las dice la base al confirmar.
export function puedeMarcarLaFinal(
  cotizacion: Pick<CotizacionDeLaHoja, 'clase' | 'origenId'>,
  permisos: Permisos,
): boolean {
  return (
    cotizacion.clase === 'preventa' &&
    puede(permisos, 'cotizaciones.final.gestionar', cotizacion.origenId)
  )
}

// «Quitar final…»: en una final, quien gestiona finales en su origen. La cartera del lead la mira la base.
export function puedeQuitarLaFinal(
  cotizacion: Pick<CotizacionDeLaHoja, 'clase' | 'origenId'>,
  permisos: Permisos,
): boolean {
  return (
    cotizacion.clase === 'final' &&
    puede(permisos, 'cotizaciones.final.gestionar', cotizacion.origenId)
  )
}

// La action no llama a la base sin la clave en algún origen; el origen lo mira la base.
export function puedeMarcarFinales(permisos: Permisos): boolean {
  return puede(permisos, 'cotizaciones.final.gestionar')
}
