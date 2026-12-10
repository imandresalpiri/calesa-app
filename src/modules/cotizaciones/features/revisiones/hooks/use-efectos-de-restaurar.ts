'use client'

import { useEffect, useState } from 'react'
import { fallo, type ErrorApp, type Resultado } from '@/shared/lib/errores'
import { useApertura } from '@/shared/ui/use-apertura'
import { leerEfectosDeRestaurar } from '../../../composicion-revisiones.client'
import type { EfectosDeRestaurar } from '../../../entities/restaurar-revision'

const NO_SE_LEYO = 'No pudimos leer qué cambiaría. Revisa tu conexión y vuelve a intentarlo.'

type Leida = { clave: string; resultado: Resultado<EfectosDeRestaurar> }

// Lo que cambiaría, leído en cada apertura de la confirmación.
export function useEfectosDeRestaurar(abierto: boolean, cotizacionId: string, revision: number) {
  const apertura = useApertura(abierto)
  const [intento, setIntento] = useState(0)
  const clave = `${cotizacionId}|${String(revision)}|${String(apertura)}|${String(intento)}`
  const [leida, setLeida] = useState<Leida | null>(null)

  useEffect(() => {
    if (!abierto) {
      return
    }
    let vigente = true
    leerEfectosDeRestaurar(cotizacionId, revision)
      .catch(() => fallo('inesperado', NO_SE_LEYO))
      .then((resultado) => {
        if (vigente) {
          setLeida({ clave, resultado })
        }
      })
      .catch(() => undefined)
    return () => {
      vigente = false
    }
  }, [abierto, clave, cotizacionId, revision])

  const mia = leida?.clave === clave ? leida.resultado : null
  const error: ErrorApp | null = mia !== null && !mia.ok ? mia.error : null
  return {
    efectos: mia?.ok === true ? mia.data : null,
    error,
    reintentar: () => {
      setIntento((n) => n + 1)
    },
  }
}
