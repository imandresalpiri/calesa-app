'use server'

import type { ResultadoDeAccion } from '@/shared/lib/enviar-accion'
import { fallo } from '@/shared/lib/errores'
import { puede } from '@/shared/lib/permisos'
import { actionClient } from '@/shared/lib/safe-action'
import { repositorioDeTransporte } from '../../../areas/transporte/composicion'
import type { SeguimientoDelVehiculo } from '../../../entities/transporte/repositorio-de-transporte'
import { SIN_PERMISO_PARA_EL_TRANSPORTE_DEL_ITEM } from '../../../entities/transporte/transporte-del-item'
import { esquemaSeguirAlVehiculo } from '../schemas/transporte-del-item'

// Marca o desmarca que un ítem de repuesto viaja con el vehículo de su proyecto. El permiso se mira antes de escribir; lo que protege es la base (`transporte_seguir_al_vehiculo`:
// `repuestos.editar` del ítem, la versión que se vio, la regla `transporte` del flujo y que el proyecto tenga vehículo). No revalida: devuelve la versión nueva.
export const seguirAlVehiculo = actionClient
  .inputSchema(esquemaSeguirAlVehiculo)
  .action(async ({ parsedInput, ctx }): Promise<ResultadoDeAccion<SeguimientoDelVehiculo>> => {
    if (!puede(ctx.permisos, 'repuestos.editar')) {
      return fallo('sin_permiso', SIN_PERMISO_PARA_EL_TRANSPORTE_DEL_ITEM)
    }
    return repositorioDeTransporte.seguirAlVehiculo(parsedInput)
  })
