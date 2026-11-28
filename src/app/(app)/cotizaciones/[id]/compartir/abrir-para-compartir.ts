// Las barreras de las rutas de «Compartir la cotización» (`…/compartir`, `…/compartir/arte` y `…/compartir/arte/<plantilla>`), en el mismo
// orden y con las mismas respuestas: sin sesión, al ingreso (o a cerrar la sesión con la cuenta dada de baja), antes de leer nada; con el Modo
// Live y la ruta o el origen ocultos, un id que no es guid o una cotización que no existe, está en la papelera o no se ve, el mismo 404 que
// el PDF, nunca 403. Con la sesión de quien pide: la RLS decide.
import 'server-only'
import { z } from 'zod'
import { leerHojaDeUnaGuardada } from '@/modules/cotizaciones'
import { requerirSesion } from '@/modules/equipo'
import { origenOcultoEnElLive } from '../../../_live/guarda'

export const NO_DISPONIBLE =
  'Esta cotización ya no está disponible: no existe o ya no tienes acceso.'
export const SIN_GUARDAR = {
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
}

export const texto = (cuerpo: string, status: number) =>
  new Response(cuerpo, {
    status,
    headers: { 'Content-Type': 'text/plain; charset=utf-8', ...SIN_GUARDAR },
  })

type Sesion = Awaited<ReturnType<typeof requerirSesion>>
type Leida = Extract<Awaited<ReturnType<typeof leerHojaDeUnaGuardada>>, { ok: true }>['data']

export type AbiertaParaCompartir =
  { ok: true; sesion: Sesion; id: string; lectura: Leida } | { ok: false; respuesta: Response }

// `noSePudo`: el texto del 500 de cada ruta. `oculta`: la guarda del Modo Live de la ruta (`rutaOcultaEnElLive()` con su área de
// `_live/pantallas-del-live.ts`), que cada ruta nombra para que la vea `scripts/guardas/live-en-las-paginas.test.ts`; corre tras la sesión.
export async function abrirParaCompartir(
  params: Promise<{ id: string }>,
  noSePudo: string,
  oculta: () => Promise<boolean>,
): Promise<AbiertaParaCompartir> {
  const sesion = await requerirSesion()
  const noDisponible = { ok: false, respuesta: texto(NO_DISPONIBLE, 404) } as const
  if (await oculta()) {
    return noDisponible
  }
  const { id } = await params
  if (!z.guid().safeParse(id).success) {
    return noDisponible
  }
  const lectura = await leerHojaDeUnaGuardada(id)
  if (!lectura.ok) {
    return lectura.error.codigo === 'sin_permiso'
      ? noDisponible
      : { ok: false, respuesta: texto(noSePudo, 500) }
  }
  if (await origenOcultoEnElLive(lectura.data.hoja.cotizacion.origenId)) {
    return noDisponible
  }
  return { ok: true, sesion, id, lectura: lectura.data }
}
