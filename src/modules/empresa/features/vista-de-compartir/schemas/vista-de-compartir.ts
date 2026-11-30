import { z } from 'zod'
import { VISTAS_DE_COMPARTIR } from '@/shared/lib/vista-de-compartir'

// Lo mismo que rechaza la base (22023, hint vista), dicho antes de llegar a ella.
export const esquemaGuardarVistaDeCompartir = z.object({
  vista: z.enum(VISTAS_DE_COMPARTIR, { error: 'Elige imagen, texto o PDF.' }),
  // El `actualizado_en` que tenía en pantalla quien edita: detecta un cambio ajeno.
  actualizadoEnEsperado: z.string().min(1),
})

export type EntradaDeGuardarVistaDeCompartir = z.input<typeof esquemaGuardarVistaDeCompartir>
