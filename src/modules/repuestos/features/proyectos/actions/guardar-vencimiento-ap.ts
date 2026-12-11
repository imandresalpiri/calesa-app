'use server'

import type { ResultadoDeAccion } from '@/shared/lib/enviar-accion'
import { fallo } from '@/shared/lib/errores'
import { puede } from '@/shared/lib/permisos'
import { actionClient } from '@/shared/lib/safe-action'
import { vencimientoApDelProyecto } from '../../../areas/proyectos/composicion'
import {
  SIN_PERMISO_PARA_EL_VENCIMIENTO_AP,
  type VencimientoAp,
} from '../../../entities/proyectos/vencimiento-ap'
import { esquemaGuardarVencimientoAp } from '../schemas/vencimiento-ap'

// Guarda el vencimiento AP de un proyecto. El permiso se mira antes de escribir; lo que protege es la base (`repuesto_proyecto_ap_guardar`: `repuestos.editar`, la versión que se vio
// y el proyecto abierto). Se guarda desde la tabla del proyecto, con algo a medio tipear: no revalida, devuelve la versión nueva y el cliente la aplica.
export const guardarVencimientoAp = actionClient
  .inputSchema(esquemaGuardarVencimientoAp)
  .action(async ({ parsedInput, ctx }): Promise<ResultadoDeAccion<VencimientoAp>> => {
    if (!puede(ctx.permisos, 'repuestos.editar')) {
      return fallo('sin_permiso', SIN_PERMISO_PARA_EL_VENCIMIENTO_AP)
    }
    return vencimientoApDelProyecto(parsedInput)
  })
