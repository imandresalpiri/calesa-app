import { z } from 'zod'

// Restaurar una revisión: la cotización, la revisión (un `bigint` de la base), la versión sobre la que se anunció (tal cual: nunca por `Date`) y el id del pedido,
// que hace que repetirlo no restaure dos veces.
export const esquemaRestaurarRevision = z.object({
  cotizacionId: z.guid(),
  revision: z.int().positive(),
  actualizadoEnEsperado: z.string().min(10).max(64),
  intento: z.guid(),
})
