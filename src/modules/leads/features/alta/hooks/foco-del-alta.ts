'use client'

import { useEffect, type RefObject } from 'react'
import { enfocarPrimerError } from '@/shared/lib/formularios'
import { idDelControl } from '../../../entities/campo-activo-del-alta'

// El control de una clave del formulario: por su id (`lead-<clave>`, `atributos.<clave>`) o, si no lo lleva (una lista de casillas), por
// su `name`. Nulo si todavía no está dibujado.
export function elementoDelCampo(clave: string): HTMLElement | null {
  const id = idDelControl(clave)
  return (
    document.getElementById(id) ?? document.querySelector<HTMLElement>(`[name="${CSS.escape(id)}"]`)
  )
}

type FocoDelAlta = {
  abierto: boolean
  enCurso: boolean
  // Cada rechazo nuevo lleva el foco al primer motivo en el orden en que se ven las tarjetas (el del DOM), aunque ya hubiera otros.
  errores: Record<string, string>
  idFormulario: string
  campoActivo: string
  // Se pidió llevar el foco al campo activo apenas los campos dejen de estar deshabilitados (guardado con `Ctrl/Cmd+S`).
  enfocarRef: RefObject<boolean>
}

// Adónde va el foco: al campo que abre activo tras guardar y dejar el alta vacía, y al primer error después de un envío que no pasó.
export function useFocoDelAlta({
  abierto,
  enCurso,
  errores,
  idFormulario,
  campoActivo,
  enfocarRef,
}: FocoDelAlta) {
  useEffect(() => {
    if (enfocarRef.current && !enCurso && abierto) {
      enfocarRef.current = false
      elementoDelCampo(campoActivo)?.focus()
    }
  })
  const hayErrores = Object.keys(errores).length > 0
  useEffect(() => {
    if (abierto && hayErrores) {
      enfocarPrimerError(document.getElementById(idFormulario) as HTMLFormElement | null)
    }
  }, [abierto, hayErrores, errores, idFormulario])
}
