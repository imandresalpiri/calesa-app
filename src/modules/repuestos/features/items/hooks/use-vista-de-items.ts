'use client'

import { useAction } from 'next-safe-action/hooks'
import { parseAsString, useQueryState } from 'nuqs'
import { useCallback } from 'react'
import { CLAVE_DE_VISTA_DE_ITEMS, guardarPreferencia } from '@/modules/equipo/client'
import { CLAVE_DE_VISTA, vistaDeLista, type VistaDeLista } from '@/shared/lib/vista-de-lista'
import { avisarError } from '@/shared/ui/toasts'

// «Tabla | Tarjetas» de los repuestos de un proyecto: manda `?vista=` (para compartir lo que se ve); sin ella, lo que la persona eligió la última vez (`repuestos.items_vista`) y, sin elegir, la
// tabla. Elegir una la pone en la URL (sin llenar el historial ni volver a leer la página) y guarda la preferencia; si no se pudo guardar, la vista igual cambió.
export function useVistaDeItems(preferida: VistaDeLista | null) {
  const [pedida, escribir] = useQueryState(
    CLAVE_DE_VISTA,
    parseAsString.withOptions({ shallow: true, history: 'replace' }),
  )
  const { execute } = useAction(guardarPreferencia, {
    onError: ({ error }) => {
      if (error.serverError) avisarError(error.serverError)
    },
  })
  const cambiar = useCallback(
    (nueva: VistaDeLista) => {
      void escribir(nueva)
      execute({ clave: CLAVE_DE_VISTA_DE_ITEMS, valor: nueva })
    },
    [escribir, execute],
  )
  return { vista: vistaDeLista({ pedida, preferida }), cambiar }
}
