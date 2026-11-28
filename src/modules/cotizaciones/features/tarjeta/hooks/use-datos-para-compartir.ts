'use client'

import { useState } from 'react'
import { esquemaDelArteParaCompartir } from '@/modules/artes/client'
import {
  pedirElArteParaCompartir,
  pedirLosDatos,
} from '../../../areas/tarjeta/composicion-compartir.client'
import { useParteDeCompartir } from './use-parte-de-compartir'

// Las dos lecturas de una apertura de «Compartir la cotización», en paralelo: los datos de la cotización con su situación (`…/compartir`) y lo
// de artes (`…/compartir/arte`: los datos del arte, el texto base y las plantillas de arte). `lectura` cuenta las veces que se leyeron: tras
// «Actualizar datos del vehículo», `releer()` las pide otra vez y lo que se arma con ellas (la imagen, el texto, los avisos) se rearma.
export function useDatosParaCompartir(id: string, activo: boolean) {
  const [lectura, setLectura] = useState(0)
  const clave = activo ? `${id}:${String(lectura)}` : null
  const datos = useParteDeCompartir((senal) => pedirLosDatos(id, senal), clave)
  const arte = useParteDeCompartir(
    (senal) => pedirElArteParaCompartir(id, esquemaDelArteParaCompartir, senal),
    clave,
  )
  return {
    datos,
    arte,
    lectura,
    releer: () => {
      setLectura((n) => n + 1)
    },
  }
}
