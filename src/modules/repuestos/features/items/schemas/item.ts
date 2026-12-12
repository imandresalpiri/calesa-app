import { z } from 'zod'

// Lo que cruza al servidor al agregar un ítem desde «Agregar ítem» (8.09-2, C10) y al eliminarlo (C11). `id` lo genera el formulario en cada intento (idempotencia). Las reglas de la
// cantidad, el precio, la moneda, el tracking y los datos de la hoja «Pedidos» son de `cambioDeCelda`; la base vuelve a revisarlas.
export const esquemaCrearItem = z.object({
  id: z.guid(),
  proyectoId: z.guid(),
  descripcion: z.string().max(5000),
  cantidad: z.number().optional(),
  tipoPiezaId: z.guid().optional(),
  condicionId: z.guid().optional(),
  paisOrigenId: z.guid().optional(),
  modoTransporteId: z.guid().optional(),
  precioCliente: z.number().optional(),
  moneda: z.string().length(3).optional(),
  tracking: z.string().max(5000).optional(),
  pedidoEl: z.iso.date().optional(),
  tallerId: z.guid().optional(),
  bodegaId: z.guid().optional(),
  numeroDeOrden: z.string().max(5000).optional(),
})

export const esquemaEliminarItem = z.object({
  id: z.guid(),
  actualizadoEn: z.string().min(1).max(64),
})
