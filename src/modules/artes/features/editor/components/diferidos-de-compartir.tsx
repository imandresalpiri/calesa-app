'use client'

import { diferido } from '@/shared/ui/diferido'

// El dibujo de una plantilla de arte fuera del editor, para «Compartir la cotización»: Konva y react-konva se piden con `import()` recién al
// elegir una plantilla de arte (el panel no los paga con la tarjeta, las fotos ni el texto). Si el código no llega, «Sin conexión» con
// «Reintentar» en su lugar (el área del panel).
export const ArteDibujadoDiferido = diferido(
  () => import('./lienzo/arte-dibujado').then((m) => m.ArteDibujado),
  { aviso: 'aqui' },
)

export const PaginasDibujadasDiferidas = diferido(
  () => import('./lienzo/paginas-dibujadas').then((m) => m.PaginasDibujadas),
  { aviso: 'aqui' },
)
