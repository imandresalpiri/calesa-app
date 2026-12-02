'use client'

import { useCallback, useEffect, useState } from 'react'
import { enviarAccion } from '@/shared/lib/enviar-accion'
import type { OrigenesDelPerfil } from '../../../entities/campo-activo-del-perfil'
import { leerOrigenesDelPerfil } from '../actions/leer-origenes-del-perfil'

const NO_SE_LEYERON = 'No se pudieron leer tus orígenes.'

export type LecturaDeOrigenes =
  { estado: 'cargando' } | { estado: 'error' } | ({ estado: 'listo' } & OrigenesDelPerfil)

// Los orígenes del modal, leídos al montarse (cada apertura) y con «Reintentar» si fallan. Una respuesta de antes de reintentar se descarta.
export function useOrigenesDelPerfil() {
  const [lectura, setLectura] = useState<LecturaDeOrigenes>({ estado: 'cargando' })
  const [intento, setIntento] = useState(0)
  useEffect(() => {
    let vigente = true
    void enviarAccion(leerOrigenesDelPerfil(), NO_SE_LEYERON).then((envio) => {
      if (vigente) {
        setLectura(envio.ok ? { estado: 'listo', ...envio.data } : { estado: 'error' })
      }
    })
    return () => {
      vigente = false
    }
  }, [intento])
  const reintentar = useCallback(() => {
    setLectura({ estado: 'cargando' })
    setIntento((antes) => antes + 1)
  }, [])
  return { lectura, reintentar }
}
