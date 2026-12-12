'use client'

import { useAction } from 'next-safe-action/hooks'
import { useCallback, useState } from 'react'
import {
  CLAVE_DE_VISTA_DE_PROYECTOS_DE_REPUESTOS,
  guardarPreferencia,
} from '@/modules/equipo/client'
import type { VistaDeLista } from '@/shared/lib/vista-de-lista'
import { avisarError } from '@/shared/ui/toasts'

// «Tabla | Tarjetas» de la lista de proyectos (`repuestos.proyectos_vista`): lo que la persona eligió la última vez (sin elegir, las tarjetas). `/repuestos` ya usa `?vista=` para
// Proyectos, Cadena y Stock: acá no va en la URL. Cambiar la aplica al momento y guarda la preferencia; si no se pudo guardar, la vista igual cambió en esta pestaña.
export function useVistaDeLosProyectos(preferida: VistaDeLista | null) {
  const [vista, setVista] = useState<VistaDeLista>(preferida ?? 'tarjetas')
  const { execute } = useAction(guardarPreferencia, {
    onError: ({ error }) => {
      if (error.serverError) avisarError(error.serverError)
    },
  })
  const cambiar = useCallback(
    (nueva: VistaDeLista) => {
      setVista(nueva)
      execute({ clave: CLAVE_DE_VISTA_DE_PROYECTOS_DE_REPUESTOS, valor: nueva })
    },
    [execute],
  )
  return { vista, cambiar }
}
