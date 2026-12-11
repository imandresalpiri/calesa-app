'use server'

import type { ResultadoDeAccion } from '@/shared/lib/enviar-accion'
import { ok } from '@/shared/lib/errores'
import { puede } from '@/shared/lib/permisos'
import { actionClient } from '@/shared/lib/safe-action'
import { proveedoresDeItems } from '../../../areas/compras/composicion'
import type { ProveedoresDeItems } from '../../../entities/compras/proveedores'
import { esquemaLeerProveedoresDeItems } from '../schemas/compra'

// El proveedor de los ítems de la tabla del proyecto, en una llamada. Es un costo: sin `repuestos.costos.ver` devuelve un registro vacío sin llegar a la base (que tampoco lo daría):
// la columna «Proveedor» no se dibuja para quien no lo tiene, así que no es un error.
export const leerProveedoresDeItems = actionClient
  .inputSchema(esquemaLeerProveedoresDeItems)
  .action(async ({ parsedInput, ctx }): Promise<ResultadoDeAccion<ProveedoresDeItems>> => {
    if (!puede(ctx.permisos, 'repuestos.costos.ver')) {
      return ok({})
    }
    return proveedoresDeItems(parsedInput.ids)
  })
