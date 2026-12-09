'use client'

import { diferido } from '@/shared/ui/diferido'

// El modal de los avisos del vehículo se pide recién al abrirse (la hoja de cotizar va al borde de su presupuesto de JS): en frío viaja sólo el botón. Se
// monta con `useAbiertoAlgunaVez()`.
export const ModalDeAvisosDelVehiculoDiferido = diferido(() =>
  import('./modal-de-avisos-del-vehiculo').then((modulo) => modulo.ModalDeAvisosDelVehiculo),
)
