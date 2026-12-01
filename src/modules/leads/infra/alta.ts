import 'server-only'
import { z } from 'zod'
import { errorDePostgrest, ok } from '@/shared/lib/errores'
import { createClient } from '@/shared/lib/supabase/server'
import type { Json } from '@/shared/types/database.types'
import type { PedidoDeAlta, RepositorioDeAlta, ResultadoDeAlta } from '../entities/repositorios'
import { CAMPOS_DE_NUMEROS, numerosDesde } from '@/shared/lib/numeros-de-lead'
import { verificacionDesde } from '../entities/verificacion'

// El alta se escribe sólo por `crear_lead()`: el lead y sus teléfonos extra entran en una transacción o no entra nada. El primer
// seguimiento se anota después, en la ficha («Lead creado»): el alta no manda `p_seguimiento` ni `p_recordatorio`.

const respuesta = z.discriminatedUnion('resultado', [
  z.object({
    resultado: z.enum(['creado', 'adoptado']),
    id: z.guid(),
    ...CAMPOS_DE_NUMEROS,
    repetido: z.boolean(),
  }),
  z.object({
    resultado: z.enum(['existe', 'de_otro', 'limbo']),
    verificacion: z.unknown(),
  }),
])

function resultadoDesde(crudo: unknown): ResultadoDeAlta {
  const leido = respuesta.parse(crudo)
  if ('verificacion' in leido) {
    return { resultado: leido.resultado, verificacion: verificacionDesde(leido.verificacion) }
  }
  return {
    resultado: leido.resultado,
    id: leido.id,
    numeros: numerosDesde(leido),
    repetido: leido.repetido,
  }
}

function comoJson({ datos, adoptar }: PedidoDeAlta): Json {
  const lead: Record<string, Json> = {
    nombre: datos.nombre,
    telefono_principal: datos.telefono,
    tipo_lead_id: datos.tipoLeadId,
    atributos: datos.atributos,
  }
  if (datos.origenId) {
    lead['origen_lead_id'] = datos.origenId
  }
  // Sin extras no se nombra la clave: crear sin ellos no pide `leads.telefonos_extra.editar`.
  if (datos.telefonosExtra.length > 0) {
    lead['telefonos_extra'] = datos.telefonosExtra.map(({ id, telefono }) => ({ id, telefono }))
  }
  if (adoptar) {
    lead['adoptar'] = true
  }
  return lead
}

const crear: RepositorioDeAlta['crear'] = async (pedido) => {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('crear_lead', {
    p_id: pedido.id,
    p_lead: comoJson(pedido),
  })
  if (error) {
    return {
      ok: false,
      error: errorDePostgrest(error),
      ...(error.hint ? { campo: error.hint } : {}),
    }
  }
  return { ok: true, data: resultadoDesde(data) }
}

const verificar: RepositorioDeAlta['verificar'] = async (telefono) => {
  const supabase = await createClient()
  // Un código vacío es «el de la empresa».
  const { data, error } = await supabase.rpc('verificar_telefono', { p_cc: '', p_tel: telefono })
  if (error) {
    return { ok: false, error: errorDePostgrest(error) }
  }
  return ok(verificacionDesde(data))
}

export const altaSupabase: RepositorioDeAlta = { crear, verificar }
