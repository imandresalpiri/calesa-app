'use client'

import { parseAsString, useQueryState } from 'nuqs'
import {
  CLAVE_DE_LA_PIEZA,
  piezaDesde,
  textoDeLaPieza,
  type PiezaDelAcomodo,
} from '../../../entities/acomodo-del-alta'

// La pieza elegida del editor del acomodo (una tarjeta o un control), en `?pieza=` (recargar la conserva). Elegir reemplaza la entrada del historial y
// no mueve el scroll; un texto que no es una pieza no elige nada.
export function usePiezaDelAcomodo() {
  const [texto, poner] = useQueryState(
    CLAVE_DE_LA_PIEZA,
    parseAsString.withOptions({ history: 'replace', scroll: false }),
  )
  return {
    pieza: piezaDesde(texto),
    elegir: (pieza: PiezaDelAcomodo | null) => {
      void poner(pieza === null ? null : textoDeLaPieza(pieza))
    },
  }
}
