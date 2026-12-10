'use server'

import { revalidatePath } from 'next/cache'
import type { ResultadoDeAccion } from '@/shared/lib/enviar-accion'
import { fallo } from '@/shared/lib/errores'
import { puede } from '@/shared/lib/permisos'
import { actionClient } from '@/shared/lib/safe-action'
import { restauradorDeRevisiones } from '../../../areas/nucleo/composicion'
import type { RevisionRestaurada } from '../../../entities/restaurar-revision'
import { RUTA_DEL_LISTADO } from '../../../entities/ruta-de-la-hoja'
import { esquemaRestaurarRevision } from '../schemas/restaurar-revision'

// Restaura una revisión (glosario: «Restaurar una revisión»). Sin editar cotizaciones en algún origen no se llama a la base; el origen, la cartera, la versión y
// que sea una preventa los mira la base. Revalida todo `/cotizaciones`: cambian la hoja y el total de su fila.
export const restaurarRevision = actionClient
  .inputSchema(esquemaRestaurarRevision)
  .action(async ({ parsedInput, ctx }): Promise<ResultadoDeAccion<RevisionRestaurada>> => {
    if (!puede(ctx.permisos, 'cotizaciones.editar')) {
      return fallo('sin_permiso', 'No tienes permiso para editar cotizaciones.')
    }
    const resultado = await restauradorDeRevisiones(parsedInput)
    if (resultado.ok) {
      revalidatePath(RUTA_DEL_LISTADO, 'layout')
    }
    return resultado
  })
