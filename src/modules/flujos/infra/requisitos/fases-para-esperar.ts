import 'server-only'
import { cortarAlTope } from '@/shared/lib/conteo'
import { errorDePostgrest, ok, type Resultado } from '@/shared/lib/errores'
import { createClient } from '@/shared/lib/supabase/server'
import { TOPE_DE_REQUISITOS } from '../../entities/flujo'
import {
  TOPE_DE_FASES_PARA_REQUISITOS,
  type FaseDelOtroFlujo,
  type FaseYaEsperada,
} from '../../entities/requisitos/opciones'

type ParaEsperar = { fases: FaseDelOtroFlujo[]; yaEsperadas: FaseYaEsperada[]; hayMas: boolean }

// Las fases activas que una espera de este flujo puede esperar: las del otro flujo de su mismo origen (la logística espera a los repuestos y los repuestos a la
// logística). El de los proyectos sin vehículo no tiene otro. Y, para nombrarlas, las que ya esperan sus requisitos en cualquier otro flujo. Leer es de
// cualquier cuenta con sesión (`fases: leer`).
export async function leerFasesParaEsperar(flujoId: string): Promise<Resultado<ParaEsperar>> {
  const supabase = await createClient()
  const [propio, esperas] = await Promise.all([
    supabase
      .from('flujos')
      .select('origen_id, origen_repuestos_id')
      .eq('id', flujoId)
      .maybeSingle(),
    // Por `fases_requisitos_fase_id_idx`: decenas de filas. `fases_requisitos` apunta dos veces a `fases`: cada embebido nombra su FK.
    supabase
      .from('fases_requisitos')
      .select(
        'esperada:fases!fases_requisitos_espera_fase_id_fkey(id, nombre, activa, flujo:flujos(nombre)), fase:fases!fases_requisitos_fase_id_fkey!inner(flujo_id)',
      )
      .eq('tipo', 'espera')
      .eq('fase.flujo_id', flujoId)
      .limit(TOPE_DE_REQUISITOS),
  ])
  if (propio.error) {
    return { ok: false, error: errorDePostgrest(propio.error) }
  }
  if (esperas.error) {
    return { ok: false, error: errorDePostgrest(esperas.error) }
  }
  const otro = await leerFasesDelOtroFlujo(propio.data)
  if (!otro.ok) {
    return otro
  }
  const ofrecidas = new Set(otro.data.fases.map((f) => f.id))
  const yaEsperadas = esperas.data.flatMap(({ esperada }) =>
    esperada !== null && esperada.activa && !ofrecidas.has(esperada.id)
      ? [{ id: esperada.id, nombre: esperada.nombre, flujo: esperada.flujo.nombre }]
      : [],
  )
  return ok({ ...otro.data, yaEsperadas })
}

// Por `flujos_origen_unico` o `flujos_origen_repuestos_unico` (un flujo) y `fases_flujo_id_nombre_key` (`flujo_id` primero), con `tope + 1` filas para saber si hay más.
async function leerFasesDelOtroFlujo(
  propio: { origen_id: string | null; origen_repuestos_id: string | null } | null,
): Promise<Resultado<Pick<ParaEsperar, 'fases' | 'hayMas'>>> {
  const origenId = propio?.origen_id ?? propio?.origen_repuestos_id ?? null
  if (origenId === null) {
    return ok({ fases: [], hayMas: false })
  }
  const supabase = await createClient()
  const fases = await supabase
    .from('fases')
    .select('id, nombre, flujo:flujos!inner(origen_id, origen_repuestos_id)')
    .eq(propio?.origen_id ? 'flujo.origen_repuestos_id' : 'flujo.origen_id', origenId)
    .eq('activa', true)
    .order('orden')
    .limit(TOPE_DE_FASES_PARA_REQUISITOS + 1)
  if (fases.error) {
    return { ok: false, error: errorDePostgrest(fases.error) }
  }
  const { filas, hayMas } = cortarAlTope(fases.data, TOPE_DE_FASES_PARA_REQUISITOS)
  return ok({ fases: filas.map(({ id, nombre }) => ({ id, nombre })), hayMas })
}
