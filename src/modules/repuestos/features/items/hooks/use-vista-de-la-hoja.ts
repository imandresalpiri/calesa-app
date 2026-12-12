import { useMemo } from 'react'
import { filtrarItems, opcionesDelFiltro } from '../../../entities/items/filtro'
import type { FilaDeLaHoja } from '../../../entities/items/hoja'
import { ordenarItems } from '../../../entities/items/orden'
import { pastillasDeEstado } from '../../../entities/items/pastillas'
import type { PropsDeLaHoja } from '../components/props-de-la-hoja'
import { useFiltroDeItems } from './use-filtro-de-items'
import { useOrdenDeItems } from './use-orden-de-items'

// Lo que se ve de la hoja con la búsqueda, los filtros y el orden de la URL: las filas que pasan, las pastillas de estado y las opciones de cada ficha (O(n) sobre ≤ 200).
export function useVistaDeLaHoja(
  filas: readonly FilaDeLaHoja[],
  props: Pick<PropsDeLaHoja, 'catalogos' | 'ordenDeLasFases' | 'hayMas'>,
) {
  const filtroDeUrl = useFiltroDeItems()
  const { filtro } = filtroDeUrl
  const { orden, cambiar: cambiarOrden } = useOrdenDeItems()
  const { catalogos, ordenDeLasFases, hayMas } = props
  const visibles = useMemo(
    () => ordenarItems(filtrarItems(filas, filtro, catalogos), orden, ordenDeLasFases),
    [filas, filtro, catalogos, orden, ordenDeLasFases],
  )
  const pastillas = useMemo(
    () => pastillasDeEstado(filas, ordenDeLasFases, hayMas),
    [filas, ordenDeLasFases, hayMas],
  )
  const opciones = useMemo(
    () => opcionesDelFiltro(filas, catalogos, filtro, ordenDeLasFases),
    [filas, catalogos, filtro, ordenDeLasFases],
  )
  return { filtroDeUrl, filtro, orden, cambiarOrden, visibles, pastillas, opciones }
}
