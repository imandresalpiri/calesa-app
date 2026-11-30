'use server'

import { revalidatePath } from 'next/cache'
import { fallo } from '@/shared/lib/errores'
import { puede } from '@/shared/lib/permisos'
import { RUTAS } from '@/shared/lib/rutas'
import { actionClient } from '@/shared/lib/safe-action'
import { repositorioVistaDeCompartir } from '../../../composicion'
import { MOTIVO_SIN_PERMISO_AJUSTES } from '../../../entities/motivos'
import { esquemaGuardarVistaDeCompartir } from '../schemas/vista-de-compartir'

// La vista por defecto de compartir de la empresa (docs/GLOSARIO.md › «Vista por defecto de compartir»). La base vuelve a exigir el permiso, el
// valor y la versión de la fila; vale desde la próxima vez que alguien abra «Compartir la cotización».
export const guardarVistaDeCompartir = actionClient
  .inputSchema(esquemaGuardarVistaDeCompartir)
  .action(async ({ parsedInput, ctx }) => {
    if (!puede(ctx.permisos, 'empresa.ajustes.gestionar')) {
      return fallo('sin_permiso', MOTIVO_SIN_PERMISO_AJUSTES)
    }
    const guardado = await repositorioVistaDeCompartir.guardar({
      vista: parsedInput.vista,
      actualizadoEnEsperado: parsedInput.actualizadoEnEsperado,
    })
    if (guardado.ok) {
      // La versión de la fila la llevan todas las tarjetas de Datos de la empresa.
      revalidatePath(RUTAS.empresa)
    }
    return guardado
  })
