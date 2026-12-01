'use client'

import type { ComponentProps } from 'react'
import { diferido } from '@/shared/ui/diferido'
import type { AltaDeVehiculo as Alta } from './alta-de-vehiculo'
import type { EdicionDeVehiculo as Edicion } from './edicion-de-vehiculo'
import type { ModalDeVehiculoCreado as Creado } from './modal-de-vehiculo-creado'

// El alta (el formulario, el acomodo, lo de la subasta), la edición y «Vehículo creado» se piden la primera vez que se abren: no viajan en el JS
// del inventario ni de la ficha (`docs/RENDIMIENTO.md`). Los monta `<PanelesDeVehiculo>` con `useAbiertoAlgunaVez()`.
export const AltaDeVehiculo = diferido<ComponentProps<typeof Alta>>(() =>
  import('./alta-de-vehiculo').then((m) => m.AltaDeVehiculo),
)

export const EdicionDeVehiculo = diferido<ComponentProps<typeof Edicion>>(() =>
  import('./edicion-de-vehiculo').then((m) => m.EdicionDeVehiculo),
)

export const ModalDeVehiculoCreado = diferido<ComponentProps<typeof Creado>>(() =>
  import('./modal-de-vehiculo-creado').then((m) => m.ModalDeVehiculoCreado),
)
