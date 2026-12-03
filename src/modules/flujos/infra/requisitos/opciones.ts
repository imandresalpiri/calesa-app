import 'server-only'
import { cortarAlTope } from '@/shared/lib/conteo'
import { errorDePostgrest, fallo, ok, type Resultado } from '@/shared/lib/errores'
import { createClient } from '@/shared/lib/supabase/server'
import type { AmbitoDeFlujo } from '../../entities/flujo'
import { compartidosTapados, quienTapa } from '../../entities/propios-del-flujo'
import {
  TOPE_DE_FASES_PARA_REQUISITOS,
  TOPE_DE_FLUJOS_PARA_REQUISITOS,
  TOPE_DE_TIPOS_PARA_REQUISITOS,
  type FaseDelOtroFlujo,
  type TipoParaRequisito,
} from '../../entities/requisitos/opciones'
import type { LectorDeOpcionesDeRequisitos } from '../../entities/requisitos/repositorios'

const NO_SE_LEYO = 'No pudimos leer los tipos de documento. Vuelve a intentar.'

type Fila = { id: string; nombre: string; formatos: string[]; activo: boolean }

const comoTipo = (f: Fila, delFlujo: boolean, tapadoPor: string | null): TipoParaRequisito => ({
  id: f.id,
  nombre: f.nombre,
  formatos: f.formatos,
  activo: f.activo,
  delFlujo,
  tapadoPor,
})

// Las fases activas del otro ámbito (un vehículo espera a sus repuestos y un repuesto a su vehículo), con el nombre de su flujo. Los flujos por
// `flujos_ambito_nombre` (si existe; es una tabla de configuración de a lo sumo 100) y las fases por `fases_flujo_id_nombre_key` (flujo_id primero), con
// `tope + 1` filas para saber si hay más. Leer es de cualquier cuenta con sesión (`fases: leer`).
async function leerFasesDelOtroFlujo(
  ambito: AmbitoDeFlujo,
): Promise<Resultado<{ fases: FaseDelOtroFlujo[]; hayMas: boolean }>> {
  const supabase = await createClient()
  const otro = ambito === 'vehiculos' ? 'repuestos' : 'vehiculos'
  const flujos = await supabase
    .from('flujos')
    .select('id, nombre')
    .eq('ambito', otro)
    .order('nombre')
    .limit(TOPE_DE_FLUJOS_PARA_REQUISITOS)
  if (flujos.error) {
    return { ok: false, error: errorDePostgrest(flujos.error) }
  }
  if (flujos.data.length === 0) {
    return ok({ fases: [], hayMas: false })
  }
  const fases = await supabase
    .from('fases')
    .select('id, nombre, flujo_id, orden')
    .in(
      'flujo_id',
      flujos.data.map((f) => f.id),
    )
    .eq('activa', true)
    .order('flujo_id')
    .order('orden')
    .limit(TOPE_DE_FASES_PARA_REQUISITOS + 1)
  if (fases.error) {
    return { ok: false, error: errorDePostgrest(fases.error) }
  }
  const cortadas = cortarAlTope(fases.data, TOPE_DE_FASES_PARA_REQUISITOS)
  // En el orden en que se ven los flujos (por nombre); dentro de cada uno, por `orden`.
  const ordenDeFlujo = new Map(flujos.data.map((f, lugar) => [f.id, lugar]))
  const nombreDeFlujo = new Map(flujos.data.map((f) => [f.id, f.nombre]))
  const ordenadas = [...cortadas.filas].sort(
    (a, b) =>
      (ordenDeFlujo.get(a.flujo_id) ?? 0) - (ordenDeFlujo.get(b.flujo_id) ?? 0) ||
      a.orden - b.orden,
  )
  return ok({
    fases: ordenadas.map((f) => ({
      id: f.id,
      nombre: f.nombre,
      flujo: nombreDeFlujo.get(f.flujo_id) ?? '',
    })),
    hayMas: cortadas.hayMas,
  })
}

// Quién tapa en este flujo: su origen, el de logística o el de repuestos (lo trae cada propio; sin propios no hay nada tapado), o el flujo de los
// proyectos sin vehículo, que no tiene origen. `flujos` apunta dos veces a `origenes`: cada embebido nombra su FK.
type FlujoDelPropio = {
  origen: { nombre: string } | null
  origen_repuestos: { nombre: string } | null
} | null

function quienTapaEn(ambito: AmbitoDeFlujo, flujo: FlujoDelPropio): string {
  const origen = flujo?.origen ?? flujo?.origen_repuestos
  return quienTapa(origen?.nombre ?? (ambito === 'repuestos' ? null : 'este origen'))
}

// Lo que un requisito nombra y ofrece, de un flujo: los tipos de documento que nombra (los compartidos y los del flujo, cada grupo por el btree de
// `tipos_documento_flujo_clave_key`, flujo_id primero, en el orden en que se ven y con `tope + 1` filas para saber si hay más; incluye los inactivos: un
// requisito que ya los nombra dice su nombre), con los compartidos que tapa un propio activo del flujo marcados, y las fases que una espera puede
// esperar. Son catálogos de configuración: a lo sumo 100 por grupo.
export const leerOpcionesDeRequisitos: LectorDeOpcionesDeRequisitos = async ({
  flujoId,
  ambito,
}) => {
  const supabase = await createClient()
  const [compartidos, delFlujo, deEspera] = await Promise.all([
    supabase
      .from('tipos_documento')
      .select('id, nombre, formatos, activo')
      .is('flujo_id', null)
      .order('orden')
      .order('nombre')
      .limit(TOPE_DE_TIPOS_PARA_REQUISITOS + 1),
    supabase
      .from('tipos_documento')
      .select(
        'id, nombre, formatos, activo, flujo:flujos(origen:origenes!flujos_origen_id_fkey(nombre), origen_repuestos:origenes!flujos_origen_repuestos_id_fkey(nombre))',
      )
      .eq('flujo_id', flujoId)
      .order('orden')
      .order('nombre')
      .limit(TOPE_DE_TIPOS_PARA_REQUISITOS + 1),
    leerFasesDelOtroFlujo(ambito),
  ])
  if (compartidos.error) {
    return { ok: false, error: errorDePostgrest(compartidos.error) }
  }
  if (delFlujo.error) {
    return { ok: false, error: errorDePostgrest(delFlujo.error) }
  }
  if (!deEspera.ok) {
    return deEspera
  }
  const dePrimero = cortarAlTope(compartidos.data, TOPE_DE_TIPOS_PARA_REQUISITOS)
  const deSegundo = cortarAlTope(delFlujo.data, TOPE_DE_TIPOS_PARA_REQUISITOS)
  const tapados = compartidosTapados(dePrimero.filas, deSegundo.filas)
  const quien = quienTapaEn(ambito, deSegundo.filas[0]?.flujo ?? null)
  const tipos = [
    ...dePrimero.filas.map((f) => comoTipo(f, false, tapados.has(f.id) ? quien : null)),
    ...deSegundo.filas.map((f) => comoTipo(f, true, null)),
  ]
  return tipos.every((t) => typeof t.id === 'string' && typeof t.nombre === 'string')
    ? ok({
        tipos,
        truncado: dePrimero.hayMas || deSegundo.hayMas,
        fases: deEspera.data.fases,
        fasesTruncado: deEspera.data.hayMas,
      })
    : fallo('inesperado', NO_SE_LEYO)
}
