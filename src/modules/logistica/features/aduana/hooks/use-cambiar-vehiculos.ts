'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { enviarAccion } from '@/shared/lib/enviar-accion'
import { avisarError } from '@/shared/ui/toasts'
import { useConflictoHastaLaVersion } from '@/shared/ui/use-conflicto-hasta-la-version'
import { useEnLinea } from '@/shared/ui/use-en-linea'
import type { DeclaracionLeida } from '../../../entities/aduana/declaracion'
import type { CambiosDeVehiculos } from '../../../entities/aduana/escritura'
import { avisarCambioDeLaUnidad } from '../../nucleo/hooks/eventos-de-la-unidad'
import { ponerVehiculos } from '../actions/poner-vehiculos'

const MENSAJE_DE_VALIDACION = 'Revisa los vehículos elegidos.'
const SIN_RED = 'No pudimos llegar al servidor. Lo que elegiste sigue acá: vuelve a intentar.'

// La composición de una declaración (D5): cada cambio sale en **un solo envío** con la versión que se leyó (`declaracion_vehiculos_poner`). Un conflicto espera «Recargar».
export function useCambiarVehiculos(declaracion: DeclaracionLeida) {
  const router = useRouter()
  const enLinea = useEnLinea()
  const [aviso, setAviso] = useState<string | null>(null)
  const [conflicto, setConflicto] = useConflictoHastaLaVersion(declaracion.actualizadoEn)
  const [enCurso, setEnCurso] = useState(false)

  async function mandar(cambios: CambiosDeVehiculos, version: string) {
    const envio = await enviarAccion(
      ponerVehiculos({ declaracionId: declaracion.id, actualizadoEnEsperado: version, ...cambios }),
      MENSAJE_DE_VALIDACION,
    )
    if (envio.ok) {
      for (const id of [...cambios.agregar, ...cambios.quitar]) {
        avisarCambioDeLaUnidad(id)
      }
      router.refresh()
    }
    return envio
  }

  return {
    enLinea,
    enCurso,
    aviso,
    conflicto,
    // `alGuardar` recibe la versión que quedó: con ella se deshace.
    guardar: async (cambios: CambiosDeVehiculos, alGuardar: (version: string) => void) => {
      setAviso(null)
      setEnCurso(true)
      const envio = await mandar(cambios, declaracion.actualizadoEn)
      setEnCurso(false)
      if (envio.ok) {
        alGuardar(envio.data.actualizadoEn)
      } else if ('sinRed' in envio) {
        setAviso(SIN_RED)
      } else if (envio.error.codigo === 'conflicto') {
        setConflicto(envio.error.mensaje)
      } else {
        setAviso(envio.error.mensaje)
      }
    },
    // Desde el aviso, cuando quien lo mostró puede no estar ya en pantalla: lo que falle se dice en otro aviso.
    deshacer: async (cambios: CambiosDeVehiculos, version: string) => {
      const envio = await mandar(cambios, version)
      if (!envio.ok) {
        avisarError(envio.error)
      }
    },
    recargar: () => {
      router.refresh()
    },
  }
}
