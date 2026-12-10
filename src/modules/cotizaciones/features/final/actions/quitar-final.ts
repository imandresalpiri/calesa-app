'use server'

import { revalidatePath } from 'next/cache'
import type { ResultadoDeAccion } from '@/shared/lib/enviar-accion'
import { fallo } from '@/shared/lib/errores'
import { actionClient } from '@/shared/lib/safe-action'
import { repositorioDeFinal } from '../../../areas/final/composicion'
import { puedeMarcarFinales } from '../../../entities/final/acceso'
import type { FinalQuitada } from '../../../entities/final/quitar'
import { RUTA_DEL_LISTADO } from '../../../entities/ruta-de-la-hoja'
import { esquemaQuitarFinal } from '../schemas/final'

// Quita la final (glosario: «Quitar la final») con la versión que se ve y un motivo. Sin gestionar finales en algún origen no se llama a la base; el origen, la
// cartera, la versión y lo que se deshace los mira la base, que devuelve qué hizo (o el motivo para la persona, y la causa si es de la pantalla).
export const quitarFinal = actionClient
  .inputSchema(esquemaQuitarFinal)
  .action(async ({ parsedInput, ctx }): Promise<ResultadoDeAccion<FinalQuitada>> => {
    if (!puedeMarcarFinales(ctx.permisos)) {
      return fallo('sin_permiso', 'No tienes permiso para quitar la final.')
    }
    const { id, actualizadoEnEsperado, motivo } = parsedInput
    const resultado = await repositorioDeFinal.quitar(id, actualizadoEnEsperado, motivo)
    if (resultado.ok) {
      // La guardada vuelve a preventa, el listado y la papelera cambian, y el lead puede volver a su tipo: todo bajo `/cotizaciones`.
      revalidatePath(RUTA_DEL_LISTADO, 'layout')
    }
    return resultado
  })
