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
import { esquemaGuardarAltaDeLead } from '../schemas/plantillas'

// Guarda el campo que abre activo en «Nuevo lead» para toda la empresa, con la versión que se tenía en pantalla. Quien eligió uno propio
// en su perfil sigue con el suyo.
export const guardarAltaDeLead = actionClient
  .inputSchema(esquemaGuardarAltaDeLead)
  .action(async ({ parsedInput, ctx }): Promise<ResultadoDeAccion<{ actualizadoEn: string }>> => {
    if (!puede(ctx.permisos, 'leads.configurar')) {
      return fallo('sin_permiso', MOTIVO_SIN_PERMISO_LEADS)
    }
    const hecho = comoResultado(await repositorioDeAjustesDeLeads.guardarAltaDeLead(parsedInput))
    if (hecho.ok) {
      // El alta lo lee al abrirse (`lead_alta_contexto()`), sin caché del servidor: sólo esta pantalla se vuelve a dibujar.
      revalidatePath(RUTAS.configuracionDeLeads, 'layout')
    }
    return hecho
  })
