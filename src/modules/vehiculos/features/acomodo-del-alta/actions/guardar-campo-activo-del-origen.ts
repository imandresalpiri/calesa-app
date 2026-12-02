'use server'

import { revalidatePath } from 'next/cache'
import { fallo } from '@/shared/lib/errores'
import type { ResultadoDeAccion } from '@/shared/lib/enviar-accion'
import { puede } from '@/shared/lib/permisos'
import { RUTAS } from '@/shared/lib/rutas'
import { actionClient } from '@/shared/lib/safe-action'
import { repositorioDelAltaPorOrigen } from '../../../composicion'
import { MOTIVO_SIN_GESTIONAR_EL_ALTA } from '../../../entities/alta-por-origen'
import { esquemaGuardarCampoActivoDelOrigen } from '../schemas/alta-del-origen'
import { comoResultado } from './resultado'

// Guarda el campo que abre activo en el alta de vehículo de un origen (nulo: el de fábrica), con su propia versión: no choca con quien acomoda el
// formulario. Quien eligió uno propio en su perfil sigue con el suyo.
export const guardarCampoActivoDelOrigen = actionClient
  .inputSchema(esquemaGuardarCampoActivoDelOrigen)
  .action(async ({ parsedInput, ctx }): Promise<ResultadoDeAccion<{ actualizadoEn: string }>> => {
    if (!puede(ctx.permisos, 'origenes.gestionar', parsedInput.origenId)) {
      return fallo('sin_permiso', MOTIVO_SIN_GESTIONAR_EL_ALTA)
    }
    const hecho = comoResultado(await repositorioDelAltaPorOrigen.guardarCampoActivo(parsedInput))
    if (hecho.ok) {
      revalidatePath(RUTAS.origenes, 'layout')
    }
    return hecho
  })
