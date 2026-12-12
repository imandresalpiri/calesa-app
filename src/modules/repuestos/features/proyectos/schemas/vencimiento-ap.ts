import { z } from 'zod'

// Lo que cruza al servidor al guardar el vencimiento AP de un proyecto: el día (`AAAA-MM-DD`, que existe; nulo lo vacía) y la versión del proyecto que se vio. La base vuelve a revisar
// la versión (`PT409`) y que el proyecto siga abierto.
export const esquemaGuardarVencimientoAp = z.strictObject({
  proyectoId: z.guid(),
  apVenceEl: z.iso.date().nullable(),
  actualizadoEn: z.string().min(1).max(64),
})
