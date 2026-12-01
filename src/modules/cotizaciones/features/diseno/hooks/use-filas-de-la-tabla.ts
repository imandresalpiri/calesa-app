'use client'

import { useLecturaAlMontar } from '@/shared/ui/use-lectura-al-montar'
import { leerFilasDeLaTablaEnElNavegador } from '../../../areas/diseno/composicion.client'

// Las filas de la tabla del catálogo de un bloque, para elegir las que esconde en el Live: se leen al montar el bloque (otra tabla, otra lectura).
export function useFilasDeLaTabla(tablaId: string) {
  return useLecturaAlMontar(() => leerFilasDeLaTablaEnElNavegador(tablaId), tablaId)
}
