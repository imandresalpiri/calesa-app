// Las condiciones del listado en dos grupos, para leerlo con «Ordenar» (`?modo=ordenar`): el alcance quita siempre (la búsqueda, «Míos», los tachados ocultos) y los
// filtros sólo separan a los que cumplen del resto. El tramo «cumplen» son las condiciones de siempre, tal cual; el «resto» es el alcance y no cumplir algún filtro.
import type { CondicionDeFiltro, CondicionDeLead, CondicionSimpleDeLead } from './filtros'

export type TramoDeLeads = 'cumplen' | 'resto'

// «Míos» es alcance; la cartera que suma un campo privado con «todos» es parte de ese filtro (fuera de la cartera no se cumple).
function esDeFiltro(condicion: CondicionSimpleDeLead, soloMios: boolean): boolean {
  if (condicion.tipo === 'en_cartera') {
    return !soloMios
  }
  return condicion.tipo === 'tachado' ? condicion.valor : condicion.tipo !== 'busqueda'
}

export function gruposDeCondiciones(
  condiciones: readonly CondicionSimpleDeLead[],
  soloMios: boolean,
): { alcance: CondicionSimpleDeLead[]; filtros: CondicionDeFiltro[] } {
  return {
    alcance: condiciones.filter((condicion) => !esDeFiltro(condicion, soloMios)),
    filtros: condiciones.filter((condicion): condicion is CondicionDeFiltro =>
      esDeFiltro(condicion, soloMios),
    ),
  }
}

export function condicionesDelTramo(
  condiciones: readonly CondicionSimpleDeLead[],
  soloMios: boolean,
  tramo: TramoDeLeads,
): CondicionDeLead[] {
  if (tramo === 'cumplen') {
    return [...condiciones]
  }
  const { alcance, filtros } = gruposDeCondiciones(condiciones, soloMios)
  return [...alcance, { tipo: 'no_cumple', condiciones: filtros }]
}
