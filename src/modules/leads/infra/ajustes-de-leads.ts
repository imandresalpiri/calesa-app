import 'server-only'
import { errorDePostgrest } from '@/shared/lib/errores'
import { createClient } from '@/shared/lib/supabase/server'
import type { EscritorDeAjustesDeLeads } from '../entities/ajustes-de-leads'
import { etapasParaGuardar } from '../entities/embudo'

// Los ajustes de leads se escriben sólo por estas RPC (`embudo_plantilla_guardar`, `portal_mensaje_guardar`, `telefonos_extra_ajustes_guardar`,
// `datos_principales_guardar`, `alta_de_lead_guardar`, `alta_acomodo_guardar`), con `leads.configurar` y la versión de cada uno (`PT409` legible si otra persona lo cambió). Devuelven la versión nueva.

const CAMPO_DEL_HINT: Record<string, string> = {
  etapas: 'etapas',
  texto: 'texto',
  maximo: 'maximo',
  como_principal: 'comoPrincipal',
  claves: 'claves',
  campo: 'campoActivo',
  acomodo: 'acomodo',
}

function fallo(error: { code?: string | null; message: string; hint?: string | null }) {
  const campo = error.hint ? CAMPO_DEL_HINT[error.hint] : undefined
  return { ok: false as const, error: errorDePostgrest(error), ...(campo ? { campo } : {}) }
}

export const ajustesDeLeadsSupabase: EscritorDeAjustesDeLeads = {
  guardarPlantillaDelEmbudo: async ({ etapas, actualizadoEnEsperado }) => {
    const supabase = await createClient()
    const { data, error } = await supabase.rpc('embudo_plantilla_guardar', {
      // Sin id: una plantilla no es de ningún embudo.
      p_etapas: etapas ? etapasParaGuardar(etapas.map((etapa) => ({ ...etapa, id: null }))) : null,
      p_actualizado_en_esperado: actualizadoEnEsperado,
    })
    return error ? fallo(error) : { ok: true as const, data: { actualizadoEn: data } }
  },
  guardarMensajeDelPortal: async ({ texto, actualizadoEnEsperado }) => {
    const supabase = await createClient()
    const { data, error } = await supabase.rpc('portal_mensaje_guardar', {
      // En blanco es nulo para la base (el de fábrica): el tipo generado no admite `null`.
      p_texto: texto ?? '',
      p_actualizado_en_esperado: actualizadoEnEsperado,
    })
    return error ? fallo(error) : { ok: true as const, data: { actualizadoEn: data } }
  },
  guardarAjustesDeTelefonos: async ({ maximo, comoPrincipal, actualizadoEnEsperado }) => {
    const supabase = await createClient()
    const { data, error } = await supabase.rpc('telefonos_extra_ajustes_guardar', {
      p_maximo: maximo,
      p_como_principal: comoPrincipal,
      p_actualizado_en_esperado: actualizadoEnEsperado,
    })
    return error ? fallo(error) : { ok: true as const, data: { actualizadoEn: data } }
  },
  guardarDatosPrincipales: async ({ claves, actualizadoEnEsperado }) => {
    const supabase = await createClient()
    const { data, error } = await supabase.rpc('datos_principales_guardar', {
      p_claves: [...claves],
      p_actualizado_en_esperado: actualizadoEnEsperado,
    })
    return error ? fallo(error) : { ok: true as const, data: { actualizadoEn: data } }
  },
  guardarAltaDeLead: async ({ campoActivo, actualizadoEnEsperado }) => {
    const supabase = await createClient()
    const { data, error } = await supabase.rpc('alta_de_lead_guardar', {
      p_campo: campoActivo,
      p_actualizado_en_esperado: actualizadoEnEsperado,
    })
    return error ? fallo(error) : { ok: true as const, data: { actualizadoEn: data } }
  },
  guardarAcomodoDelAlta: async ({ acomodo, actualizadoEnEsperado }) => {
    const supabase = await createClient()
    const { data, error } = await supabase.rpc('alta_acomodo_guardar', {
      // Nulo: vuelve el de fábrica.
      p_acomodo: acomodo,
      p_actualizado_en_esperado: actualizadoEnEsperado,
    })
    return error ? fallo(error) : { ok: true as const, data: { actualizadoEn: data } }
  },
}
