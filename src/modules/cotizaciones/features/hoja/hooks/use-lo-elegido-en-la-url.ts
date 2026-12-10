'use client'

import { parseAsString, useQueryStates } from 'nuqs'
import { useCallback } from 'react'
import { CLAVE_DE_LEAD, CLAVE_DE_VEHICULO } from '../../../entities/ruta-de-la-hoja'

const CLAVES = { [CLAVE_DE_VEHICULO]: parseAsString, [CLAVE_DE_LEAD]: parseAsString }

// El vehículo y el cliente elegidos para cambiar los de una guardada viven en `?vehiculo=` (T315) y `?lead=`: los escriben sus paneles con `nuqs`, así que soltarlos
// también va por `nuqs` (nunca con el router: los paneles no se enterarían). `soltar` reemplaza la entrada y dice si había alguno: tras guardar, sin ir al servidor
// (`shallow`: la versión nueva ya llegó con ellos); al recargar, yendo (la página vuelve sin ellos).
export function useSoltarLoElegido(): (opciones: { shallow: boolean }) => boolean {
  const [elegido, escribir] = useQueryStates(CLAVES)
  const hay = Object.values(elegido).some((valor) => valor !== null)
  return useCallback(
    ({ shallow }) => {
      if (!hay) {
        return false
      }
      void escribir(null, { history: 'replace', shallow })
      return true
    },
    [hay, escribir],
  )
}
