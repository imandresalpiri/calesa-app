'use client'

import { diferido } from '@/shared/ui/diferido'

// El panel del vehículo se pide recién al abrirse: la hoja de cotizar no carga su código para dibujar la barra. Se monta con
// `useAbiertoAlgunaVez()`.
export const PanelDelVehiculoDiferido = diferido(() =>
  import('./panel-del-vehiculo').then((modulo) => modulo.PanelDelVehiculo),
)

// El modal del alta (`?panel=nuevo-vehiculo`) se pide recién al abrirlo: ni el formulario del vehículo ni el pegado de la subasta van con la hoja.
export const AltaAlCotizarDiferida = diferido(() =>
  import('./alta-al-cotizar').then((modulo) => modulo.AltaAlCotizar),
)
