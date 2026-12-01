'use server'

import { revalidatePath } from 'next/cache'
import { fallo } from '@/shared/lib/errores'
import type { ResultadoDeAccion } from '@/shared/lib/enviar-accion'
import { puede } from '@/shared/lib/permisos'
import { RUTAS } from '@/shared/lib/rutas'
import { actionClient } from '@/shared/lib/safe-action'
import { repositorioDelAltaPorOrigen } from '../../../composicion'
import { MOTIVO_SIN_GESTIONAR_EL_ALTA } from '../../../entities/alta-por-origen'
import { esquemaGuardarAcomodoDelAlta } from '../schemas/alta-del-origen'
import { comoResultado } from './resultado'

// Guarda el acomodo del alta de vehículo de un origen (nulo: el de fábrica) con la versión que se tenía en pantalla (`PT409` si otra persona lo
// cambió entremedio). Pide `origenes.gestionar` en ese origen; la base lo vuelve a exigir.
export const guardarAcomodoDelAltaDeVehiculo = actionClient
  .inputSchema(esquemaGuardarAcomodoDelAlta)
  .action(async ({ parsedInput, ctx }): Promise<ResultadoDeAccion<{ actualizadoEn: string }>> => {
    if (!puede(ctx.permisos, 'origenes.gestionar', parsedInput.origenId)) {
      return fallo('sin_permiso', MOTIVO_SIN_GESTIONAR_EL_ALTA)
    }
    const hecho = comoResultado(await repositorioDelAltaPorOrigen.guardarAcomodo(parsedInput))
    if (hecho.ok) {
      // El alta lo lee en el navegador al abrirse: sólo la configuración del origen se vuelve a dibujar.
      revalidatePath(RUTAS.origenes, 'layout')
    }
    return hecho
  })
