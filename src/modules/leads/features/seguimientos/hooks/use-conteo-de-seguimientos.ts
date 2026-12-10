'use client'

import { useRef, useState } from 'react'
import type { ConteoAcotado } from '@/shared/lib/conteo'
import { contarSeguimientos } from '../../../composicion.client'

// La pastilla de «Seguimiento»: lo que contó el servidor y, tras escribir acá (anotar, editar, eliminar o deshacer, que no releen la ficha),
// lo que se vuelve a contar. No sale de lo cargado: es una ventana, que crece y se encoge sin que cambie cuántos hay. Si la ficha se vuelve a
// leer, manda lo del servidor; si volver a contar falla, queda lo que había.
export function useConteoDeSeguimientos(leadId: string, delServidor: ConteoAcotado) {
  const [vista, setVista] = useState(delServidor)
  const [conteo, setConteo] = useState(delServidor)
  const ultimo = useRef(0)
  if (vista !== delServidor) {
    setVista(delServidor)
    setConteo(delServidor)
  }
  return {
    conteo,
    volverAContar: () => {
      const este = (ultimo.current += 1)
      void contarSeguimientos(leadId)
        .then((leido) => {
          if (leido.ok && este === ultimo.current) {
            setConteo(leido.data)
          }
        })
        .catch(() => undefined)
    },
  }
}
