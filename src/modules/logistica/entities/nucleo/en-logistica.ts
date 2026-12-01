import type { UnidadAbierta } from './unidad'

/**
 * Si la unidad está en logística (docs/GLOSARIO.md › «Teléfonos del cliente»): un vehículo, no una subasta no ganada, en una fase con
 * `es_logistica` del flujo de su origen (lo que hace que aparezca en la cadena; «Sin fase» no cuenta). Es una pista para no dibujar ni
 * pedir lo que no va a llegar: la autoridad es la base (`logistica_cliente_telefonos()`). Sin el flujo leído (`null`), no.
 */
export function estaEnLogistica(
  unidad: Pick<UnidadAbierta, 'tipo' | 'faseId' | 'situacion'>,
  fases: readonly { id: string; esLogistica: boolean }[] | null,
): boolean {
  if (unidad.tipo !== 'vehiculo' || unidad.faseId === null || unidad.situacion === 'no_ganada') {
    return false
  }
  return fases?.find((fase) => fase.id === unidad.faseId)?.esLogistica === true
}
