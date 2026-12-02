'use client'

import { diferido } from '@/shared/ui/diferido'

// El modal de «Nuevo vehículo abre en» se pide la primera vez que se abre (`useAbiertoAlgunaVez()`): `/perfil` dibuja sólo la fila, y el layout
// de cada origen y las entidades del alta no viajan en frío.
export const ModalDelNuevoVehiculoDiferido = diferido(
  () => import('./modal-del-nuevo-vehiculo').then((modulo) => modulo.ModalDelNuevoVehiculo),
  { aviso: 'pantalla' },
)
