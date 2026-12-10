import { z } from 'zod'

// Quitar la final (glosario: «Quitar la final»): la base deshace lo que hizo marcarla, con un motivo, y dice qué hizo. Esto dice qué viaja, qué vuelve y qué causa
// trae un rechazo de `cotizacion_quitar_final()`; lo demás lo decide la base. Nada de React ni de Supabase.

export const MOTIVO_MAXIMO_DE_QUITAR = 500

// El texto de la base (22023, `hint` `motivo`).
export const MENSAJE_DEL_MOTIVO_DE_QUITAR =
  'Quitar la final pide un motivo de hasta 500 caracteres.'

// De 1 a 500 caracteres sin los espacios de los lados, como lo pide la base.
export const esquemaDelMotivoDeQuitar = z
  .string()
  .trim()
  .min(1, { error: MENSAJE_DEL_MOTIVO_DE_QUITAR })
  .max(MOTIVO_MAXIMO_DE_QUITAR, { error: MENSAJE_DEL_MOTIVO_DE_QUITAR })

// Lo que hizo quitarla: cuántas preventas del lote volvieron y cuántas siguen en la papelera (las que quien quita ve), el comprobante que anuló (o ninguno), la
// clase en que quedó el lead, si la final no tenía anotación (marcada antes de que existiera: no volvieron ni el lead ni la aprobada) y la versión nueva.
export type FinalQuitada = {
  restauradas: number
  noRestauradas: number
  comprobanteAnulado: { id: string; serie: string; numero: number } | null
  leadClase: string | null
  sinAnotacion: boolean
  actualizadoEn: string
}

// Por qué la base no la quitó, cuando es de la pantalla (22023, la causa en `hint`): ya no es la final (`no_es_final`) o el motivo (`motivo`).
export type CausaDeQuitar = 'no_es_final' | 'motivo'

const CAUSAS: readonly CausaDeQuitar[] = ['no_es_final', 'motivo']

// La causa de un rechazo de la base, o nula si no es uno de éstos (los demás traen su mensaje para la persona).
export function causaDeQuitar(error: {
  code?: string | null
  hint?: string | null
}): CausaDeQuitar | null {
  if (error.code !== '22023') {
    return null
  }
  return CAUSAS.find((causa) => causa === error.hint) ?? null
}
