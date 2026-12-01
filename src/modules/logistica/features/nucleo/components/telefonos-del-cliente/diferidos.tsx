'use client'

import { diferido } from '@/shared/ui/diferido'
import { BotonDeTodosLosTelefonos } from './boton-de-todos-los-telefonos'

// Todos los teléfonos del cliente, en su popover: se pide al tocar «+N». Mientras llega, el mismo botón (nada salta).
export const PopoverDeTelefonosDiferido = diferido(
  () => import('./popover-de-telefonos').then((modulo) => modulo.PopoverDeTelefonos),
  {
    aviso: 'aqui',
    enFrio: ({ nombre, telefonos }) => (
      <BotonDeTodosLosTelefonos nombre={nombre} total={telefonos.length} disabled />
    ),
  },
)
