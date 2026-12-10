'use server'

import { z } from 'zod'
import { leerEfectosDeLaFinal, type EfectosConNombres } from '@/modules/cotizaciones'
import { requerirSesion } from '@/modules/equipo'
import { fallo, ok, type Resultado } from '@/shared/lib/errores'
import { clienteDe, oNulo, vehiculoDe } from '../datos-de-la-tarjeta'

const esquema = z.object({
  id: z.guid(),
  leadId: z.guid().optional(),
  vehiculoId: z.guid().optional(),
})

// Los efectos de la final con el nombre del lead y del vehículo (los que quien mira ve; con el Modo Live, como en la tarjeta). Sólo lee: la base mira el permiso y
// vuelve a decidir al marcar o quitar.
export async function leerEfectosConNombres(
  pedido: z.input<typeof esquema>,
): Promise<Resultado<EfectosConNombres>> {
  const leido = esquema.safeParse(pedido)
  if (!leido.success) {
    return fallo('validacion', 'No pudimos leer qué pasaría.')
  }
  const sesion = await requerirSesion()
  const { id, leadId, vehiculoId } = leido.data
  const efectos = await leerEfectosDeLaFinal(id, {
    ...(leadId === undefined ? {} : { leadId }),
    ...(vehiculoId === undefined ? {} : { vehiculoId }),
  })
  if (!efectos.ok) {
    return efectos
  }
  const [cliente, vehiculo] = await Promise.all([
    oNulo(clienteDe(sesion, efectos.data.leadId)),
    oNulo(vehiculoDe(efectos.data.vehiculoId)),
  ])
  return ok({
    ...efectos.data,
    nombres: { lead: cliente?.nombre ?? null, vehiculo: vehiculo?.titulo ?? null },
  })
}
