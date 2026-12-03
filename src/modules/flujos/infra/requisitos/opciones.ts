import 'server-only'
import { cortarAlTope } from '@/shared/lib/conteo'
import { errorDePostgrest, fallo, ok } from '@/shared/lib/errores'
import { createClient } from '@/shared/lib/supabase/server'
import type { AmbitoDeFlujo } from '../../entities/flujo'
import { compartidosTapados, duenoDelFlujo, quienTapa } from '../../entities/propios-del-flujo'
import {
  TOPE_DE_TIPOS_PARA_REQUISITOS,
  type TipoParaRequisito,
} from '../../entities/requisitos/opciones'
import type { LectorDeOpcionesDeRequisitos } from '../../entities/requisitos/repositorios'
import { leerFasesParaEsperar } from './fases-para-esperar'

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

// Quién tapa en este flujo: su origen, el de logística o el de repuestos (lo trae cada propio; sin propios no hay nada tapado), o el flujo de los
// proyectos sin vehículo, que no tiene origen. `flujos` apunta dos veces a `origenes`: cada embebido nombra su FK.
type FlujoDelPropio = {
  origen: { nombre: string } | null
  origen_repuestos: { nombre: string } | null
} | null

function quienTapaEn(ambito: AmbitoDeFlujo, flujo: FlujoDelPropio): string {
  const origen = flujo?.origen ?? flujo?.origen_repuestos
  return quienTapa(duenoDelFlujo(ambito, origen?.nombre ?? null))
}

// Lo que un requisito nombra y ofrece, de un flujo: los tipos de documento que nombra (los compartidos y los del flujo, cada grupo por el btree de
// `tipos_documento_flujo_clave_key`, flujo_id primero, en el orden en que se ven y con `tope + 1` filas para saber si hay más; incluye los inactivos: un
// requisito que ya los nombra dice su nombre), con los compartidos que tapa un propio activo del flujo marcados, y las fases que una espera puede
// esperar o ya espera. Son catálogos de configuración: a lo sumo 100 por grupo.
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
    leerFasesParaEsperar(flujoId),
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
        yaEsperadas: deEspera.data.yaEsperadas,
        fasesTruncado: deEspera.data.hayMas,
      })
    : fallo('inesperado', NO_SE_LEYO)
}
