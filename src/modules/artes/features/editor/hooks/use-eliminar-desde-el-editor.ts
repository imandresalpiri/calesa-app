'use client'

import type { Route } from 'next'
import { useRouter } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import { PANEL_ELIMINAR_DESDE_EL_EDITOR } from '../../../entities/editor/dejar-la-plantilla'
import { useEliminarPlantilla } from '../../plantillas/hooks/use-eliminar-plantilla'
import { useVolverAArtes } from './use-volver-a-artes'

type Args = {
  id: string
  nombre: string
  // La versión guardada de ahora: guardar la mueve, y eliminar espera la última, no la de la página.
  version: string
  // Olvida el borrador local de esta plantilla (ya no existe: lo no guardado no se ofrece después).
  olvidarElBorrador: () => void
}

// «Eliminar la plantilla…» desde el «⋯» del editor (`?panel=eliminar`). Eliminar vuelve a la lista (`useVolverAArtes`); con un conflicto
// (`PT409`) o una que ya no está, avisa (lo hace `useEliminarPlantilla`) y también vuelve. `eliminarLaDeAhora` es lo mismo sin volver (lo usa
// «Reemplazar por una nueva…» al crear la otra).
export function useEliminarDesdeElEditor(args: Args) {
  const router = useRouter()
  const volver = useVolverAArtes()
  const eliminacion = useEliminarPlantilla()
  const panel = usePanelPorUrl(PANEL_ELIMINAR_DESDE_EL_EDITOR)
  const ultimo = useRef(args)
  useEffect(() => {
    ultimo.current = args
  })
  const eliminarLaDeAhora = async () => {
    const { id, nombre, version, olvidarElBorrador } = ultimo.current
    const hecho = await eliminacion.eliminarYDecir({ id, nombre, actualizadoEn: version })
    if (hecho.ok) {
      olvidarElBorrador()
    }
    return hecho
  }
  return {
    panel,
    enCurso: eliminacion.enCurso,
    eliminarLaDeAhora,
    eliminarYVolver: async () => {
      const hecho = await eliminarLaDeAhora()
      if (hecho.ok || hecho.codigo === 'conflicto' || hecho.codigo === 'no_encontrado') {
        router.push(volver as Route)
        return
      }
      panel.cerrar()
    },
  }
}
