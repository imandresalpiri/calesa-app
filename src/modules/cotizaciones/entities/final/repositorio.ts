// Lo que el área `final` necesita de afuera, dicho como interfaz (4.25-2). La implementación (Supabase) vive en `infra/final/` y se la entrega
// `areas/final/composicion.ts`.
import type { Resultado } from '@/shared/lib/errores'
import type { EfectosDeLaFinal } from './efectos'
import type { CompletarAlMarcar } from './marcar'
import type { FinalQuitada } from './quitar'

// Marcar final una cotización: la base mira todo (la clave del origen, el vehículo, el lead y su cartera, las preventas que no puede mandar a la papelera) y
// devuelve el motivo escrito para la persona. Sin versión esperada (P1 a del 4.25-2). `completar`: el lead o el vehículo que le faltan; un rechazo por un dato
// que falta trae su `causa` (`CausaDeMarcar`).
export type RepositorioDeFinal = {
  // Los efectos de la final: lo que hará marcarla (con lo que se completaría) o quitársela. Sólo lee.
  efectos: (
    cotizacionId: string,
    completar?: CompletarAlMarcar,
  ) => Promise<Resultado<EfectosDeLaFinal>>
  marcar: (cotizacionId: string, completar?: CompletarAlMarcar) => Promise<Resultado<null>>
  // Quitar la final: con la versión que se ve y un motivo; la base deshace lo que hizo marcarla y dice qué hizo. Un rechazo de la pantalla trae su `causa`
  // (`CausaDeQuitar`).
  quitar: (
    cotizacionId: string,
    actualizadoEnEsperado: string,
    motivo: string,
  ) => Promise<Resultado<FinalQuitada>>
}
