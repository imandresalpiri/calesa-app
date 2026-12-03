'use client'

import { useEffect } from 'react'
import type { UnidadAbierta } from '../../../entities/nucleo/unidad'
import { useParaMover } from '../hooks/use-para-mover'
import { useCadenaDeLaPagina } from './cadena/proveedor-de-la-cadena'
import { QueFalta } from './que-falta'

// El hueco «Qué falta» del panel de la unidad (6.04): un renglón por cada fase a la que puede ir y, en un modal, lo que esa fase le pide y mover (`QueFalta`). Se relee al
// volver el foco a la ventana y cuando otro hueco avisa que cambió algo; sin realtime. En la página de la unidad el modal sigue además a la fase que se toca en la cadena, y
// el hueco le publica cada lectura al proveedor de la cadena (de ella salen los avisos de las tarjetas).
export function HuecoQueFalta({ unidad }: { unidad: UnidadAbierta }) {
  const paraMover = useParaMover(unidad)
  const cadena = useCadenaDeLaPagina()
  const publicar = cadena?.publicar
  const { lectura } = paraMover
  useEffect(() => {
    if (publicar && lectura.tipo === 'listo') publicar(lectura.dato)
  }, [publicar, lectura])
  return <QueFalta unidad={unidad} paraMover={paraMover} cadena={cadena} />
}
