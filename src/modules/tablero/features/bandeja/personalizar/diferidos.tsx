'use client'

import { diferido } from '@/shared/ui/diferido'

// El modal de «Personalizar» (y el arrastre) se pide recién al abrirlo: Inicio no carga su código para dibujar los bloques.
// Se monta con `useAbiertoAlgunaVez()`.
export const PanelDeInicioDiferido = diferido(() =>
  import('./panel-de-inicio').then((modulo) => modulo.PanelDeInicio),
)
