// Los enlaces por alta de un origen (docs/GLOSARIO.md › «Enlaces por alta»), fijados por la base como preparación de un e2e: la memoria del alta
// arranca vacía en cada página nueva, así que se fija antes del `goto`.
import { literal, sql } from './sql'

export function fijarEnlacesPorAlta(origenId: string, enlaces: number): void {
  sql(
    `update public.vehiculos_alta_por_origen set enlaces_por_alta = ${String(enlaces)} where origen_id = ${literal(origenId)}::uuid`,
  )
}

export function enlacesPorAltaDe(origenId: string): string {
  return sql(
    `select enlaces_por_alta from public.vehiculos_alta_por_origen where origen_id = ${literal(origenId)}::uuid`,
  )
}
