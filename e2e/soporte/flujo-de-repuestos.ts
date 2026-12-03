// Los flujos de repuestos del Supabase LOCAL: hay uno por origen y el «Sin vehículo» (los proyectos externos), así que un spec que busca una fase dice de
// cuál. La semilla trae las mismas fases en el «Sin vehículo» y en los tres orígenes de ejemplo; un origen de prueba nace apagado y sin fases.
import { literal, sql } from './sql'

// La condición de `flujos x` para el flujo de repuestos de un origen (por su id) o, con null, el «Sin vehículo».
export const esElFlujoDeRepuestos = (origenId: string | null, alias = 'fl') =>
  origenId === null
    ? `${alias}.ambito = 'repuestos' and ${alias}.origen_repuestos_id is null`
    : `${alias}.origen_repuestos_id = ${literal(origenId)}`

// El id de la fase con ese nombre en ese flujo.
export function faseDeRepuestosDe(origenId: string | null, nombre: string): string {
  return sql(
    `select f.id from public.fases f join public.flujos fl on fl.id = f.flujo_id
      where ${esElFlujoDeRepuestos(origenId)} and f.nombre = ${literal(nombre)}`,
  )
}

// Enciende repuestos en un origen de prueba y le copia las fases activas y las transiciones del «Sin vehículo» (sin sus requisitos).
export function encenderRepuestos(origenId: string): void {
  sql(`
    update public.origenes set usa_repuestos = true where id = ${literal(origenId)};
    with destino as (select id from public.flujos where origen_repuestos_id = ${literal(origenId)}),
    origen as (select f.* from public.fases f join public.flujos fl on fl.id = f.flujo_id where ${esElFlujoDeRepuestos(null)} and f.activa),
    nuevas as (
      insert into public.fases (flujo_id, nombre, color, orden, es_inicial, es_final, permite_contenedor, demora_dias)
      select d.id, o.nombre, o.color, o.orden, o.es_inicial, o.es_final, o.permite_contenedor, o.demora_dias from origen o, destino d
      returning id, flujo_id, nombre)
    insert into public.fases_transiciones (flujo_id, de_fase_id, a_fase_id, accion)
    select n.flujo_id, n.id, m.id, t.accion
      from public.fases_transiciones t
      join origen a on a.id = t.de_fase_id join origen b on b.id = t.a_fase_id
      join nuevas n on n.nombre = a.nombre join nuevas m on m.nombre = b.nombre`)
}
