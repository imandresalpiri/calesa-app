'use server'

import { revalidatePath } from 'next/cache'
import { fallo } from '@/shared/lib/errores'
import type { ResultadoDeAccion } from '@/shared/lib/enviar-accion'
import { puede } from '@/shared/lib/permisos'
import { RUTAS } from '@/shared/lib/rutas'
import { actionClient } from '@/shared/lib/safe-action'
import { repositorioDelAltaPorOrigen } from '../../../composicion'
import { MOTIVO_SIN_GESTIONAR_EL_ALTA } from '../../../entities/alta-por-origen'
import { esquemaGuardarEnlacesPorAlta } from '../schemas/alta-del-origen'
import { comoResultado } from './resultado'

// Guarda los enlaces por alta de un origen (1 a 20), con su propia versión: no choca con quien acomoda el formulario ni con el campo activo.
export const guardarEnlacesPorAlta = actionClient
  .inputSchema(esquemaGuardarEnlacesPorAlta)
  .action(async ({ parsedInput, ctx }): Promise<ResultadoDeAccion<{ actualizadoEn: string }>> => {
    if (!puede(ctx.permisos, 'origenes.gestionar', parsedInput.origenId)) {
      return fallo('sin_permiso', MOTIVO_SIN_GESTIONAR_EL_ALTA)
    }
    const hecho = comoResultado(
      await repositorioDelAltaPorOrigen.guardarEnlacesPorAlta(parsedInput),
    )
    if (hecho.ok) {
      revalidatePath(RUTAS.origenes, 'layout')
    }
    return hecho
  })
