// El alta de vehículo de un origen, leída desde el navegador al abrirse (el acomodo y el campo que abre activo): no viaja en el documento de
// `/vehiculos` ni de la hoja de cotizar. Una fila por la PK. Lo leído vale un minuto por origen y se tira al guardar la pestaña «Alta» o la
// preferencia de quien crea (`olvidarAltaDelOrigen`).
import { errorDePostgrest, ok, type Resultado } from '@/shared/lib/errores'
import { memoriaDeLectura, type MemoriaDeLectura } from '@/shared/lib/memoria-de-lectura'
import { createClient } from '@/shared/lib/supabase/browser'
import {
  ALTA_DE_FABRICA,
  COLUMNAS_DEL_ALTA_DEL_ORIGEN,
  altaDelOrigenDesde,
  type AltaParaCrear,
} from '../entities/alta-por-origen'

export const VIDA_DEL_ALTA_DEL_ORIGEN_MS = 60_000

async function leer(origenId: string): Promise<Resultado<AltaParaCrear>> {
  const supabase = createClient()
  // Por la PK (`vehiculos_alta_por_origen_pkey`): una fila.
  const { data, error } = await supabase
    .from('vehiculos_alta_por_origen')
    .select(COLUMNAS_DEL_ALTA_DEL_ORIGEN)
    .eq('origen_id', origenId)
    .limit(1)
  if (error) {
    return { ok: false, error: errorDePostgrest(error) }
  }
  return ok(altaDelOrigenDesde(data[0]) ?? ALTA_DE_FABRICA)
}

const memorias = new Map<string, MemoriaDeLectura<AltaParaCrear>>()

function memoriaDe(origenId: string): MemoriaDeLectura<AltaParaCrear> {
  const guardada = memorias.get(origenId)
  if (guardada) return guardada
  const nueva = memoriaDeLectura(() => leer(origenId), VIDA_DEL_ALTA_DEL_ORIGEN_MS)
  memorias.set(origenId, nueva)
  return nueva
}

export const leerAltaDelOrigen = (origenId: string): Promise<Resultado<AltaParaCrear>> =>
  memoriaDe(origenId).leer()

// Lo leído si todavía vale, sin leer (para dibujar el alta de una vez).
export const altaDelOrigenEnMemoria = (origenId: string): AltaParaCrear | null =>
  memorias.get(origenId)?.vigente() ?? null

export function olvidarAltaDelOrigen(origenId: string) {
  memorias.get(origenId)?.olvidar()
}
