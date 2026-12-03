import { z } from 'zod'

// «Empezar con las fases de…»: el flujo que se empieza y el de donde se copia, cada uno con su origen (nulo: el de los proyectos sin vehículo). La action
// exige el permiso de los dos antes de escribir; la base vuelve a exigirlo, y que los dos sean de logística o los dos de repuestos.
export const esquemaCopiarFases = z.object({
  flujoId: z.guid(),
  origenId: z.guid().nullable(),
  desdeFlujoId: z.guid(),
  desdeOrigenId: z.guid().nullable(),
  actualizadoEnEsperado: z.string().min(1),
})

export type EntradaDeCopiarFases = z.infer<typeof esquemaCopiarFases>
