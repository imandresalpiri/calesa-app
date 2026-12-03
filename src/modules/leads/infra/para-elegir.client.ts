// Los leads de una lista para elegir, en el navegador y con la sesión de quien mira: la RLS de `leads` decide qué llega. Sin texto, los dados de alta más
// recientemente; con texto, la búsqueda por nombre o número del listado (nunca por teléfono). Una página de `TAMANO_DE_VER_MAS`.
import { errorDePostgrest, fallo, ok, type Resultado } from '@/shared/lib/errores'
import { POR_ALTA, TAMANO_DE_VER_MAS } from '@/shared/lib/paginacion'
import { createClient } from '@/shared/lib/supabase/browser'
import { ordenarPorCursor } from '@/shared/lib/supabase/consultas'
import { interpretarBusqueda } from '../entities/busqueda-de-leads'
import {
  COLUMNAS_DEL_LEAD_PARA_ELEGIR,
  conAsesores,
  leadsParaElegirDesde,
  type LeadParaElegir,
} from '../entities/para-elegir'
import { datosDeTarjetaDesde } from '../entities/tarjeta-de-lead'
import { leerClientesDelPanel } from './panel-para-cotizar.client'

const NO_SE_LEYERON = 'No se pudieron cargar los leads.'

export type PedidoDeLeadsParaElegir = {
  // Lo que se busca; nulo = los más recientes.
  texto: string | null
  // Con `leads.ver` de alcance «todos» los recientes son de todos; si no, los de la cartera de quien mira.
  todos: boolean
  // Con `leads.numero_global.ver`, «#n» busca el global (lo resuelve la base).
  conNumeroGlobal: boolean
  signal: AbortSignal
}

type Pagina = { filas: LeadParaElegir[]; hayMas: boolean }

// El asesor es un dato de apoyo: si no llega, la fila se elige igual.
async function sumarAsesores(leads: LeadParaElegir[]): Promise<LeadParaElegir[]> {
  if (leads.length === 0) {
    return leads
  }
  const { data } = await createClient().rpc('leads_de_la_pagina', {
    p_leads: leads.map((lead) => lead.id),
  })
  return conAsesores(leads, datosDeTarjetaDesde(data))
}

// Por el alta: `leads_listado_idx` (todos) o `leads_asesores_listado_idx` (la cartera de quien mira), que se recorre y corta.
async function leerRecientes({
  todos,
  signal,
}: PedidoDeLeadsParaElegir): Promise<Resultado<Pagina>> {
  const supabase = createClient()
  const base = todos
    ? supabase.from('leads_vista').select(COLUMNAS_DEL_LEAD_PARA_ELEGIR)
    : supabase.from('leads_cartera_vista').select(COLUMNAS_DEL_LEAD_PARA_ELEGIR)
  const { data, error } = await ordenarPorCursor(base, null, POR_ALTA)
    .limit(TAMANO_DE_VER_MAS + 1)
    .abortSignal(signal)
  if (error) {
    return { ok: false, error: errorDePostgrest(error) }
  }
  const leads = leadsParaElegirDesde(data)
  return leads === null
    ? fallo('inesperado', NO_SE_LEYERON)
    : ok({ filas: leads.slice(0, TAMANO_DE_VER_MAS), hayMas: leads.length > TAMANO_DE_VER_MAS })
}

// La búsqueda es la del panel del cliente de la hoja de cotizar (los candidatos del listado y los ids del número).
async function buscar(texto: string, pedido: PedidoDeLeadsParaElegir): Promise<Resultado<Pagina>> {
  const busqueda = interpretarBusqueda(texto)
  if (busqueda === null) {
    return ok({ filas: [], hayMas: false })
  }
  const leida = await leerClientesDelPanel({
    lista: 'busqueda',
    tiposDeLaClase: [],
    cursor: null,
    busqueda,
    todos: pedido.conNumeroGlobal,
  })
  if (!leida.ok) {
    return leida
  }
  const filas = leida.data.filas.map(({ id, nombre, numeros }) => ({
    id,
    nombre,
    numeros,
    asesor: null,
  }))
  return ok({ filas, hayMas: leida.data.siguiente !== null })
}

export async function leerLeadsParaElegir(
  pedido: PedidoDeLeadsParaElegir,
): Promise<Resultado<Pagina>> {
  const leida =
    pedido.texto === null ? await leerRecientes(pedido) : await buscar(pedido.texto, pedido)
  if (!leida.ok) {
    return leida
  }
  return ok({ ...leida.data, filas: await sumarAsesores(leida.data.filas) })
}

// Los que quien mira ve de estos ids (a lo sumo una página: los leads de los vehículos de una lista, o el elegido), sin asesor salvo que se pida.
export async function leerLeadsParaElegirPorIds(
  ids: readonly string[],
  { conAsesor = false }: { conAsesor?: boolean } = {},
): Promise<Resultado<LeadParaElegir[]>> {
  if (ids.length === 0) {
    return ok([])
  }
  const { data, error } = await createClient()
    .rpc('leads_vista_por_ids', { p_leads: [...ids] })
    .select(COLUMNAS_DEL_LEAD_PARA_ELEGIR)
    .limit(ids.length)
  if (error) {
    return { ok: false, error: errorDePostgrest(error) }
  }
  const leads = leadsParaElegirDesde(data)
  if (leads === null) {
    return fallo('inesperado', NO_SE_LEYERON)
  }
  return ok(conAsesor ? await sumarAsesores(leads) : leads)
}
