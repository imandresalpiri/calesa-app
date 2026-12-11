'use client'

import { useState } from 'react'
import { useCambiosSinGuardar } from '@/shared/ui/cambios-del-panel'

// Lo marcado para agregar: sobrevive a cambiar la búsqueda. `descartados` (los que ya entraron a la declaración, o la lista muestra que no se pueden) no cuentan.
// Con algo elegido, cerrar el panel pregunta.
export function useElegirVehiculos(descartados: ReadonlySet<string>) {
  const [marcados, setMarcados] = useState<ReadonlySet<string>>(new Set())
  const elegidos = [...marcados].filter((id) => !descartados.has(id))
  const quitarTodos = () => {
    setMarcados(new Set())
  }
  useCambiosSinGuardar(elegidos.length > 0, quitarTodos, { preguntaAlCerrar: true })
  return {
    elegidos,
    marcados: new Set(elegidos) as ReadonlySet<string>,
    alternar: (id: string) => {
      setMarcados((antes) => {
        const despues = new Set(antes)
        if (!despues.delete(id)) {
          despues.add(id)
        }
        return despues
      })
    },
    quitarTodos,
  }
}
