import type { ClaveDeNuevo } from '@/shared/lib/claves-de-nuevo'
import {
  seOcultaEnElLive,
  type AreaDelLive,
  type EstadoDelLive,
} from '@/modules/equipo/shell.client'
import { CATALOGO_DE_NUEVO } from './catalogo'

// La acción rápida (docs/GLOSARIO.md › «Acción rápida»): la efectiva es `accionRapidaEfectiva` (`@/shared/lib/claves-de-nuevo`).
// El área del Modo Live de lo que cada acción lleva a ver o hacer (la misma que la de su pantalla en `navegacion.ts`).
const AREA_DEL_LIVE: Record<ClaveDeNuevo, AreaDelLive> = {
  lead: 'clientes',
  vehiculo: 'vehiculos',
  'vehiculo-al-cotizar': 'cotizaciones',
  cotizacion: 'cotizaciones',
  proyecto: 'repuestos.estadisticas',
  seguimiento: 'clientes',
  recordatorio: 'clientes',
  evento: 'siempre-oculto',
  tarea: 'siempre-oculto',
}

// Las acciones que el Modo Live esconde (ninguna con el Live apagado): si la efectiva es una de ellas, el botón no se dibuja.
export function accionesOcultasEnElLive(live: EstadoDelLive): ClaveDeNuevo[] {
  const claves = Object.keys(AREA_DEL_LIVE) as ClaveDeNuevo[]
  return claves.filter((clave) => seOcultaEnElLive(live, AREA_DEL_LIVE[clave]))
}

// Lo que se lee en el botón y en `/perfil`.
export function rotuloDeLaAccionRapida(clave: ClaveDeNuevo): string {
  return CATALOGO_DE_NUEVO[clave].accionRapida
}
