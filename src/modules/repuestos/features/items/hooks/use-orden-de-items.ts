'use client'

import { parseAsString, useQueryState } from 'nuqs'
import { useCallback } from 'react'
import {
  CLAVE_DEL_ORDEN,
  ORDEN_POR_DEFECTO,
  leerOrdenDeItems,
  type OrdenDeItems,
} from '../../../entities/items/orden'

// El orden de los repuestos de un proyecto en la URL (`?orden=sin_moverse`): se aplica en el navegador sobre lo que la hoja ya leyó, así que no vuelve a leer la página. El de siempre no se escribe.
export function useOrdenDeItems() {
  const [valor, escribir] = useQueryState(
    CLAVE_DEL_ORDEN,
    parseAsString.withOptions({ shallow: true, history: 'replace' }),
  )
  const cambiar = useCallback(
    (orden: OrdenDeItems) => {
      void escribir(orden === ORDEN_POR_DEFECTO ? null : orden)
    },
    [escribir],
  )
  return { orden: leerOrdenDeItems(valor), cambiar }
}
