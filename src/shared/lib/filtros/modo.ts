// El modo de los filtros de un listado (`?modo=`): «Filtrar» deja sólo los que cumplen (lo de siempre, sin nada en la URL) y «Ordenar» los pone
// primero y deja ver al resto debajo. Sólo lo lee un esquema `ordenable`; la búsqueda libre filtra en los dos.
import { z } from 'zod'
import type { DefFiltro, EsquemaDeFiltros, ValorDeFiltro, ValoresDeFiltros } from './esquema'

export const CLAVE_DE_MODO = 'modo'
export const MODOS_DE_FILTROS = ['filtrar', 'ordenar'] as const
export type ModoDeFiltros = (typeof MODOS_DE_FILTROS)[number]

// Uno desconocido, repetido o ausente filtra: nunca rompe la pantalla.
export const esquemaDelModo = z.enum(MODOS_DE_FILTROS).catch('filtrar')

export function leerModo(valor: unknown): ModoDeFiltros {
  return esquemaDelModo.parse(valor)
}

// Una opción que amplía la lista en vez de acotarla (`noOrdena`) no separa a los que cumplen de los que no.
function ordena(def: DefFiltro, valor: ValorDeFiltro): boolean {
  return !(
    def.tipo === 'eleccion' &&
    valor.tipo === 'eleccion' &&
    def.opciones.some((opcion) => opcion.valor === valor.valor && opcion.noOrdena === true)
  )
}

// Cuántos de los filtros puestos ordenan: el número del chip. La búsqueda no cuenta (filtra siempre); una elección en su valor por defecto, sólo si ese valor
// quita filas (`porDefectoOrdena`).
export function filtrosQueOrdenan(esquema: EsquemaDeFiltros, valores: ValoresDeFiltros): number {
  return esquema.filtros.filter((def) => {
    const valor = valores.porClave[def.clave]
    return valor === undefined
      ? def.tipo === 'eleccion' && def.porDefectoOrdena === true
      : ordena(def, valor)
  }).length
}

// Si la lista se lee en dos grupos: se eligió «Ordenar» y hay al menos un filtro que ordene. Sin ninguno, se lee como «Filtrar».
export function ordenaDeVerdad(esquema: EsquemaDeFiltros, valores: ValoresDeFiltros): boolean {
  return (
    esquema.ordenable === true &&
    valores.modo === 'ordenar' &&
    filtrosQueOrdenan(esquema, valores) > 0
  )
}
