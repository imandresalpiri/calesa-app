import 'server-only'
import { z } from 'zod'
import { errorDePostgrest, ok } from '@/shared/lib/errores'
import { createClient } from '@/shared/lib/supabase/server'
import type { LectorDeTelefonosDelCliente } from '../../entities/nucleo/repositorios'
import { telefonosDelClienteDesde } from '../../entities/nucleo/telefonos-del-cliente'

// Los teléfonos del cliente sólo llegan por la RPC (`security definer`): ni `leads`, ni `leads_vista`, ni `leads_telefonos` se leen desde aquí. Por clave primaria
// (vehículo, fase, flujo y lead) más `leads_telefonos_unico`, como mucho 21 teléfonos.
export const getTelefonosDelCliente: LectorDeTelefonosDelCliente = async (vehiculoId) => {
  if (!z.guid().safeParse(vehiculoId).success) return ok(null)
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('logistica_cliente_telefonos', {
    p_vehiculo: vehiculoId,
  })
  if (error) return { ok: false, error: errorDePostgrest(error) }
  return telefonosDelClienteDesde(data)
}
