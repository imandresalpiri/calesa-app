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
import { esquemaGuardarAcomodo } from '../schemas/acomodo'

// Guarda el acomodo de «Nuevo lead» para toda la empresa (nulo: el de fábrica), con la versión que se tenía en pantalla (`PT409` si otra persona
// lo cambió entremedio).
export const guardarAcomodoDelAlta = actionClient
  .inputSchema(esquemaGuardarAcomodo)
  .action(async ({ parsedInput, ctx }): Promise<ResultadoDeAccion<{ actualizadoEn: string }>> => {
    if (!puede(ctx.permisos, 'leads.configurar')) {
      return fallo('sin_permiso', MOTIVO_SIN_PERMISO_LEADS)
    }
    const hecho = comoResultado(
      await repositorioDeAjustesDeLeads.guardarAcomodoDelAlta(parsedInput),
    )
    if (hecho.ok) {
      // El alta lo lee al abrirse (`lead_alta_contexto()`), sin caché del servidor: sólo Configuración › Leads se vuelve a dibujar (la tarjeta «Alta de
      // lead» dice de dónde sale el acomodo). El editor no se vuelve a montar, como el de la hoja: nada depende de la versión que llega.
      revalidatePath(RUTAS.configuracionDeLeads, 'layout')
    }
    return hecho
  })
