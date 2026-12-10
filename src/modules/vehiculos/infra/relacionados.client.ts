// Lo que leen los relacionados en el navegador, con la sesión de quien mira («Ver todos» y el historial del vínculo): las RPC son
// `security definer` con el predicado de las policies, así que lo que quien mira no ve llega contado y sin datos aunque la llamada salga del navegador.
import { errorDePostgrest, fallo, ok } from '@/shared/lib/errores'
import {
  MENSAJE_DE_TERMINO_INVALIDO,
  textoDeLaLectura,
} from '@/shared/lib/filtros/busqueda-en-un-bloque'
import { createClient } from '@/shared/lib/supabase/browser'
import {
  PRIMEROS_DE_RELACIONADOS,
  TAMANO_DE_RELACIONADOS,
  TOPE_DEL_CONTEO_EN_LA_BUSQUEDA,
} from '../entities/relacionados'
import {
  paginaDeVehiculosDesde,
  relacionadosDelLeadDesde,
} from '../entities/relacionados-del-lead-lectura'
import { paginaDeLeadsDesde } from '../entities/relacionados-lectura'
import type {
  LectorDePaginaDeLeads,
  LectorDePaginaDeVehiculos,
  LectorDeRelacionadosBuscados,
  LectorDeVinculos,
} from '../entities/repositorios'
import { vinculosDesde } from '../entities/vinculo'

const NO_SE_LEYO = 'No pudimos leer los relacionados.'

// «Ver todos»: de a `TAMANO_DE_RELACIONADOS` (la base trae uno de más: la página que sigue), tras el cursor de la última fila que se dibujó.
export const leerPaginaDeLeadsDelVehiculo: LectorDePaginaDeLeads = async ({
  vehiculoId,
  tipo,
  cursor,
}) => {
  const { data, error } = await createClient().rpc('vehiculo_relacionados_pagina', {
    p_vehiculo: vehiculoId,
    p_tipo: tipo,
    ...(cursor ? { p_cursor_en: cursor.en, p_cursor_id: cursor.id } : {}),
    p_tamano: TAMANO_DE_RELACIONADOS,
  })
  if (error) {
    return { ok: false, error: errorDePostgrest(error) }
  }
  const pagina = paginaDeLeadsDesde(tipo, data)
  return pagina ? ok(pagina) : fallo('inesperado', NO_SE_LEYO)
}

// Con `texto` (la lupa del bloque), sólo los vehículos que coinciden; un término inválido no llega a la base.
export const leerPaginaDeVehiculosDelLead: LectorDePaginaDeVehiculos = async ({
  leadId,
  tipo,
  cursor,
  texto,
}) => {
  const conTexto = textoDeLaLectura(texto)
  if (!conTexto) {
    return fallo('validacion', MENSAJE_DE_TERMINO_INVALIDO)
  }
  const { data, error } = await createClient().rpc('lead_relacionados_pagina', {
    p_lead: leadId,
    p_tipo: tipo,
    ...(cursor ? { p_cursor_en: cursor.en, p_cursor_id: cursor.id } : {}),
    p_tamano: TAMANO_DE_RELACIONADOS,
    ...conTexto,
  })
  if (error) {
    return { ok: false, error: errorDePostgrest(error) }
  }
  const pagina = paginaDeVehiculosDesde(tipo, data)
  return pagina ? ok(pagina) : fallo('inesperado', NO_SE_LEYO)
}

// La lupa del bloque «Vehículos» de la ficha del lead (`?buscar_vehiculos=`): el resumen de siempre, sólo con lo que coincide y quien mira ve, con el
// conteo hasta «10+».
export const buscarRelacionadosDelLead: LectorDeRelacionadosBuscados = async ({
  leadId,
  texto,
}) => {
  const conTexto = textoDeLaLectura(texto)
  if (!conTexto?.p_texto) {
    return fallo('validacion', MENSAJE_DE_TERMINO_INVALIDO)
  }
  const { data, error } = await createClient().rpc('lead_relacionados', {
    p_lead: leadId,
    p_primeros: PRIMEROS_DE_RELACIONADOS,
    p_texto: conTexto.p_texto,
  })
  if (error) {
    return { ok: false, error: errorDePostgrest(error) }
  }
  const leidos = relacionadosDelLeadDesde(leadId, data, TOPE_DEL_CONTEO_EN_LA_BUSQUEDA)
  return leidos ? ok(leidos) : fallo('inesperado', NO_SE_LEYO)
}

// El vínculo vigente y sus anteriores (el «Ver todos» de Vinculado en un vehículo): `vehiculo_vinculos()`, con la RLS de quien llama.
export const leerVinculosDelVehiculo: LectorDeVinculos = async (vehiculoId) => {
  const { data, error } = await createClient().rpc('vehiculo_vinculos', { p_vehiculo: vehiculoId })
  if (error) {
    return { ok: false, error: errorDePostgrest(error) }
  }
  return ok(vinculosDesde(data))
}
