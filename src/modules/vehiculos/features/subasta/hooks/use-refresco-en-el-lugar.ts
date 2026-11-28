'use client'

import { useState } from 'react'
import { avisarExito } from '@/shared/ui/toasts'
import {
  resumenDelRefresco,
  useRefrescoDeSubasta,
  type ResultadoDelRefresco,
} from './use-refresco-de-subasta'

export type FaseDelRefresco =
  | { tipo: 'reposo' }
  // Consultar a apibara gasta cuota: se pide un toque antes.
  | { tipo: 'confirmando' }
  | { tipo: 'consultando' }
  | { tipo: 'fallo'; fallo: Extract<ResultadoDelRefresco, { ok: false }> }
  // Se consultó y escribió: quien lo monta vuelve a leer lo que muestra.
  | { tipo: 'consultada' }

// Con qué se refresca un vehículo en el lugar: el vehículo, su origen, la entrada (enlace, lote o VIN), la versión que se ve y si quien mira
// puede ir a Integraciones.
export type EntradaDelRefresco = {
  vehiculoId: string
  origenId: string
  entrada: string
  actualizadoEn: string
  puedeConfigurar: boolean
}

// Un refresco de apibara con sus pasos en el mismo lugar: pedir el toque, consultar y decir cómo terminó. Al escribir (o con un conflicto:
// otra persona editó el vehículo y hay que leer su versión) avisa `alTerminar` para que quien lo monta vuelva a leer.
export function useRefrescoEnElLugar(datos: EntradaDelRefresco, alTerminar: () => void) {
  const [fase, setFase] = useState<FaseDelRefresco>({ tipo: 'reposo' })
  const { consultar } = useRefrescoDeSubasta(datos)

  async function consultarAhora(): Promise<void> {
    setFase({ tipo: 'consultando' })
    const resultado = await consultar()
    if (resultado === null) {
      return
    }
    if (resultado.ok) {
      avisarExito(resumenDelRefresco(resultado.actualizados, resultado.conservados))
      setFase({ tipo: 'consultada' })
    } else {
      setFase({ tipo: 'fallo', fallo: resultado })
    }
    if (resultado.ok || resultado.conflicto) {
      alTerminar()
    }
  }

  return {
    fase,
    pedir: () => {
      setFase({ tipo: 'confirmando' })
    },
    cancelar: () => {
      setFase({ tipo: 'reposo' })
    },
    consultar: consultarAhora,
  }
}
