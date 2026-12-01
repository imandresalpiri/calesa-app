'use client'

import { useAction } from 'next-safe-action/hooks'
import { enviarAccion } from '@/shared/lib/enviar-accion'
import type { CodigoError } from '@/shared/lib/errores'
import { avisarError, avisarExito } from '@/shared/ui/toasts'
import type { PlantillaDeArte } from '../../../entities/tipos'
import { eliminarPlantillaDeArte } from '../actions/eliminar-plantilla-de-arte'
import { MENSAJE_DE_VALIDACION_DE_LA_PLANTILLA } from './mensajes'

// Lo que hace falta para eliminar: con la versión que se tenía en pantalla.
export type PlantillaPorEliminar = Pick<PlantillaDeArte, 'id' | 'nombre' | 'actualizadoEn'>

// Cómo terminó: `codigo` es el del error que ya se avisó (el editor vuelve a la lista con un conflicto).
export type ResultadoDeEliminar = { ok: true } | { ok: false; codigo: CodigoError }

// «Eliminar» (desde su confirmación): con la versión que se tenía en pantalla; la que ya no estaba no es un error. `eliminarYDecir` dice cómo
// terminó (el editor decide a dónde ir); `eliminar` es lo de la lista.
export function useEliminarPlantilla() {
  const eliminar = useAction(eliminarPlantillaDeArte)
  const eliminarYDecir = async (plantilla: PlantillaPorEliminar): Promise<ResultadoDeEliminar> => {
    const hecho = await enviarAccion(
      eliminar.executeAsync({ id: plantilla.id, actualizadoEnEsperado: plantilla.actualizadoEn }),
      MENSAJE_DE_VALIDACION_DE_LA_PLANTILLA,
    )
    if (!hecho.ok) {
      avisarError(hecho.error)
      return { ok: false, codigo: hecho.error.codigo }
    }
    avisarExito(`Plantilla de arte «${plantilla.nombre}» eliminada.`)
    return { ok: true }
  }
  return {
    enCurso: eliminar.isPending,
    eliminarYDecir,
    eliminar: async (plantilla: PlantillaPorEliminar) => {
      await eliminarYDecir(plantilla)
    },
  }
}
