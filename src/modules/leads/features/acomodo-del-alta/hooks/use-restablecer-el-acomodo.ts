'use client'

import { useState } from 'react'
import { enviarAccion } from '@/shared/lib/enviar-accion'
import type { ErrorApp } from '@/shared/lib/errores'
import { avisarError } from '@/shared/ui/toasts'
import { useApertura } from '@/shared/ui/use-apertura'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import { useRevisionAlAbrir } from '@/shared/ui/use-revision-al-abrir'
import { acomodoDeFabrica } from '../../../entities/acomodo-de-fabrica'
import { PANEL_RESTABLECER_ACOMODO } from '../../../entities/acomodo-del-alta'
import type { CampoDeLead } from '../../../entities/campo'
import { guardarAcomodoDelAlta } from '../actions/guardar-acomodo-del-alta'
import { MENSAJE_DE_VALIDACION, type GuardadoDelAcomodo } from './use-guardar-acomodo'

export const YA_ES_EL_DE_FABRICA = 'El acomodo ya es el de fábrica.'

// «Restablecer» el acomodo (vuelve el de fábrica: guarda nulo con la versión): pide confirmar, en la URL (`?panel=restablecer-acomodo`); ya en el de
// fábrica no abre (escrita a mano, se avisa y se limpia). Lo que la base rechaza, también un conflicto, se dice dentro del diálogo; sin red, en un aviso.
export function useRestablecerElAcomodo(
  guardado: GuardadoDelAcomodo,
  layout: readonly CampoDeLead[],
) {
  const [rechazo, setRechazo] = useState<ErrorApp | null>(null)
  const url = usePanelPorUrl(PANEL_RESTABLECER_ACOMODO)
  const apertura = useApertura(url.abierto)
  const motivo = guardado.estado === 'fabrica' ? YA_ES_EL_DE_FABRICA : null
  const rechazada = useRevisionAlAbrir(
    url.abierto ? String(apertura) : null,
    url.abierto ? motivo : null,
    url.cerrar,
  )

  async function confirmar() {
    setRechazo(null)
    const r = await guardado.mandar(() =>
      enviarAccion(
        guardarAcomodoDelAlta({ acomodo: null, actualizadoEnEsperado: guardado.version }),
        MENSAJE_DE_VALIDACION,
      ),
    )
    if (r === null) return
    if (!r.ok) {
      if ('sinRed' in r) avisarError(r.error)
      else setRechazo(r.error)
      return
    }
    url.cerrar()
    guardado.restablecido(r.data.actualizadoEn, acomodoDeFabrica(layout))
  }

  return {
    abierto: url.abierto && !rechazada,
    // Por qué «Restablecer» está apagado (ya es el de fábrica); nulo si se puede.
    motivo,
    abrir: () => {
      url.abrir()
    },
    cerrar: () => {
      setRechazo(null)
      url.cerrar()
    },
    confirmar,
    enCurso: guardado.enCurso,
    rechazo,
  }
}

export type RestablecerElAcomodo = ReturnType<typeof useRestablecerElAcomodo>
