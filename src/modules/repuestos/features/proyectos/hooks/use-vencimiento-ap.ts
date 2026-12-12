'use client'

import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'
import { z } from 'zod'
import { enviarAccion } from '@/shared/lib/enviar-accion'
import { avisarExito } from '@/shared/ui/toasts'
import { useEnvioConVersion } from '@/shared/ui/use-envio-con-version'
import {
  MENSAJE_DEL_VENCIMIENTO_AP,
  type VencimientoAp,
} from '../../../entities/proyectos/vencimiento-ap'
import { guardarVencimientoAp } from '../actions/guardar-vencimiento-ap'

type Args = {
  proyectoId: string
  // El día que hay (`AAAA-MM-DD`) y la versión del proyecto que se vio.
  apVenceEl: string | null
  actualizadoEn: string
  abierto: boolean
  alCerrar: () => void
}

export const CLAVE_DEL_VENCIMIENTO_AP = 'apVenceEl'
const MENSAJE_DE_VALIDACION = 'No se pudo guardar el vencimiento AP.'

// El formulario de «Vencimiento AP…» (`repuesto_proyecto_ap_guardar`): un día, o ninguno. Va con la versión del proyecto (`useEnvioConVersion`): un conflicto deja «Recargar»,
// que trae la de ahora y conserva lo escrito. «Quitar fecha» guarda el vacío de una vez. Al guardar se renueva la pantalla (la cabecera y la hoja leen el día de la base).
export function useVencimientoAp({
  proyectoId,
  apVenceEl,
  actualizadoEn,
  abierto,
  alCerrar,
}: Args) {
  const router = useRouter()
  const inicial = apVenceEl ?? ''
  const [valor, setValor] = useState(inicial)
  // «Quitar fecha» manda nulo en este mismo envío, sin esperar a que el campo se vacíe.
  const quitando = useRef(false)

  const envio = useEnvioConVersion<VencimientoAp>({
    abierto,
    hayCambios: valor !== inicial,
    version: actualizadoEn,
    validar: () =>
      valor === '' || z.iso.date().safeParse(valor).success
        ? null
        : { [CLAVE_DEL_VENCIMIENTO_AP]: MENSAJE_DEL_VENCIMIENTO_AP },
    pedir: () =>
      enviarAccion(
        guardarVencimientoAp({
          proyectoId,
          apVenceEl: quitando.current || valor === '' ? null : valor,
          actualizadoEn,
        }),
        MENSAJE_DE_VALIDACION,
      ),
    alGuardar: (guardado) => {
      avisarExito(
        guardado.apVenceEl === null ? 'Vencimiento AP quitado.' : 'Vencimiento AP guardado.',
      )
      router.refresh()
      alCerrar()
    },
  })

  return {
    ...envio,
    valor,
    escribir: (nuevo: string) => {
      setValor(nuevo)
      envio.quitarMotivo(CLAVE_DEL_VENCIMIENTO_AP)
    },
    quitar: () => {
      quitando.current = true
      setValor('')
      void envio.enviar().finally(() => {
        quitando.current = false
      })
    },
  }
}
