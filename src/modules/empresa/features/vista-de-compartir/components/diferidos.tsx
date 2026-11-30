'use client'

import { diferido } from '@/shared/ui/diferido'

// El modal de la vista por defecto de compartir se pide la primera vez que se abre (`useAbiertoAlgunaVez()`): la tarjeta dibuja sólo texto.
export const ModalDeVistaDeCompartirDiferido = diferido(
  () => import('./modal-de-vista-de-compartir').then((modulo) => modulo.ModalDeVistaDeCompartir),
  { aviso: 'pantalla' },
)
