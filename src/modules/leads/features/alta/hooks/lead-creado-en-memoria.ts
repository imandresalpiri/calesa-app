import type { LeadCreado } from '../../../entities/lead-creado'

// Lo que el alta sabe del lead que acaba de guardar, para dibujar «Lead creado» sin volver a leerlo: vive lo que viva la pestaña. Tras
// recargar con `?panel=lead-creado&para=<id>` no está y el modal lo lee (`leerLeadCreado`).
const guardados = new Map<string, LeadCreado>()
// Los tomados del limbo: conservan su nombre (no el escrito), así que el modal lo lee de la base y los titula «Lead tomado».
const tomados = new Set<string>()

export function recordarLeadCreado(lead: LeadCreado): void {
  guardados.set(lead.id, lead)
}

export function leadCreadoEnMemoria(id: string): LeadCreado | null {
  return guardados.get(id) ?? null
}

export function recordarLeadTomado(id: string): void {
  tomados.add(id)
}

export function fueTomado(id: string): boolean {
  return tomados.has(id)
}
