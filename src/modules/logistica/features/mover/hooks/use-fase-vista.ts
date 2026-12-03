'use client'

import { parseAsString, useQueryState } from 'nuqs'
import { useCallback } from 'react'
import { abrirConVuelta, useVueltaDelFoco } from '@/shared/ui/vuelta-del-foco'
import { CLAVE_DE_FASE_VISTA } from '../../../entities/mover/fase-vista'

const PARSER = parseAsString.withOptions({ shallow: true })

// La fase que se mira en la cadena de la unidad (`?fase_vista=<clave del nodo>`), en su modal: recargar la conserva. Abrir suma al historial («atrás» lo cierra) y cerrar lo
// reemplaza; no va al servidor. `null` = la actual (ningún modal).
export function useFaseVista(): [string | null, (clave: string | null) => void] {
  const [clave, escribir] = useQueryState(CLAVE_DE_FASE_VISTA, PARSER)
  useVueltaDelFoco(CLAVE_DE_FASE_VISTA, clave !== null)
  const elegir = useCallback(
    (nueva: string | null) => {
      if (nueva === null) {
        void escribir(null)
        return
      }
      abrirConVuelta(
        CLAVE_DE_FASE_VISTA,
        () => escribir(nueva, { history: 'push' }),
        clave !== null,
      )
    },
    [escribir, clave],
  )
  return [clave, elegir]
}
