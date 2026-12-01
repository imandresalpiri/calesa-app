import { textoDeLaPieza, type PiezaDelAcomodo } from '../../../entities/acomodo-del-alta'

// Lleva el foco al botón de la pieza tras moverla, agregarla o cerrar su inspector (un control que cambia de tarjeta se vuelve a montar).
export function enfocarLaPieza(pieza: PiezaDelAcomodo) {
  const texto = textoDeLaPieza(pieza)
  requestAnimationFrame(() => {
    document.querySelector<HTMLElement>(`[data-elegir="${CSS.escape(texto)}"]`)?.focus()
  })
}
