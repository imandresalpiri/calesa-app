'use client'

import { useAction } from 'next-safe-action/hooks'
import { useCallback, useState } from 'react'
import { guardarBloquesDeInicio } from '@/modules/equipo/client'
import { enviarAccion } from '@/shared/lib/enviar-accion'
import { useGuardarElUltimo } from '@/shared/ui/use-guardar-el-ultimo'
import type { PreferenciaDeInicio } from '../../../entities/disposicion-de-inicio'

type Cambio = { valor: PreferenciaDeInicio; dicho: string }

// Guarda al cambiar: lo elegido se ve al instante (`alElegir`), hay un solo guardado en vuelo y sin red sale al volver
// (`useGuardarElUltimo`). `fallo` dice por qué lo elegido todavía no quedó guardado; `aviso`, lo que oye el lector de pantalla.
export function useGuardarInicio(alElegir: (valor: PreferenciaDeInicio) => void) {
  const { executeAsync } = useAction(guardarBloquesDeInicio)
  const [fallo, fijarFallo] = useState<string | null>(null)
  const [aviso, fijarAviso] = useState('')

  const alGuardar = useCallback(
    async ({ valor, dicho }: Cambio) => {
      const envio = await enviarAccion(
        executeAsync({ valor: valor && [...valor] }),
        'No se pudo guardar tu Inicio.',
      )
      if (envio.ok) {
        fijarFallo(null)
        fijarAviso(dicho)
        return true
      }
      const sinConexion = 'sinRed' in envio && !navigator.onLine
      fijarFallo(sinConexion ? 'Sin conexión: se guardará al volver.' : envio.error.mensaje)
      return false
    },
    [executeAsync],
  )
  const { guardar } = useGuardarElUltimo(alGuardar)

  return {
    fallo,
    aviso,
    guardar(valor: PreferenciaDeInicio, dicho = 'Guardado') {
      alElegir(valor)
      fijarAviso('')
      guardar({ valor, dicho })
    },
  }
}
