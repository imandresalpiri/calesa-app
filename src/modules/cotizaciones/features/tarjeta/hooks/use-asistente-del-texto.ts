'use client'

import { useAction } from 'next-safe-action/hooks'
import { useState } from 'react'
import { LARGO_MAXIMO_TEXTO_DEL_ASISTENTE } from '@/modules/empresa/client'
import type { ErrorApp } from '@/shared/lib/errores'
import { enviarAccion, type Envio } from '@/shared/lib/enviar-accion'
import {
  MOTIVO_SIN_RED,
  MOTIVO_SIN_TEXTO,
  MOTIVO_TEXTO_LARGO,
} from '../../../entities/tarjeta/compartir/motivos-del-boton'
import { generarTextoConElAsistente } from '../actions/asistente/generar-texto'
import { reescribirTextoConElAsistente } from '../actions/asistente/reescribir-texto'

const MENSAJE_DE_VALIDACION = 'Revisa el texto y la instrucción.'

type Entrada = {
  // Nula sin cotización: no hay asistente (se redacta sobre una cotización).
  cotizacionId: string | null
  // El texto completo (con su moneda, también con el Modo Live): es lo que el asistente recibe.
  texto: string | null
  escribir: (texto: string) => void
  enLinea: boolean
}

// Por qué no se puede pedir al asistente ahora (nulo: se puede). Sin configurar, lo dice el propio asistente, no este motivo.
function motivoDelPedido(texto: string | null, enLinea: boolean): string | null {
  if (!enLinea) return MOTIVO_SIN_RED
  if (texto === null || texto.trim() === '') return MOTIVO_SIN_TEXTO
  return texto.length > LARGO_MAXIMO_TEXTO_DEL_ASISTENTE ? MOTIVO_TEXTO_LARGO : null
}

// El asistente de IA del texto para compartir: un atajo (`generarTextoConElAsistente`) o una instrucción libre
// (`reescribirTextoConElAsistente`) sobre el texto completo; lo que vuelve reemplaza el texto de este envío (con el Modo Live se ve sin moneda).
// Un error deja el texto como estaba y se dice con sus acciones.
export function useAsistenteDelTexto({ cotizacionId, texto, escribir, enLinea }: Entrada) {
  const generar = useAction(generarTextoConElAsistente)
  const reescribir = useAction(reescribirTextoConElAsistente)
  const [error, setError] = useState<ErrorApp | null>(null)
  const redactando = generar.isExecuting || reescribir.isExecuting
  const motivo = redactando ? null : motivoDelPedido(texto, enLinea)

  function recibir(envio: Envio<{ texto: string }>): boolean {
    if (!envio.ok) {
      setError(envio.error)
      return false
    }
    setError(null)
    escribir(envio.data.texto)
    return true
  }

  return {
    redactando,
    motivo,
    error,
    conAtajo: async (atajoId: string) => {
      if (motivo !== null || redactando || texto === null || cotizacionId === null) return
      recibir(
        await enviarAccion(
          generar.executeAsync({ cotizacionId, atajoId, texto }),
          MENSAJE_DE_VALIDACION,
        ),
      )
    },
    conInstruccion: async (instruccion: string): Promise<boolean> => {
      if (motivo !== null || redactando || texto === null || cotizacionId === null) return false
      return recibir(
        await enviarAccion(
          reescribir.executeAsync({ cotizacionId, instruccion, texto }),
          MENSAJE_DE_VALIDACION,
        ),
      )
    },
  }
}
