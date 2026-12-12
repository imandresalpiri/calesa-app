import { diasDeCalendario } from '@/shared/lib/fechas'

// Cuánto lleva un repuesto en su estado, dicho en días de calendario de la empresa («hoy», «hace 1 día», «hace 12 días»). Puro: `ahora` lo da el servidor, el reloj del navegador no cuenta.

/** Los días entre `desde` (un instante ISO) y `ahora`, nunca negativos. */
export function diasEnElEstado(desde: string, ahora: string, zona: string): number {
  return Math.max(0, diasDeCalendario(new Date(desde), new Date(ahora), zona))
}

export function haceCuantoEnElEstado(desde: string, ahora: string, zona: string): string {
  const dias = diasEnElEstado(desde, ahora, zona)
  if (dias === 0) return 'hoy'
  return dias === 1 ? 'hace 1 día' : `hace ${String(dias)} días`
}
