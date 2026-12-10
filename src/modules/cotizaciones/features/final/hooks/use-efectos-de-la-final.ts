'use client'

import { useEffect, useState } from 'react'
import { fallo, type ErrorApp, type Resultado } from '@/shared/lib/errores'
import { useApertura } from '@/shared/ui/use-apertura'
import type { EfectosConNombres } from '../../../entities/final/efectos'
import { useAyudasDeLaFinal, type PedidoDeEfectos } from '../components/ayudas-de-la-final'

const NO_SE_LEYO = 'No pudimos leer qué pasaría. Revisa tu conexión y vuelve a intentarlo.'

type Leida = { grupo: string; clave: string; resultado: Resultado<EfectosConNombres> }

// Los efectos de la final mientras el diálogo está abierto: se leen en cada apertura y otra vez al elegir un lead o un vehículo. Mientras llega la relectura se sigue
// viendo la anterior (nada salta), con `leyendo` en verdadero: no se confirma sobre algo viejo.
export function useEfectosDeLaFinal(abierto: boolean, pedido: PedidoDeEfectos) {
  const { leerEfectos } = useAyudasDeLaFinal()
  const { id, leadId, vehiculoId } = pedido
  const apertura = useApertura(abierto)
  const [intento, setIntento] = useState(0)
  const grupo = `${id}|${String(apertura)}`
  const clave = `${grupo}|${leadId ?? ''}|${vehiculoId ?? ''}|${String(intento)}`
  const [leida, setLeida] = useState<Leida | null>(null)

  useEffect(() => {
    if (!abierto) {
      return
    }
    let vigente = true
    leerEfectos({
      id,
      ...(leadId === undefined ? {} : { leadId }),
      ...(vehiculoId === undefined ? {} : { vehiculoId }),
    })
      .catch(() => fallo('inesperado', NO_SE_LEYO))
      .then((resultado) => {
        if (vigente) {
          setLeida({ grupo, clave, resultado })
        }
      })
      .catch(() => undefined)
    return () => {
      vigente = false
    }
  }, [abierto, grupo, clave, id, leadId, vehiculoId, leerEfectos])

  const mia = leida?.grupo === grupo ? leida : null
  const alDia = mia?.clave === clave
  const error: ErrorApp | null = alDia && !mia.resultado.ok ? mia.resultado.error : null
  return {
    efectos: mia?.resultado.ok === true ? mia.resultado.data : null,
    error,
    leyendo: !alDia,
    reintentar: () => {
      setIntento((n) => n + 1)
    },
  }
}
