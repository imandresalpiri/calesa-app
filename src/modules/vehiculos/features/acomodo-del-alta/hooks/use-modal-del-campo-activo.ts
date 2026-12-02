'use client'

import { useState } from 'react'
import { enviarAccion } from '@/shared/lib/enviar-accion'
import { avisarExito } from '@/shared/ui/toasts'
import { useEnvioConVersion } from '@/shared/ui/use-envio-con-version'
import { olvidarAltaDelOrigen } from '../../../composicion.client'
import { MENSAJE_DE_VALIDACION } from '../../alta/resultado'
import { guardarCampoActivoDelOrigen } from '../actions/guardar-campo-activo-del-origen'
import { DE_FABRICA } from './de-fabrica'

export const CAMPO_DEL_CAMPO_ACTIVO = 'campoActivo'

type Opciones = {
  origenId: string
  // Lo guardado si sigue en el alta; si no, «De fábrica» (es por donde abre hoy).
  guardado: string
  actualizadoEn: string
  abierto: boolean
  alCerrar: () => void
}

// El campo que abre activo de un origen en su modal: parte de lo guardado; guardar manda la clave (o nulo) con la versión y un conflicto ofrece
// «Recargar» con lo elegido a la vista. Sin cambios, guardar cierra. Lo guardado lo toma el próximo alta de esta pestaña del navegador
// (`olvidarAltaDelOrigen()`); las otras, cuando vence lo que el alta recuerda (un minuto).
export function useModalDelCampoActivo({
  origenId,
  guardado,
  actualizadoEn,
  abierto,
  alCerrar,
}: Opciones) {
  const [campoActivo, setCampoActivo] = useState(guardado)
  const hayCambios = campoActivo !== guardado
  const formulario = useEnvioConVersion({
    abierto,
    hayCambios,
    version: actualizadoEn,
    validar: () => null,
    pedir: async () => {
      if (!hayCambios) {
        return { ok: true, data: { actualizadoEn } }
      }
      return enviarAccion(
        guardarCampoActivoDelOrigen({
          origenId,
          campoActivo: campoActivo === DE_FABRICA ? null : campoActivo,
          actualizadoEnEsperado: actualizadoEn,
        }),
        MENSAJE_DE_VALIDACION,
      )
    },
    alGuardar: () => {
      olvidarAltaDelOrigen(origenId)
      avisarExito('Campo que abre activo guardado.')
      alCerrar()
    },
    campoDelRechazo: (error) =>
      error.codigo === 'regla' || error.codigo === 'validacion' ? CAMPO_DEL_CAMPO_ACTIVO : null,
  })
  return {
    campoActivo,
    elegir: (valor: string) => {
      setCampoActivo(valor)
      formulario.quitarMotivo(CAMPO_DEL_CAMPO_ACTIVO)
    },
    motivo: formulario.errores[CAMPO_DEL_CAMPO_ACTIVO] ?? null,
    formulario,
  }
}
