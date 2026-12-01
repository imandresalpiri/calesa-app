'use client'

import { useEffect } from 'react'

// Lo que puede tomar el foco dentro del lugar de un control de la rejilla: el control mismo (un campo, un select de Base UI, un `Switch`).
const ENFOCABLE =
  'input:not([type="hidden"]), textarea, select, button, [tabindex]:not([tabindex="-1"])'

// El control de una clave del acomodo en la rejilla del alta (`data-control-del-alta`, `rejilla-del-alta.tsx`): lo primero que toma el foco en
// su lugar. Nulo si todavía no está dibujado.
export function elementoDelControlDelAlta(clave: string): HTMLElement | null {
  const lugar = document.querySelector(`[data-control-del-alta="${CSS.escape(clave)}"]`)
  return lugar?.querySelector<HTMLElement>(ENFOCABLE) ?? null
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

// Si el formulario de un alta llega cuando el modal ya estaba abierto (esperó la lectura de lo que necesita, o el código), el foco quedó en
// la espera o en la ✕: se lleva al campo que abre activo (`elemento` lo encuentra por su clave). Insiste un rato (hasta que el campo esté
// dibujado) y para apenas la persona toca o tipea algo, o el foco ya está en otro campo del modal: nunca le saca el foco de donde ya está
// escribiendo. `elemento` es una función de módulo (estable).
export function useFocoAlLlegarAbierto(
  abierto: boolean,
  campoActivo: string,
  elemento: (clave: string) => HTMLElement | null,
) {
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
      const campo = elemento(campoActivo)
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
  }, [abierto, campoActivo, elemento])
}
