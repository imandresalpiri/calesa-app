import 'server-only'
import { z } from 'zod'
import { errorDePostgrest, fallo, ok, type Resultado } from '@/shared/lib/errores'
import { createClient } from '@/shared/lib/supabase/server'
import type { EfectosDeLaFinal } from '../../entities/final/efectos'
import { causaDeMarcar, type CompletarAlMarcar } from '../../entities/final/marcar'

// Los efectos de la final (`cotizacion_final_efectos`, sólo lee): lo que hará marcar una preventa o quitar la final, con lo que se elegiría al marcarla.

const NO_SE_LEYO = 'No pudimos leer qué pasaría. Vuelve a intentarlo.'

const comunes = {
  origen_id: z.guid(),
  lead_id: z.guid().nullable(),
  vehiculo_id: z.guid().nullable(),
  preventas: z.number().int().nonnegative(),
  hay_mas: z.boolean(),
}

const esquema = z.discriminatedUnion('clase', [
  z.object({
    ...comunes,
    clase: z.literal('preventa'),
    lead_a_cliente: z.boolean(),
    otra_con_comprobante: z.boolean(),
  }),
  z.object({
    ...comunes,
    clase: z.literal('final'),
    lead_a_prospecto: z.boolean(),
    comprobante: z.object({ serie: z.string(), numero: z.number().int() }).nullable(),
    aprobada: z.number().int().nullable(),
    sin_anotacion: z.boolean(),
  }),
])

function efectosDe(leido: z.infer<typeof esquema>): EfectosDeLaFinal {
  const base = {
    origenId: leido.origen_id,
    leadId: leido.lead_id,
    vehiculoId: leido.vehiculo_id,
    preventas: leido.preventas,
    hayMas: leido.hay_mas,
  }
  return leido.clase === 'preventa'
    ? {
        ...base,
        clase: 'preventa',
        leadACliente: leido.lead_a_cliente,
        otraConComprobante: leido.otra_con_comprobante,
      }
    : {
        ...base,
        clase: 'final',
        leadAProspecto: leido.lead_a_prospecto,
        comprobante: leido.comprobante,
        aprobada: leido.aprobada,
        sinAnotacion: leido.sin_anotacion,
      }
}

export async function leerEfectosDeLaFinal(
  cotizacionId: string,
  completar: CompletarAlMarcar = {},
): Promise<Resultado<EfectosDeLaFinal>> {
  const supabase = await createClient()
  const { data, error } = await supabase.rpc('cotizacion_final_efectos', {
    p_cotizacion: cotizacionId,
    ...(completar.leadId === undefined ? {} : { p_lead: completar.leadId }),
    ...(completar.vehiculoId === undefined ? {} : { p_vehiculo: completar.vehiculoId }),
  })
  if (error) {
    const causa = causaDeMarcar(error)
    const base = errorDePostgrest(error)
    return { ok: false, error: causa === null ? base : { ...base, causa } }
  }
  const leido = esquema.safeParse(data)
  return leido.success ? ok(efectosDe(leido.data)) : fallo('inesperado', NO_SE_LEYO)
}
