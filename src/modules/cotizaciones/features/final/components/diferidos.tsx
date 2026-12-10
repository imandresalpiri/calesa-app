'use client'

import { diferido } from '@/shared/ui/diferido'

// Los diálogos de «Marcar final» y «Quitar final» se piden la primera vez que se abre (`useAbiertoAlgunaVez()`): la guardada no los carga para dibujarse.
export const ConfirmarMarcarFinalDiferido = diferido(() =>
  import('./confirmar-marcar-final').then((modulo) => modulo.ConfirmarMarcarFinal),
)

export const ConfirmarQuitarFinalDiferido = diferido(() =>
  import('./confirmar-quitar-final').then((modulo) => modulo.ConfirmarQuitarFinal),
)

// El modal del estado (el paso «Hoja») se pide la primera vez que se abre.
export const ModalDeEstadoDiferido = diferido(() =>
  import('./modal-de-estado').then((modulo) => modulo.ModalDeEstado),
)
