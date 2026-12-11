'use server'

import type { ResultadoDeAccion } from '@/shared/lib/enviar-accion'
import { fallo } from '@/shared/lib/errores'
import { puede } from '@/shared/lib/permisos'
import { actionClient } from '@/shared/lib/safe-action'
import { repositorioDeTransporte } from '../../../areas/transporte/composicion'
import type { TransporteGuardado } from '../../../entities/transporte/repositorio-de-transporte'
import { SIN_PERMISO_PARA_EL_TRANSPORTE_DEL_ITEM } from '../../../entities/transporte/transporte-del-item'
import { esquemaGuardarTransporteDelItem } from '../schemas/transporte-del-item'

// Guarda el transporte de un ítem de repuesto con las versiones que se tenían en pantalla (la fila, su embarque y su contenedor). El permiso se mira antes de escribir; lo que
// protege es la base (`transporte_guardar` con `p_repuesto` pide `repuestos.editar` del ítem). Desde una tabla con algo a medio tipear: no revalida, devuelve la versión nueva.
export const guardarTransporteDelItem = actionClient
  .inputSchema(esquemaGuardarTransporteDelItem)
  .action(async ({ parsedInput, ctx }): Promise<ResultadoDeAccion<TransporteGuardado>> => {
    if (!puede(ctx.permisos, 'repuestos.editar')) {
      return fallo('sin_permiso', SIN_PERMISO_PARA_EL_TRANSPORTE_DEL_ITEM)
    }
    const { repuestoId, ...pedido } = parsedInput
    return repositorioDeTransporte.guardar({
      ...pedido,
      unidad: { tipo: 'repuesto', id: repuestoId },
    })
  })
