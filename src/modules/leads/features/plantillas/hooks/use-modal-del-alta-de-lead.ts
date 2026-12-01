'use client'

import { useState } from 'react'
import { CAMPO_ACTIVO_DE_FABRICA } from '@/shared/lib/campo-activo-del-alta'
import { enviarAccion } from '@/shared/lib/enviar-accion'
import { avisarExito } from '@/shared/ui/toasts'
import { useEnvioConVersion } from '@/shared/ui/use-envio-con-version'
import type { AjustesDeLeads } from '../../../entities/ajustes-de-leads'
import type { OpcionDelCampoActivo } from '../../../entities/campo-activo-del-alta'
import { olvidarDatosDelAlta } from '../../../composicion.client'
import { MENSAJE_DE_VALIDACION } from '../../ficha/resultado'
import { guardarAltaDeLead } from '../actions/guardar-alta-de-lead'

type Opciones = {
  alta: AjustesDeLeads['alta']
  opciones: readonly OpcionDelCampoActivo[]
  abierto: boolean
  alCerrar: () => void
}

export const CAMPO_DEL_CAMPO_ACTIVO = 'campoActivo'

// El alta de lead en su modal: el campo que abre activo parte de lo guardado si sigue en el alta (si no, del teléfono principal, que es
// por donde abre hoy). Guardar manda la clave con la versión; un conflicto ofrece «Recargar» y lo elegido queda. Sin cambios, guardar cierra.
// Las otras pestañas lo toman cuando vence lo que el alta recuerda (un minuto).
export function useModalDelAltaDeLead({ alta, opciones, abierto, alCerrar }: Opciones) {
  const [guardado] = useState(() =>
    opciones.some((opcion) => opcion.valor === alta.campoActivo)
      ? alta.campoActivo
      : CAMPO_ACTIVO_DE_FABRICA,
  )
  const [campoActivo, setCampoActivo] = useState(guardado)
  // Contra lo guardado que sigue en el alta: una clave que ya no está no cuenta como cambio al abrir (cerrar no pregunta).
  const hayCambios = campoActivo !== guardado
  const formulario = useEnvioConVersion({
    abierto,
    hayCambios,
    version: alta.actualizadoEn,
    validar: () => null,
    pedir: async () => {
      if (!hayCambios) {
        return { ok: true, data: { actualizadoEn: alta.actualizadoEn } }
      }
      return enviarAccion(
        guardarAltaDeLead({ actualizadoEnEsperado: alta.actualizadoEn, campoActivo }),
        MENSAJE_DE_VALIDACION,
      )
    },
    alGuardar: () => {
      // El alta lee el campo al abrirse y lo recuerda un minuto: en esta pestaña ya abre en el nuevo.
      olvidarDatosDelAlta()
      avisarExito('Alta de lead guardada.')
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
