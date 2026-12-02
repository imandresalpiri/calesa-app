// El alta de vehículo de un origen (`vehiculos_alta_por_origen`, una fila por origen que nace con él): su acomodo (docs/GLOSARIO.md › «Acomodo del
// alta») y el campo que abre activo, cada uno con su versión. Lo leen el alta, en el navegador al abrirse, y la pestaña «Alta» del origen, en el
// servidor; se escriben sólo por RPC (`vehiculo_alta_acomodo_guardar()`, `vehiculo_alta_campo_activo_guardar()`). Nulo es el de fábrica.
import { z } from 'zod'
import type { AcomodoDelAlta, LecturaDelAcomodo } from '@/shared/lib/acomodo/forma'
import { acomodoDesde, type ObligatoriosDelAcomodo } from '@/shared/lib/acomodo/validar'
import type { ErrorApp } from '@/shared/lib/errores'

// Lo que el acomodo tiene que llevar sí o sí (`_vehiculo_alta_acomodo_motivo()` lo repite).
export const OBLIGATORIOS_DEL_ALTA_DE_VEHICULO: ObligatoriosDelAcomodo = {
  claves: ['titulo'],
  motivo: 'El título tiene que estar en el formulario.',
}

// Por qué la pestaña «Alta» de un origen no se guarda (la action lo repite antes de llamar a la base).
export const MOTIVO_SIN_GESTIONAR_EL_ALTA = 'Necesitas gestionar orígenes para acomodar el alta.'

// Lo que el alta necesita para dibujarse: el acomodo (uno ilegible se dibuja con el de fábrica) y el campo que abre activo del origen.
export type AltaParaCrear = {
  acomodo: LecturaDelAcomodo
  campoActivo: string | null
}

// Lo que necesita además quien lo edita: la versión de cada parte.
export type AltaDelOrigen = AltaParaCrear & {
  origenId: string
  acomodoActualizadoEn: string
  campoActivoActualizadoEn: string
}

// Un origen sin su fila (o una lectura que no se entiende): lo de fábrica.
export const ALTA_DE_FABRICA: AltaParaCrear = { acomodo: { estado: 'fabrica' }, campoActivo: null }

export const COLUMNAS_DEL_ALTA_DEL_ORIGEN =
  'origen_id, acomodo, acomodo_actualizado_en, campo_activo, campo_activo_actualizado_en'

const esquemaDeLaFila = z.object({
  origen_id: z.string(),
  acomodo: z.unknown(),
  // La versión viaja como el texto de la base (docs/LECCIONES.md): se devuelve tal cual al guardar.
  acomodo_actualizado_en: z.string(),
  campo_activo: z.string().nullable(),
  campo_activo_actualizado_en: z.string(),
})

// La fila leída con tolerancia: un acomodo que no tiene la forma o no pasa la validación es ilegible; una fila que no se entiende, nula.
export function altaDelOrigenDesde(crudo: unknown): AltaDelOrigen | null {
  const fila = esquemaDeLaFila.safeParse(crudo)
  if (!fila.success) return null
  return {
    origenId: fila.data.origen_id,
    acomodo: acomodoDesde(fila.data.acomodo, OBLIGATORIOS_DEL_ALTA_DE_VEHICULO),
    acomodoActualizadoEn: fila.data.acomodo_actualizado_en,
    campoActivo: fila.data.campo_activo,
    campoActivoActualizadoEn: fila.data.campo_activo_actualizado_en,
  }
}

// Un rechazo con la parte que lo causó (`acomodo`, `campoActivo`), si la base la nombró en el `hint`.
export type FalloDelAlta = { ok: false; error: ErrorApp; campo?: 'acomodo' | 'campoActivo' }
type Version = Promise<{ ok: true; data: { actualizadoEn: string } } | FalloDelAlta>

export type EscritorDelAltaPorOrigen = {
  // Nulo: vuelve el de fábrica.
  guardarAcomodo: (pedido: {
    origenId: string
    acomodo: AcomodoDelAlta | null
    actualizadoEnEsperado: string
  }) => Version
  // Nulo: vuelve el de fábrica.
  guardarCampoActivo: (pedido: {
    origenId: string
    campoActivo: string | null
    actualizadoEnEsperado: string
  }) => Version
}
