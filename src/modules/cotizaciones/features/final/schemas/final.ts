import { z } from 'zod'
import { esquemaDelMotivoDeQuitar } from '../../../entities/final/quitar'

// Marcar final una cotización (4.25-2): su id, sin versión esperada (P1 a), y el lead o el vehículo que le faltan (opcionales: la base dice si faltan).
export const esquemaMarcarFinal = z.object({
  id: z.guid(),
  leadId: z.guid().optional(),
  vehiculoId: z.guid().optional(),
})

// Quitar la final: su id, la versión que se ve (el `actualizado_en` de la base, tal cual: nunca por `Date`) y el motivo (de 1 a 500).
export const esquemaQuitarFinal = z.object({
  id: z.guid(),
  actualizadoEnEsperado: z.string().min(10).max(64),
  motivo: esquemaDelMotivoDeQuitar,
})
