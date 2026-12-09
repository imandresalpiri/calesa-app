'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { actionClient } from '@/shared/lib/safe-action'
import { repositorioPerfil } from '../../../composicion'
import {
  CLAVE_DE_LOS_BLOQUES_DE_INICIO,
  esquemaBloquesDeInicio,
} from '../../../entities/preferencias'

const esquema = z.object({ valor: esquemaBloquesDeInicio.nullable() })

// Como `guardarPreferencia` (sólo la fila de quien actúa; `null` la borra), pero revalida `/`: un bloque que se vuelve a prender se lee recién
// en el servidor. Por la respuesta de la action y no por `router.refresh()`, que cerrar el modal (cambia la URL) descartaría.
export const guardarBloquesDeInicio = actionClient
  .inputSchema(esquema)
  .action(async ({ parsedInput: { valor }, ctx }) => {
    const resultado = await repositorioPerfil.guardarPreferencia(ctx.usuarioId, {
      clave: CLAVE_DE_LOS_BLOQUES_DE_INICIO,
      valor,
    })
    if (resultado.ok) {
      revalidatePath('/')
    }
    return resultado
  })
