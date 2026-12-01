import { z } from 'zod'
import { esquemaDelAcomodo } from '../../../entities/acomodo-del-alta'

// Lo que cruza al guardar el acomodo: la forma (la base valida topes, lugares y obligatorios con `_alta_acomodo_motivo()`) y la versión que se
// tenía en pantalla. Nulo: «Restablecer», vuelve el de fábrica.
export const esquemaGuardarAcomodo = z.object({
  acomodo: esquemaDelAcomodo.nullable(),
  actualizadoEnEsperado: z.string().min(1),
})

export type GuardarAcomodo = z.input<typeof esquemaGuardarAcomodo>
