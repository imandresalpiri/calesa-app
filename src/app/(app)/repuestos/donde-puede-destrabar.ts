import { origenesCon, type Permisos } from '@/shared/lib/permisos'
import type { PropsDelNuevoProyectoAbierto } from './nuevo-proyecto-abierto'

type Donde = ReturnType<typeof origenesCon>

const enUnoUOtro = (a: Donde, b: Donde): Donde =>
  a === 'todos' || b === 'todos' ? 'todos' : [...new Set([...a, ...b])]

function enLosDos(a: Donde, b: Donde): Donde {
  if (a === 'todos') return b
  return b === 'todos' ? a : a.filter((origenId) => b.includes(origenId))
}

// En qué orígenes quien mira puede destrabar «Nuevo proyecto» cuando el origen del vehículo no usa repuestos o su flujo no tiene fases: las dos salidas llevan a
// sus Fases › Repuestos, así que «Usa repuestos» (`origenes.gestionar`) pide además lo que abre esa pestaña (`configuracion/origenes/pestanas.ts`). La base vuelve a decidir.
export function dondePuedeDestrabar(
  permisos: Permisos,
): PropsDelNuevoProyectoAbierto['dondePuedeDestrabar'] {
  const flujo = origenesCon(permisos, 'flujos.configurar')
  const abreFases = enUnoUOtro(flujo, origenesCon(permisos, 'logistica.catalogos.gestionar'))
  return { usaRepuestos: enLosDos(origenesCon(permisos, 'origenes.gestionar'), abreFases), flujo }
}
