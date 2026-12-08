'use client'

import { useState } from 'react'
import { enviarAccion } from '@/shared/lib/enviar-accion'
import { avisarExito } from '@/shared/ui/toasts'
import { useEnvioConVersion } from '@/shared/ui/use-envio-con-version'
import { olvidarAltaDelOrigen } from '../../../composicion.client'
import { leerEnlacesPorAlta } from '../../../entities/enlaces-por-alta'
import { MENSAJE_DE_VALIDACION } from '../../alta/resultado'
import { guardarEnlacesPorAlta } from '../actions/guardar-enlaces-por-alta'

export const CAMPO_DE_ENLACES_POR_ALTA = 'enlacesPorAlta'

type Opciones = {
  origenId: string
  guardado: number
  actualizadoEn: string
  abierto: boolean
  alCerrar: () => void
}

// Los enlaces por alta de un origen en su modal: parte de lo guardado; un número fuera de 1..20 se dice junto al campo sin enviar; guardar manda el
// número con la versión y un conflicto ofrece «Recargar» con lo escrito a la vista. Sin cambios, guardar cierra. Lo guardado lo toma el próximo alta
// de esta pestaña del navegador (`olvidarAltaDelOrigen()`); las otras, cuando vence lo que el alta recuerda (un minuto).
export function useModalDeEnlacesPorAlta({
  origenId,
  guardado,
  actualizadoEn,
  abierto,
  alCerrar,
}: Opciones) {
  const [texto, setTexto] = useState(String(guardado))
  const leido = leerEnlacesPorAlta(texto)
  const hayCambios = !leido.ok || leido.valor !== guardado
  const formulario = useEnvioConVersion({
    abierto,
    hayCambios,
    version: actualizadoEn,
    validar: () => (leido.ok ? null : { [CAMPO_DE_ENLACES_POR_ALTA]: leido.motivo }),
    pedir: async () => {
      if (!leido.ok || leido.valor === guardado) {
        return { ok: true, data: { actualizadoEn } }
      }
      return enviarAccion(
        guardarEnlacesPorAlta({
          origenId,
          enlacesPorAlta: leido.valor,
          actualizadoEnEsperado: actualizadoEn,
        }),
        MENSAJE_DE_VALIDACION,
      )
    },
    alGuardar: () => {
      olvidarAltaDelOrigen(origenId)
      avisarExito('Enlaces por alta guardados.')
      alCerrar()
    },
    campoDelRechazo: (error) =>
      error.codigo === 'regla' || error.codigo === 'validacion' ? CAMPO_DE_ENLACES_POR_ALTA : null,
  })
  return {
    texto,
    escribir: (valor: string) => {
      setTexto(valor)
      formulario.quitarMotivo(CAMPO_DE_ENLACES_POR_ALTA)
    },
    motivo: formulario.errores[CAMPO_DE_ENLACES_POR_ALTA] ?? null,
    formulario,
  }
}
