'use client'

import { useRouter } from 'next/navigation'
import { useRef } from 'react'
import { rutaDeLaPlantillaDeArte } from '@/shared/lib/rutas'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import {
  CLAVE_DE_LA_QUE_SE_REEMPLAZA,
  PANEL_GUARDAR_ANTES,
  PANEL_REEMPLAZAR_DESDE_EL_EDITOR,
} from '../../../entities/editor/dejar-la-plantilla'
import { PANEL_NUEVA_PLANTILLA } from '../../../entities/paneles'
import type { EditorDeArte } from '../tipos'
import { useEliminarDesdeElEditor } from './use-eliminar-desde-el-editor'
import { useVaciarLaPlantilla } from './use-vaciar-la-plantilla'

type Args = {
  // La plantilla que se abrió (el nombre y la versión que valen son los de ahora).
  id: string
  nombre: string
  version: string
  hayCambios: boolean
  // Guarda y dice si quedó guardado.
  guardarYEsperar: () => Promise<boolean>
  olvidarElBorrador: () => void
  editor: EditorDeArte
}

// Dejar la plantilla de ahora desde el «⋯» del editor, sin pasar por la lista: «Nueva plantilla…» (con lo no guardado, pregunta antes: guardar,
// descartar o cancelar), «Reemplazar por una nueva…» (confirma, abre «Nueva plantilla» y al crearla elimina la actual), «Vaciar la plantilla»
// (local y reversible) y «Eliminar la plantilla…». Todo diálogo vive en la URL y se abre de a uno.
export function useDejarLaPlantilla(args: Args) {
  const { id, nombre, hayCambios, editor } = args
  const router = useRouter()
  const eliminar = useEliminarDesdeElEditor(args)
  const vaciar = useVaciarLaPlantilla(editor)
  const nueva = usePanelPorUrl(PANEL_NUEVA_PLANTILLA, [CLAVE_DE_LA_QUE_SE_REEMPLAZA])
  const reemplazar = usePanelPorUrl(PANEL_REEMPLAZAR_DESDE_EL_EDITOR)
  const guardarAntes = usePanelPorUrl(PANEL_GUARDAR_ANTES)
  // «Descartar» al seguir: lo no guardado se olvida recién al abrir la nueva (si se cancela «Nueva plantilla», todo sigue como estaba).
  const descartaAlSeguir = useRef(false)
  const reemplazaAEsta = nueva.abierto && nueva.valor(CLAVE_DE_LA_QUE_SE_REEMPLAZA) === id
  const abrirLaNueva = () => {
    nueva.abrir()
  }

  return {
    nueva,
    eliminar: eliminar.panel,
    reemplazar,
    guardarAntes,
    reemplazaAEsta,
    enCurso: eliminar.enCurso,
    nombre,
    vaciar,
    pedirNueva: () => {
      if (hayCambios && !editor.soloLectura) {
        guardarAntes.abrir()
      } else {
        abrirLaNueva()
      }
    },
    pedirReemplazar: () => {
      reemplazar.abrir()
    },
    pedirEliminar: () => {
      eliminar.panel.abrir()
    },
    // Del diálogo «Tienes cambios sin guardar».
    guardarYSeguir: async () => {
      descartaAlSeguir.current = false
      if (await args.guardarYEsperar()) {
        abrirLaNueva()
      } else {
        guardarAntes.cerrar()
      }
    },
    descartarYSeguir: () => {
      descartaAlSeguir.current = true
      abrirLaNueva()
    },
    // Del diálogo «Reemplazar»: confirmar abre «Nueva plantilla» (que elimina esta al crearse).
    seguirConElReemplazo: () => {
      nueva.abrir({ [CLAVE_DE_LA_QUE_SE_REEMPLAZA]: id })
    },
    eliminarYVolver: eliminar.eliminarYVolver,
    // Al crear la nueva: con «Reemplazar», elimina antes la actual (si falla, avisa y abre la nueva igual: ya existe); con «Descartar», olvida lo
    // no guardado. Después abre la nueva.
    alCrearLaNueva: (idNuevo: string) => {
      const reemplaza = reemplazaAEsta
      void (async () => {
        if (reemplaza) {
          await eliminar.eliminarLaDeAhora()
        } else if (descartaAlSeguir.current) {
          args.olvidarElBorrador()
        }
        router.push(rutaDeLaPlantillaDeArte(idNuevo))
      })()
    },
    alCerrarLaNueva: () => {
      descartaAlSeguir.current = false
      nueva.cerrar()
    },
  }
}

export type DejarLaPlantilla = ReturnType<typeof useDejarLaPlantilla>
