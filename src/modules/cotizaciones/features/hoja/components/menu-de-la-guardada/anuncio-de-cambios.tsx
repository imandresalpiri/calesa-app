'use client'

import { useAnunciarCambios } from './use-cambios-de-la-guardada'

// Lo que la hoja de una guardada pone encima para decir si tiene cambios sin guardar (lo lee el «+» de «Compartir»). No dibuja nada.
export function AnuncioDeCambios({ hayCambios }: { hayCambios: boolean }) {
  useAnunciarCambios(hayCambios)
  return null
}
