'use client'

import { parseAsString, useQueryStates } from 'nuqs'
import { useMemo } from 'react'
import { CLAVE_DE_CURSOR, CLAVE_DE_PANEL } from '@/shared/lib/filtros'
import { CLAVE_DE_BUSQUEDA, CLAVE_DE_LISTA } from '../claves'

// Elegir (o quitar, con null) el vehículo de la hoja de cotizar, desde su panel o desde el alta: escribe el vehículo y quita el panel, su
// pestaña, lo buscado y su página en una sola escritura de la URL, que va al servidor (la hoja se abre con el vehículo nuevo) y reemplaza la
// entrada: «atrás» no vuelve a abrir lo que se cerró. Por `nuqs` y no con el router: el panel lee su URL de `nuqs`, que no se entera de un
// `router.replace`.
export function useElegirVehiculo(claveDeLaUrl: string) {
  const parsers = useMemo(
    () =>
      Object.fromEntries(
        [CLAVE_DE_PANEL, CLAVE_DE_LISTA, CLAVE_DE_BUSQUEDA, CLAVE_DE_CURSOR, claveDeLaUrl].map(
          (clave) => [clave, parseAsString],
        ),
      ),
    [claveDeLaUrl],
  )
  const [, escribir] = useQueryStates(parsers)
  return (id: string | null) => {
    void escribir(
      {
        [CLAVE_DE_PANEL]: null,
        [CLAVE_DE_LISTA]: null,
        [CLAVE_DE_BUSQUEDA]: null,
        [CLAVE_DE_CURSOR]: null,
        [claveDeLaUrl]: id,
      },
      { history: 'replace', shallow: false },
    )
  }
}
