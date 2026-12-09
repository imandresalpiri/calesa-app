'use client'

import type { UnidadAbierta } from '../../../entities/nucleo/unidad'
import { useParaMover } from '../hooks/use-para-mover'
import { PasoDelRepuesto } from './paso-del-repuesto'
import { QueFalta } from './que-falta'

// El hueco «Qué falta» de un ítem de repuesto: la misma lectura y el mismo modal que un vehículo, dibujados como el renglón «Paso» del panel del ítem. Sin cadena.
export function HuecoDelPaso({ unidad }: { unidad: UnidadAbierta }) {
  const paraMover = useParaMover(unidad)
  return <QueFalta unidad={unidad} paraMover={paraMover} cadena={null} Lista={PasoDelRepuesto} />
}
