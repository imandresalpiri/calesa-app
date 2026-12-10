import { z } from 'zod'

// Marcar final una cotización (4.25-2): su id, sin versión esperada (P1 a), y el lead o el vehículo que le faltan (opcionales: la base dice si faltan).
export const esquemaMarcarFinal = z.object({
  id: z.guid(),
  leadId: z.guid().optional(),
  vehiculoId: z.guid().optional(),
})
