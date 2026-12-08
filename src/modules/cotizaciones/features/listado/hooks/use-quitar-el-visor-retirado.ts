'use client'

import { parseAsString, useQueryStates } from 'nuqs'
import { useEffect } from 'react'
import { CLAVE_DEL_VISOR } from '@/shared/ui/visor-de-imagenes'
import { esVisorRetirado } from '../../../entities/listado/visor-retirado'

const CLAVES = { [CLAVE_DEL_VISOR]: parseAsString, foto: parseAsString }

// Quita de la URL (sin sumar al historial) el `?visor=` que ya no abre nada, con su `?foto=`.
export function useQuitarElVisorRetirado() {
  const [valores, escribir] = useQueryStates(CLAVES, { history: 'replace' })
  const retirado = esVisorRetirado(valores[CLAVE_DEL_VISOR] ?? null)
  useEffect(() => {
    if (retirado) {
      void escribir({ [CLAVE_DEL_VISOR]: null, foto: null })
    }
  }, [retirado, escribir])
}
