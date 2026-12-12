'use server'

import { revalidatePath } from 'next/cache'
import type { ResultadoDeAccion } from '@/shared/lib/enviar-accion'
import { fallo } from '@/shared/lib/errores'
import { puede } from '@/shared/lib/permisos'
import { RUTAS } from '@/shared/lib/rutas'
import { actionClient } from '@/shared/lib/safe-action'
import { repositorioDeAyuda } from '../../../areas/cotizador/composicion'
import type { TablaDeAyuda } from '../../../entities/cotizador/ayuda'
import { SIN_PERMISO_PARA_EL_COTIZADOR } from '../../../entities/cotizador/errores-de-configuracion'
import { esquemaGuardarTablaDeAyuda } from '../schemas/ayuda'

// Crea (versión nula, con el id del navegador) o edita una tabla de ayuda al cotizar y reemplaza sus filas. El permiso se mira antes de escribir; lo
// que protege es la RPC (`repuestos.configurar`, versión, topes).
export const guardarTablaDeAyuda = actionClient
  .inputSchema(esquemaGuardarTablaDeAyuda)
  .action(async ({ parsedInput, ctx }): Promise<ResultadoDeAccion<TablaDeAyuda>> => {
    if (!puede(ctx.permisos, 'repuestos.configurar')) {
      return fallo('sin_permiso', SIN_PERMISO_PARA_EL_COTIZADOR)
    }
    const hecho = await repositorioDeAyuda.guardar(parsedInput)
    if (hecho.ok) revalidatePath(RUTAS.cotizadorDeRepuestos)
    return hecho
  })
