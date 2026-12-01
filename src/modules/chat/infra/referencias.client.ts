// Lo que apuntan las menciones y las fichas del hilo, leído desde el navegador con la sesión de quien mira (7.10-1): cada clase bajo su RLS, una lectura
// por clase y por tanda de 100 ids (por clave primaria, con `limit`), las clases en paralelo. Sin teléfono, campos privados ni montos. Lo que no llegó de
// un recordatorio, evento, tarea o proyecto de repuestos (su RLS esconde lo eliminado) se pregunta a `chat_menciones_eliminadas`, una vez por tanda.
import { errorDePostgrest, fallo, ok, type Resultado } from '@/shared/lib/errores'
import { createClient } from '@/shared/lib/supabase/browser'
import { claveDeReferencia, type ClaseDeMencion, type Referencia } from '../entities/menciones'
import type { LectorDeReferencias } from '../entities/repositorios'
import {
  COLUMNAS_DE_REFERENCIA,
  esClaseConBorradoOculto,
  resolverClase,
  type EstadoDeReferencia,
} from '../entities/referencias'
import {
  clavesEliminadas,
  pedidoDeEliminadas,
  type ClaseConBorradoOculto,
} from '../entities/referencias-de-agenda'

const TANDA = 100
const NO_SE_PUDO_LEER = 'No pudimos leer lo mencionado. Vuelve a intentar en un momento.'

type Cliente = ReturnType<typeof createClient>
type Leida = { data: unknown; error: { code?: string | null; message: string } | null }

// Índices: la clave primaria de cada tabla (`leads_vista_por_ids` recorta teléfono y privados con la RLS de quien mira; `recordatorios_vista`, la de
// `recordatorios`, sólo los propios).
async function leerTanda(supabase: Cliente, clase: ClaseDeMencion, ids: string[]): Promise<Leida> {
  switch (clase) {
    case 'lead':
      return supabase
        .rpc('leads_vista_por_ids', { p_leads: ids })
        .select(COLUMNAS_DE_REFERENCIA.lead)
        .limit(ids.length)
    case 'vehiculo':
      return supabase
        .from('vehiculos')
        .select(COLUMNAS_DE_REFERENCIA.vehiculo)
        .in('id', ids)
        .limit(ids.length)
    case 'cotizacion':
      return supabase
        .from('cotizaciones')
        .select(COLUMNAS_DE_REFERENCIA.cotizacion)
        .in('id', ids)
        .limit(ids.length)
    case 'usuario':
      return supabase
        .from('perfiles')
        .select(COLUMNAS_DE_REFERENCIA.usuario)
        .in('id', ids)
        .limit(ids.length)
    case 'recordatorio':
      return supabase
        .from('recordatorios_vista')
        .select(COLUMNAS_DE_REFERENCIA.recordatorio)
        .in('id', ids)
        .limit(ids.length)
    case 'evento':
      return supabase
        .from('eventos')
        .select(COLUMNAS_DE_REFERENCIA.evento)
        .in('id', ids)
        .limit(ids.length)
    case 'tarea':
      return supabase
        .from('tareas')
        .select(COLUMNAS_DE_REFERENCIA.tarea)
        .in('id', ids)
        .limit(ids.length)
    case 'proyecto_repuestos':
      return supabase
        .from('repuestos_proyectos')
        .select(COLUMNAS_DE_REFERENCIA.proyecto_repuestos)
        .in('id', ids)
        .limit(ids.length)
  }
}

type ClaseLeida = { clase: ClaseDeMencion; ids: string[]; filas: unknown[] }

async function leerClase(
  supabase: Cliente,
  clase: ClaseDeMencion,
  ids: string[],
): Promise<Resultado<ClaseLeida>> {
  const filas: unknown[] = []
  for (let i = 0; i < ids.length; i += TANDA) {
    const { data, error } = await leerTanda(supabase, clase, ids.slice(i, i + TANDA))
    if (error) {
      return { ok: false, error: errorDePostgrest(error) }
    }
    filas.push(...(Array.isArray(data) ? data : []))
  }
  return ok({ clase, ids, filas })
}

// De las que no llegaron, las que existen eliminadas y quien mira vería vivas (la base nunca dice de otras: no filtra existencia). Si falla, todo falla:
// no se finge «sin acceso».
async function leerEliminadas(
  supabase: Cliente,
  faltan: { clase: ClaseConBorradoOculto; id: string }[],
): Promise<Resultado<ReadonlySet<string>>> {
  const claves = new Set<string>()
  for (let i = 0; i < faltan.length; i += TANDA) {
    const { data, error } = await supabase.rpc('chat_menciones_eliminadas', {
      p_referencias: pedidoDeEliminadas(faltan.slice(i, i + TANDA)),
    })
    if (error) {
      return { ok: false, error: errorDePostgrest(error) }
    }
    const leidas = clavesEliminadas(data)
    if (leidas === null) {
      return fallo('inesperado', NO_SE_PUDO_LEER)
    }
    for (const clave of leidas) {
      claves.add(clave)
    }
  }
  return ok(claves)
}

// Las referencias de las clases con borrado oculto que quedaron «sin acceso» en una primera pasada.
function sinLlegar(
  leidas: readonly ClaseLeida[],
): Resultado<{ clase: ClaseConBorradoOculto; id: string }[]> {
  const faltan: { clase: ClaseConBorradoOculto; id: string }[] = []
  for (const { clase, ids, filas } of leidas) {
    if (!esClaseConBorradoOculto(clase)) {
      continue
    }
    const resuelta = resolverClase(clase, ids, filas)
    if (!resuelta.ok) {
      return resuelta
    }
    for (const id of ids) {
      if (resuelta.data.get(claveDeReferencia({ clase, id }))?.situacion === 'sin_acceso') {
        faltan.push({ clase, id })
      }
    }
  }
  return ok(faltan)
}

export const leerReferencias: LectorDeReferencias = async (referencias) => {
  const porClase = new Map<ClaseDeMencion, string[]>()
  for (const r of referencias as readonly Referencia[]) {
    porClase.set(r.clase, [...(porClase.get(r.clase) ?? []), r.id])
  }
  const supabase = createClient()
  const leidas = await Promise.all(
    [...porClase].map(([clase, ids]) => leerClase(supabase, clase, [...new Set(ids)])),
  )
  const clases: ClaseLeida[] = []
  for (const leida of leidas) {
    if (!leida.ok) {
      return leida
    }
    clases.push(leida.data)
  }
  const faltan = sinLlegar(clases)
  if (!faltan.ok) {
    return faltan
  }
  const eliminadas =
    faltan.data.length > 0 ? await leerEliminadas(supabase, faltan.data) : ok(new Set<string>())
  if (!eliminadas.ok) {
    return eliminadas
  }
  const resueltas = new Map<string, EstadoDeReferencia>()
  for (const { clase, ids, filas } of clases) {
    const resuelta = resolverClase(clase, ids, filas, eliminadas.data)
    if (!resuelta.ok) {
      return resuelta
    }
    for (const [clave, estado] of resuelta.data) {
      resueltas.set(clave, estado)
    }
  }
  return ok(resueltas)
}
