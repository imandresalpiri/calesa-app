'use client'

import { useState } from 'react'
import { esquemaDelArteParaCompartir } from '@/modules/artes/client'
import {
  pedirElArteParaCompartir,
  pedirLosDatos,
} from '../../../areas/tarjeta/composicion-compartir.client'
import { claveDeLaFuente, type FuenteDeCompartir } from '../../../entities/tarjeta/compartir/fuente'
import { useParteDeCompartir } from './use-parte-de-compartir'

// Las dos lecturas de una apertura de «Compartir la cotización» (o de un vehículo sin cotización; `fuente` nula: todavía no se sabe de cuál, no lee), en paralelo: los datos con su situación (`…/compartir`) y lo
// de artes (`…/compartir/arte`: los datos del arte, el texto base y las plantillas de arte). `lectura` cuenta las veces que se leyeron: tras
// «Actualizar datos del vehículo», `releer()` las pide otra vez y lo que se arma con ellas (la imagen, el texto, los avisos) se rearma.
export function useDatosParaCompartir(fuente: FuenteDeCompartir | null) {
  const [lectura, setLectura] = useState(0)
  const clave = fuente === null ? null : `${claveDeLaFuente(fuente)}:${String(lectura)}`
  const datos = useParteDeCompartir(
    (senal) =>
      fuente === null ? Promise.reject(new Error('sin fuente')) : pedirLosDatos(fuente, senal),
    clave,
  )
  const arte = useParteDeCompartir(
    (senal) =>
      fuente === null
        ? Promise.reject(new Error('sin fuente'))
        : pedirElArteParaCompartir(fuente, esquemaDelArteParaCompartir, senal),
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
