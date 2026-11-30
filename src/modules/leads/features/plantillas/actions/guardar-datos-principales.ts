'use server'

import { revalidatePath } from 'next/cache'
import { fallo } from '@/shared/lib/errores'
import type { ResultadoDeAccion } from '@/shared/lib/enviar-accion'
import { puede } from '@/shared/lib/permisos'
import { RUTAS } from '@/shared/lib/rutas'
import { actionClient } from '@/shared/lib/safe-action'
import { repositorioDeAjustesDeLeads } from '../../../composicion'
import { MOTIVO_SIN_PERMISO_LEADS } from '../../../entities/motivos'
import { comoResultado } from '../../marcas/actions/resultado'
import { esquemaGuardarDatosPrincipales } from '../schemas/plantillas'

// Guarda los datos principales de la ficha (hasta 4, en su orden; ninguno = sólo las notas), con la versión que se tenía en pantalla.
export const guardarDatosPrincipales = actionClient
  .inputSchema(esquemaGuardarDatosPrincipales)
  .action(async ({ parsedInput, ctx }): Promise<ResultadoDeAccion<{ actualizadoEn: string }>> => {
    if (!puede(ctx.permisos, 'leads.configurar')) {
      return fallo('sin_permiso', MOTIVO_SIN_PERMISO_LEADS)
    }
    const hecho = comoResultado(
      await repositorioDeAjustesDeLeads.guardarDatosPrincipales(parsedInput),
    )
    if (hecho.ok) {
      // La ficha lee los datos principales en cada visita (`lead_ficha()`): no hay caché que revalidar fuera de esta pantalla.
      revalidatePath(RUTAS.configuracionDeLeads, 'layout')
    }
    return hecho
  })
