'use client'

import { useEffect, useState } from 'react'
import type { Resultado } from '@/shared/lib/errores'

// Lo que la tarjeta de lo elegido muestra además de su nombre. Lo elegido de una lista ya se sabe (`recordar`); lo que llega puesto (la URL, el borrador, el
// lead del vehículo, el recién creado) se lee por su id. Si no se puede leer queda sólo el nombre: la base revisa todo al crear.
export function useDetalleDelElegido<T extends { id: string }>(
  id: string,
  // Estable. Nunca lanza.
  leerUno: (id: string) => Promise<Resultado<T | null>>,
) {
  const [conocido, setConocido] = useState<{ id: string; detalle: T | null } | null>(null)
  const sabido = conocido?.id === id
  useEffect(() => {
    if (id === '' || sabido) {
      return
    }
    let vigente = true
    void leerUno(id).then((leido) => {
      if (vigente && leido.ok) {
        setConocido({ id, detalle: leido.data })
      }
    })
    return () => {
      vigente = false
    }
  }, [id, sabido, leerUno])
  return {
    detalle: sabido ? conocido.detalle : null,
    recordar: (fila: T) => {
      setConocido({ id: fila.id, detalle: fila })
    },
  }
}
