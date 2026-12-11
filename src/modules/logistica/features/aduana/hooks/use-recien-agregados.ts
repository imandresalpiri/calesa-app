'use client'

import { useEffect, useState } from 'react'

const RESALTADO_MS = 5000
const NINGUNO: ReadonlySet<string> = new Set()

// Los vehículos que se acaban de agregar, para resaltarlos un momento.
export function useRecienAgregados() {
  const [ids, setIds] = useState(NINGUNO)
  useEffect(() => {
    if (ids.size === 0) {
      return
    }
    const espera = setTimeout(() => {
      setIds(NINGUNO)
    }, RESALTADO_MS)
    return () => {
      clearTimeout(espera)
    }
  }, [ids])
  return {
    ids,
    marcar: (nuevos: readonly string[]) => {
      setIds(new Set(nuevos))
    },
  }
}
