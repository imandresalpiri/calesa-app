import type { LeadCreado } from '../../../entities/lead-creado'

// Lo que el alta sabe del lead que acaba de guardar, para dibujar «Lead creado» sin volver a leerlo: vive lo que viva la pestaña. Tras
// recargar con `?panel=lead-creado&para=<id>` no está y el modal lo lee (`leerLeadCreado`).
const guardados = new Map<string, LeadCreado>()

export function recordarLeadCreado(lead: LeadCreado): void {
  guardados.set(lead.id, lead)
}

export function leadCreadoEnMemoria(id: string): LeadCreado | null {
  return guardados.get(id) ?? null
}
