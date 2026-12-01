'use client'

import { useAction } from 'next-safe-action/hooks'
import { useCallback } from 'react'
import type { ClaveDeNuevo } from '@/shared/lib/claves-de-nuevo'
import { enviarAccion } from '@/shared/lib/enviar-accion'
import { avisar, avisarError } from '@/shared/ui/toasts'
import { CLAVE_DE_LA_ACCION_RAPIDA, CLAVE_DEL_MENU_PLEGADO } from '../../../entities/preferencias'
import { guardarPreferencia } from '../actions/guardar-preferencia'

// Lo del menú lateral se guarda esperando la respuesta: el proveedor dice si no quedó y, sin red, reenvía el último valor al volver.
export function useGuardarLoDelMenu() {
  const { executeAsync } = useAction(guardarPreferencia)
  const guardarMenu = useCallback(
    async (plegado: boolean): Promise<boolean> => {
      const envio = await enviarAccion(
        executeAsync({ clave: CLAVE_DEL_MENU_PLEGADO, valor: plegado }),
        'No se pudo guardar tu preferencia.',
      )
      return envio.ok
    },
    [executeAsync],
  )
  const guardarAccionRapida = useCallback(
    async (clave: ClaveDeNuevo): Promise<boolean> => {
      const envio = await enviarAccion(
        executeAsync({ clave: CLAVE_DE_LA_ACCION_RAPIDA, valor: clave }),
        'No se pudo guardar tu acción rápida.',
      )
      if (envio.ok) {
        return true
      }
      if ('sinRed' in envio) {
        avisar('Sin conexión: tu acción rápida se guardará al volver.')
      } else {
        avisarError(envio.error)
      }
      return false
    },
    [executeAsync],
  )
  return { guardarMenu, guardarAccionRapida }
}
