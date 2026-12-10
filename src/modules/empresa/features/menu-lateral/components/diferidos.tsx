'use client'

import { diferido } from '@/shared/ui/diferido'

// El modal del menú lateral se pide la primera vez que se abre (`useAbiertoAlgunaVez()`): la tarjeta dibuja la muestra y texto.
export const ModalDelMenuLateralDiferido = diferido(
  () => import('./modal-del-menu-lateral').then((modulo) => modulo.ModalDelMenuLateral),
  { aviso: 'pantalla' },
)
