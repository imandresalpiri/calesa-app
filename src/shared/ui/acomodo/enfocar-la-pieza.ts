import { textoDeLaPieza, type PiezaDelAcomodo } from '@/shared/lib/acomodo/forma'

// Lleva el foco al botón de la pieza tras moverla, agregarla o cerrar su inspector (un control que cambia de tarjeta se vuelve a montar).
export function enfocarLaPieza(pieza: PiezaDelAcomodo) {
  const texto = textoDeLaPieza(pieza)
  requestAnimationFrame(() => {
    document.querySelector<HTMLElement>(`[data-elegir="${CSS.escape(texto)}"]`)?.focus()
  })
}
