import 'server-only'
import { errorDePostgrest, type Resultado } from '@/shared/lib/errores'
import { createClient } from '@/shared/lib/supabase/server'
import type { AmbitoDeDestinos, DestinosLeidos } from '../../entities/mover/repositorios'
import {
  destinosDeSalidas,
  destinosIniciales,
  faseActualDesde,
  type DestinoDeMover,
  type FaseActualParaMover,
} from '../../entities/mover/para-mover'

// A dónde puede ir una unidad: las salidas de su fase (`fases_transiciones`, índice por `de_fase_id`) o, sin fase, las fases iniciales activas de su flujo. Son configuración (un puñado de filas por
// fase): se pide `tope + 1` y, si llega, `hayMas` lo dice; la lista no se corta en silencio. Cualquier cuenta con sesión lee estas tablas (policies `using (true)`); quién puede mover lo decide la base.
type Lectura = Resultado<DestinosLeidos>

function acotar(
  destinos: DestinoDeMover[],
  tope: number,
  actual: FaseActualParaMover | null = null,
): Lectura {
  return {
    ok: true,
    data: { destinos: destinos.slice(0, tope), hayMas: destinos.length > tope, actual },
  }
}

// La fase de la que se sale y sus salidas, en paralelo: una fase sin salidas también tiene nombre.
async function leerSalidas(faseId: string, tope: number): Promise<Lectura> {
  const supabase = await createClient()
  const [salidas, fase] = await Promise.all([
    supabase
      .from('fases_transiciones')
      .select(
        'accion, nota_obligatoria, destino:fases!fases_transiciones_a_fase_id_fkey!inner(id, nombre, color, orden, es_subasta, es_final, descripcion, activa)',
      )
      .eq('de_fase_id', faseId)
      .eq('destino.activa', true)
      .limit(tope + 1),
    supabase.from('fases').select('nombre, color, es_final').eq('id', faseId).maybeSingle(),
  ])
  if (salidas.error) return { ok: false, error: errorDePostgrest(salidas.error) }
  if (fase.error) return { ok: false, error: errorDePostgrest(fase.error) }
  const leidas = destinosDeSalidas(salidas.data)
  if (!leidas.ok) return leidas
  const actual = faseActualDesde(fase.data)
  return actual.ok ? acotar(leidas.data, tope, actual.data) : actual
}

export async function leerDestinosDeBase(pedido: {
  ambito: AmbitoDeDestinos
  faseId: string | null
  tope: number
}): Promise<Lectura> {
  const { ambito, faseId, tope } = pedido
  if (faseId !== null) return leerSalidas(faseId, tope)
  const supabase = await createClient()
  // Un vehículo entra por el flujo de logística de su origen; un ítem de repuesto, por el flujo de repuestos de su proyecto.
  const consulta = supabase
    .from('fases')
    .select(
      'id, nombre, color, orden, es_subasta, es_final, descripcion, flujo:flujos!fases_flujo_id_fkey!inner(origen_id, ambito)',
    )
  const { data, error } = await (
    ambito.tipo === 'vehiculo'
      ? consulta.eq('flujo.ambito', 'vehiculos').eq('flujo.origen_id', ambito.origenId)
      : consulta.eq('flujo_id', ambito.flujoId)
  )
    .eq('es_inicial', true)
    .eq('activa', true)
    .order('orden')
    .limit(tope + 1)
  if (error) return { ok: false, error: errorDePostgrest(error) }
  const leidas = destinosIniciales(data)
  return leidas.ok ? acotar(leidas.data, tope) : leidas
}
