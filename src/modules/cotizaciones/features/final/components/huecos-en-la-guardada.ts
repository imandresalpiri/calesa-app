import type { HuecosDeLaGuardada } from '../../hoja/components/huecos'
import { FranjaDeLaFinal } from './franja-de-la-final'
import { MarcarFinalALaVista, MarcarLaGuardadaFinal } from './marcar-la-guardada-final'

// Lo que el área `final` llena en la guardada (`/cotizaciones/[id]`): «Marcar final» a la vista (`Principal`), las confirmaciones de marcar y de quitar en la
// URL (`Acciones`) y la franja de una final (`BajoLaCabecera`). Bajo la hoja (`Debajo`) nada.
export const HUECOS_DE_FINAL_EN_LA_GUARDADA: HuecosDeLaGuardada = {
  Principal: MarcarFinalALaVista,
  Acciones: MarcarLaGuardadaFinal,
  BajoLaCabecera: FranjaDeLaFinal,
}
