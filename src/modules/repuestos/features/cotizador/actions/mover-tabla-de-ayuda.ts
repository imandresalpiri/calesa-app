'use server'

import { revalidatePath } from 'next/cache'
import type { ResultadoDeAccion } from '@/shared/lib/enviar-accion'
import { fallo } from '@/shared/lib/errores'
import { puede } from '@/shared/lib/permisos'
import { RUTAS } from '@/shared/lib/rutas'
import { actionClient } from '@/shared/lib/safe-action'
import { repositorioDeAyuda } from '../../../areas/cotizador/composicion'
import { SIN_PERMISO_PARA_EL_COTIZADOR } from '../../../entities/cotizador/errores-de-configuracion'
import { esquemaMoverTablaDeAyuda } from '../schemas/ayuda'

// «Subir» y «Bajar» una tabla de ayuda: cambia de lugar con la vecina, con la versión que vio la persona (PT409 si cambió).
export const moverTablaDeAyuda = actionClient
  .inputSchema(esquemaMoverTablaDeAyuda)
  .action(async ({ parsedInput, ctx }): Promise<ResultadoDeAccion<void>> => {
    if (!puede(ctx.permisos, 'repuestos.configurar')) {
      return fallo('sin_permiso', SIN_PERMISO_PARA_EL_COTIZADOR)
    }
    const hecho = await repositorioDeAyuda.mover(parsedInput)
    if (hecho.ok) revalidatePath(RUTAS.cotizadorDeRepuestos)
    return hecho
  })
