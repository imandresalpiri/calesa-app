'use client'

import { createContext, use, useEffect, useLayoutEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

// Lo que el formulario le dice al modal: qué cierra Esc (la ✕ y «Cancelar»: preguntar si hay algo escrito) y adónde va el foco al abrir.
export type AjustesDelAlta = { alCerrar: () => void; campoActivo: () => HTMLElement | null }

// Lo que el modal del alta le da a lo de adentro: el lugar del pie (nulo mientras está cerrado), cómo bloquearlo mientras guarda, cómo registrar
// sus ajustes y cómo avisar que se cierra porque se abre «Vehículo creado» (el foco no vuelve a quien lo abrió).
export type MarcoDelAlta = {
  pie: HTMLElement | null
  bloquear: (bloqueado: boolean) => void
  registrar: (ajustes: AjustesDelAlta | null) => void
  pasarAOtroPanel: () => void
}

// El marco y el nombre del botón de crear, para lo que se dibuja dentro de `<ModalDelAlta>`.
export const ContextoDelModal = createContext<{ marco: MarcoDelAlta; etiqueta: string } | null>(
  null,
)

export function useMarcoDelModal() {
  const modal = use(ContextoDelModal)
  if (!modal) {
    throw new Error('useMarcoDelModal() va dentro de <ModalDelAlta>')
  }
  return modal
}

// Dibuja el pie del alta en el pie del modal (que queda a la vista mientras el cuerpo se desplaza). Con el modal cerrado no dibuja nada.
export function EnElPie({ marco, children }: { marco: MarcoDelAlta; children: ReactNode }) {
  return marco.pie ? createPortal(children, marco.pie) : null
}

// Registra en el modal lo que cierra Esc, si está guardando (no se cierra) y el campo activo; al irse, lo quita.
export function useAjustesDelMarco(
  marco: MarcoDelAlta,
  { bloqueado, ...ajustes }: AjustesDelAlta & { bloqueado: boolean },
) {
  const { bloquear, registrar } = marco
  useLayoutEffect(() => {
    registrar(ajustes)
  })
  useLayoutEffect(
    () => () => {
      registrar(null)
    },
    [registrar],
  )
  useEffect(() => {
    bloquear(bloqueado)
  }, [bloquear, bloqueado])
  useEffect(
    () => () => {
      bloquear(false)
    },
    [bloquear],
  )
}
