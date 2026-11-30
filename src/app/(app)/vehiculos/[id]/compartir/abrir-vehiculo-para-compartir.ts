// Las barreras de las rutas de «Compartir» de un vehículo (`…/compartir`, `…/compartir/cotizacion`, `…/compartir/arte`, `…/compartir/arte/<plantilla>` y
// `…/compartir/fotos`), en el mismo orden que las de una cotización (`cotizaciones/[id]/compartir/abrir-para-compartir.ts`) y con las mismas respuestas: sin sesión, al
// ingreso, antes de leer nada; con el Modo Live y la ruta o el origen ocultos, un id que no es guid o un vehículo que no existe, está en la papelera o no se ve, el mismo
// 404, nunca 403. Con la sesión de quien pide: la RLS decide.
import 'server-only'
import { z } from 'zod'
import { requerirSesion } from '@/modules/equipo'
import { leerVehiculo, type Vehiculo } from '@/modules/vehiculos'
import { puede } from '@/shared/lib/permisos'
import { origenOcultoEnElLive } from '../../../_live/guarda'
import { SIN_GUARDAR, texto } from '../../../cotizaciones/[id]/compartir/abrir-para-compartir'

export { SIN_GUARDAR, texto }

export const NO_DISPONIBLE = 'No tienes acceso a este vehículo.'

type Sesion = Awaited<ReturnType<typeof requerirSesion>>

export type AbiertoParaCompartir =
  { ok: true; sesion: Sesion; vehiculo: Vehiculo } | { ok: false; respuesta: Response }

// `noSePudo`: el texto del 500 de cada ruta. `oculta`: la guarda del Modo Live de la ruta (`rutaOcultaEnElLive()` con su área de
// `_live/pantallas-del-live.ts`), que cada ruta nombra para que la vea `scripts/guardas/live-en-las-paginas.test.ts`; corre tras la sesión.
export async function abrirVehiculoParaCompartir(
  params: Promise<{ id: string }>,
  noSePudo: string,
  oculta: () => Promise<boolean>,
): Promise<AbiertoParaCompartir> {
  const sesion = await requerirSesion()
  const noDisponible = { ok: false, respuesta: texto(NO_DISPONIBLE, 404) } as const
  if (await oculta()) {
    return noDisponible
  }
  const { id } = await params
  if (!z.guid().safeParse(id).success) {
    return noDisponible
  }
  const leido = await leerVehiculo(id)
  if (!leido.ok) {
    return { ok: false, respuesta: texto(noSePudo, 500) }
  }
  const vehiculo = leido.data
  if (
    vehiculo === null ||
    !puede(sesion.permisos, 'vehiculos.ver', vehiculo.origenId) ||
    (await origenOcultoEnElLive(vehiculo.origenId))
  ) {
    return noDisponible
  }
  return { ok: true, sesion, vehiculo }
}
