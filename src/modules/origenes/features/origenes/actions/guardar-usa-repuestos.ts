'use server'

import { revalidatePath } from 'next/cache'
import { fallo } from '@/shared/lib/errores'
import { puede } from '@/shared/lib/permisos'
import { RUTAS } from '@/shared/lib/rutas'
import { actionClient } from '@/shared/lib/safe-action'
import { repositorioOrigenes } from '../../../composicion'
import { MOTIVO_SIN_CAMBIAR_USA_REPUESTOS } from '../../../entities/usa-repuestos'
import { esquemaGuardarUsaRepuestos } from '../schemas/origenes'

// Encender o apagar «Usa repuestos» en un origen. Con más proyectos abiertos que los que la persona vio, la base lo rechaza (`conflicto`) y no escribe.
export const guardarUsaRepuestos = actionClient
  .inputSchema(esquemaGuardarUsaRepuestos)
  .action(async ({ parsedInput, ctx }) => {
    if (!puede(ctx.permisos, 'origenes.gestionar')) {
      return fallo('sin_permiso', MOTIVO_SIN_CAMBIAR_USA_REPUESTOS)
    }
    const guardado = await repositorioOrigenes.guardarUsaRepuestos(parsedInput)
    if (guardado.ok) {
      revalidatePath(RUTAS.origenes, 'layout')
      revalidatePath(RUTAS.repuestos, 'layout')
    }
    return guardado
  })
