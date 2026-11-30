'use client'

import { useState } from 'react'
import { enviarAccion } from '@/shared/lib/enviar-accion'
import type { VistaDeCompartir } from '@/shared/lib/vista-de-compartir'
import { avisarExito } from '@/shared/ui/toasts'
import { useEnvioConVersion } from '@/shared/ui/use-envio-con-version'
import { guardarVistaDeCompartir } from '../actions/guardar-vista-de-compartir'

const MENSAJE_DE_VALIDACION = 'Elige imagen, texto o PDF.'

type Opciones = {
  vista: VistaDeCompartir
  // La versión de la fila de ajustes (la comparten todas las tarjetas de Empresa): entra por props al abrir.
  actualizadoEn: string
  abierto: boolean
  alCerrar: () => void
}

// La vista por defecto de compartir en su modal: la elegida se guarda con la versión de la fila. Lo que la base rechaza vuelve junto a las
// opciones; un conflicto (`PT409`, con quién y cuándo) ofrece «Recargar» y lo elegido queda. Sin cambios, guardar cierra.
export function useModalDeVistaDeCompartir({ vista, actualizadoEn, abierto, alCerrar }: Opciones) {
  const [elegida, setElegida] = useState<VistaDeCompartir>(vista)
  const hayCambios = elegida !== vista
  const formulario = useEnvioConVersion({
    abierto,
    hayCambios,
    version: actualizadoEn,
    // Las tres opciones son las únicas que se pueden elegir: no hay nada que revisar antes de enviar.
    validar: () => null,
    pedir: async () => {
      if (!hayCambios) {
        return { ok: true, data: { actualizadoEn } }
      }
      return enviarAccion(
        guardarVistaDeCompartir({ vista: elegida, actualizadoEnEsperado: actualizadoEn }),
        MENSAJE_DE_VALIDACION,
      )
    },
    alGuardar: () => {
      if (hayCambios) avisarExito('Vista por defecto guardada.')
      alCerrar()
    },
    campoDelRechazo: (error) =>
      error.codigo === 'regla' || error.codigo === 'validacion' ? 'vista' : null,
  })
  return {
    elegida,
    elegir: (valor: VistaDeCompartir) => {
      setElegida(valor)
      formulario.quitarMotivo('vista')
    },
    motivo: formulario.errores['vista'] ?? null,
    formulario,
  }
}
