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

const INTERVALO_MS = 25
const INTENTOS = 40

// Un campo del modal, distinto del campo activo, ya tiene el foco: lo llevó la persona, o llegó al activo (con `autoFocus`, antes de que
// corra el efecto) y siguió a otro sin tecla ni toque.
function escribeEnOtroCampo(campo: HTMLElement | null): boolean {
  const activo = document.activeElement
  if (
    !(activo instanceof HTMLElement) ||
    campo?.contains(activo) ||
    !activo.closest('[role="dialog"]')
  ) {
    return false
  }
  return (
    activo.isContentEditable ||
    activo instanceof HTMLInputElement ||
    activo instanceof HTMLTextAreaElement ||
    activo instanceof HTMLSelectElement
  )
}

// Si el formulario llega cuando el modal ya estaba abierto (esperó la lectura de lo que necesita, o el código), el foco quedó en la espera
// o en la ✕: se lleva al campo que abre activo. Insiste un rato (hasta que el campo esté dibujado) y para apenas la persona toca o tipea
// algo, o el foco ya está en otro campo del modal: nunca le saca el foco de donde ya está escribiendo.
export function useFocoAlLlegarAbierto(abierto: boolean, campoActivo: string) {
  useEffect(() => {
    if (!abierto) {
      return
    }
    let intentos = 0
    let tocado = false
    const alTocar = () => {
      tocado = true
    }
    document.addEventListener('keydown', alTocar, true)
    document.addEventListener('pointerdown', alTocar, true)
    const terminar = () => {
      window.clearInterval(insistir)
      document.removeEventListener('keydown', alTocar, true)
      document.removeEventListener('pointerdown', alTocar, true)
    }
    const insistir = window.setInterval(() => {
      const campo = elementoDelCampo(campoActivo)
      intentos += 1
      if (tocado || (campo && document.activeElement === campo) || escribeEnOtroCampo(campo)) {
        terminar()
      } else if (campo) {
        campo.focus()
        terminar()
      } else if (intentos > INTENTOS) {
        terminar()
      }
    }, INTERVALO_MS)
    return terminar
  }, [abierto, campoActivo])
}
