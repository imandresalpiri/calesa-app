'use client'

import { useEffect, useEffectEvent, useState } from 'react'
import { fallo, type Resultado } from '@/shared/lib/errores'

export type EstadoDeLaBusqueda = 'inactiva' | 'leyendo' | 'lista' | 'error'

type Leida<T> = { clave: string; datos: T | null; error: boolean }

const SIN_RED = 'No pudimos llegar al servidor.'

// La lectura de una búsqueda en un bloque, desde el navegador: una por término (y por `version`, que cambia cuando lo del bloque cambió y
// hay que volver a buscar). Sólo cuenta la última: una respuesta de un término viejo, de otro intento o de un componente que ya no está se
// descarta. Mientras lee, lo anterior queda en `datos` (se dibuja atenuado: el bloque no salta); la primera vez, `datos` es nulo (el
// esqueleto). Un fallo deja el término y ofrece `reintentar`.
export function useLecturaDeLaBusqueda<T>(
  termino: string | null,
  leer: (termino: string) => Promise<Resultado<T>>,
  version = '',
) {
  const [leida, setLeida] = useState<Leida<T> | null>(null)
  const [intento, setIntento] = useState(0)
  const pedir = useEffectEvent(leer)
  const clave = `${termino ?? ''}|${version}|${String(intento)}`

  useEffect(() => {
    if (termino === null) {
      return
    }
    let vigente = true
    void pedir(termino)
      .catch((): Resultado<T> => fallo('inesperado', SIN_RED))
      .then((resultado) => {
        if (!vigente) {
          return
        }
        setLeida((antes) =>
          resultado.ok
            ? { clave, datos: resultado.data, error: false }
            : { clave, datos: antes?.datos ?? null, error: true },
        )
      })
    return () => {
      vigente = false
    }
  }, [termino, clave])

  const estado: EstadoDeLaBusqueda =
    termino === null
      ? 'inactiva'
      : leida?.clave !== clave
        ? 'leyendo'
        : leida.error
          ? 'error'
          : 'lista'
  return {
    estado,
    datos: termino === null ? null : (leida?.datos ?? null),
    reintentar: () => {
      setIntento((n) => n + 1)
    },
  }
}
