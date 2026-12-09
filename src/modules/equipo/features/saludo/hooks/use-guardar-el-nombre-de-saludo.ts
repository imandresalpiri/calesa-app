'use client'

import { useAction } from 'next-safe-action/hooks'
import { useCallback } from 'react'
import { enviarAccion } from '@/shared/lib/enviar-accion'
import { avisar, avisarError } from '@/shared/ui/toasts'
import { CLAVE_DEL_NOMBRE_DE_SALUDO } from '../../../entities/saludo'
import { guardarPreferencia } from '../../perfil/actions/guardar-preferencia'

// Guarda `saludo.nombre` esperando la respuesta: verdadero si quedó. Sin red avisa que sale al volver.
export function useGuardarElNombreDeSaludo() {
  const { executeAsync } = useAction(guardarPreferencia)
  return useCallback(
    async (nombre: string | null): Promise<boolean> => {
      const envio = await enviarAccion(
        executeAsync({ clave: CLAVE_DEL_NOMBRE_DE_SALUDO, valor: nombre }),
        'No se pudo guardar tu nombre de saludo.',
      )
      if (envio.ok) {
        return true
      }
      if ('sinRed' in envio) {
        avisar('Sin conexión: tu nombre de saludo se guardará al volver.')
      } else {
        avisarError(envio.error)
      }
      return false
    },
    [executeAsync],
  )
}
