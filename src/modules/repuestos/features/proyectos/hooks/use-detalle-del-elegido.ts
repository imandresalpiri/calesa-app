'use client'

import { useEffect, useState } from 'react'
import type { Resultado } from '@/shared/lib/errores'

// Lo que la tarjeta de lo elegido muestra además de su nombre. Lo elegido de una lista ya se sabe (`recordar`); lo que llega puesto (la URL, el borrador, el
// lead del vehículo, el recién creado) se lee por su id. Si no se puede leer queda el nombre y `reintentar`; la base revisa todo al crear.
export function useDetalleDelElegido<T extends { id: string }>(
  id: string,
  // Estable. Nunca lanza.
  leerUno: (id: string) => Promise<Resultado<T | null>>,
) {
  const [conocido, setConocido] = useState<{ id: string; detalle: T | null } | null>(null)
  // De qué id falló la lectura: no se vuelve a pedir hasta que se reintente.
  const [fallo, setFallo] = useState<string | null>(null)
  const sabido = conocido?.id === id
  const fallido = !sabido && fallo === id
  useEffect(() => {
    if (id === '' || sabido || fallido) {
      return
    }
    let vigente = true
    void leerUno(id).then((leido) => {
      if (!vigente) {
        return
      }
      if (leido.ok) {
        setConocido({ id, detalle: leido.data })
      } else {
        setFallo(id)
      }
    })
    return () => {
      vigente = false
    }
  }, [id, sabido, fallido, leerUno])
  return {
    detalle: sabido ? conocido.detalle : null,
    // Nulo si no falló.
    reintentar: fallido
      ? () => {
          setFallo(null)
        }
      : null,
    recordar: (fila: T) => {
      setConocido({ id: fila.id, detalle: fila })
    },
  }
}
