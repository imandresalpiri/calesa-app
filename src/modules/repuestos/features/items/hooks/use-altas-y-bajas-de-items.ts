'use client'

import { useCallback, type RefObject } from 'react'
import { enviarAccion } from '@/shared/lib/enviar-accion'
import type { ErrorApp } from '@/shared/lib/errores'
import { avisarExito } from '@/shared/ui/toasts'
import {
  campoDeLaColumna,
  entradaDeItemNuevo,
  validarEntradaDelAlta,
  type EntradaDelAlta,
} from '../../../entities/items/alta'
import type { FilaDeLaHoja } from '../../../entities/items/hoja'
import type { FilaDeItem } from '../../../entities/nucleo/item'
import { crearItem } from '../actions/crear-item'
import { eliminarItem } from '../actions/eliminar-item'
import { NO_SE_GUARDO } from './use-escritura-de-items'

type Args = {
  proyectoId: string
  filasRef: RefObject<readonly FilaDeLaHoja[]>
  poner: (filas: readonly FilaDeLaHoja[]) => void
}

// Lo que dice «Agregar ítem»: el ítem agregado, o el motivo y el campo al que va junto (nulo: no es de un campo).
export type ResultadoDelAlta =
  { ok: true; fila: FilaDeItem } | { ok: false; motivo: string; campo: keyof EntradaDelAlta | null }

// Agregar y eliminar un ítem de la hoja (8.09-2, C10 y C11). Estables, como el resto de lo que baja a las filas.
export function useAltasYBajasDeItems({ proyectoId, filasRef, poner }: Args) {
  // «Agregar ítem»: sin aviso al agregar (el contador de la tanda y la lista ya lo dicen, y un aviso tapaba un campo en el celular). Lo escrito se valida con las reglas de las celdas antes de salir (el servidor y la base vuelven a revisarlo).
  const agregar = useCallback(
    async (id: string, entrada: EntradaDelAlta): Promise<ResultadoDelAlta> => {
      const revisada = validarEntradaDelAlta(entrada)
      if (!revisada.ok) {
        return { ok: false, motivo: revisada.error, campo: campoDeLaColumna(revisada.columna) }
      }
      const envio = await enviarAccion(
        crearItem({ id, proyectoId, ...entradaDeItemNuevo(entrada) }),
        'No se pudo agregar el ítem.',
      )
      if (envio.ok) {
        poner([...filasRef.current.filter((f) => f.id !== id), envio.data])
        return { ok: true, fila: envio.data }
      }
      if ('sinRed' in envio) return { ok: false, motivo: NO_SE_GUARDO, campo: null }
      const [columna, motivo] = Object.entries(envio.porCampo ?? {})[0] ?? []
      if (columna !== undefined && motivo !== undefined) {
        return { ok: false, motivo, campo: campoDeLaColumna(columna) }
      }
      return { ok: false, motivo: envio.error.mensaje, campo: null }
    },
    [filasRef, poner, proyectoId],
  )

  // Devuelve el motivo si la base no lo dejó (el diálogo sigue abierto y lo dice) o nulo.
  const eliminar = useCallback(
    async (fila: FilaDeItem): Promise<ErrorApp | null> => {
      const envio = await enviarAccion(
        eliminarItem({ id: fila.id, actualizadoEn: fila.actualizadoEn }),
        'No se pudo eliminar el ítem.',
      )
      if (envio.ok) {
        poner(filasRef.current.filter((f) => f.id !== fila.id))
        avisarExito('Ítem eliminado.')
        return null
      }
      return envio.error
    },
    [filasRef, poner],
  )

  return { agregar, eliminar }
}
