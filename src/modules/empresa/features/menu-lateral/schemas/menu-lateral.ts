import { z } from 'zod'
import { MOSTRAR_EN_EL_MENU } from '@/shared/lib/marca-del-menu'

// Lo mismo que rechaza la base (22023, hint logo o mostrar), dicho antes de llegar a ella.
export const esquemaGuardarMenuLateral = z.object({
  // Nulo es el Principal; si no, `'oscuro'` o el id de una variante propia.
  logo: z.union([z.literal('oscuro'), z.guid()], { error: 'Ese logo no es válido.' }).nullable(),
  mostrar: z.enum(MOSTRAR_EN_EL_MENU, { error: 'Elige qué se ve en el menú lateral.' }),
  // El `actualizado_en` que tenía en pantalla quien edita: detecta un cambio ajeno.
  actualizadoEnEsperado: z.string().min(1),
})

export type EntradaDeGuardarMenuLateral = z.input<typeof esquemaGuardarMenuLateral>
