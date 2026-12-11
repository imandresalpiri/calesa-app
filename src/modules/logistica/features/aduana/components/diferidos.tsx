'use client'

import { diferido } from '@/shared/ui/diferido'
import { EsqueletoDelHueco } from '../../nucleo/components/esqueleto-del-hueco'

// El hueco «Aduana» se pide recién al abrirse su tarjeta (su drawer no lo monta antes): el panel de la unidad no carga su código para dibujarse. Un hueco recibe sólo `{ unidad }`.
export const HuecoDeAduanaDiferido = diferido(
  () => import('./hueco-de-aduana').then((modulo) => modulo.HuecoDeAduana),
  { aviso: 'aqui', esqueleto: <EsqueletoDelHueco /> },
)

// El paso «Agregar vehículos» y el formulario de la declaración se piden al usarse: el resumen y la lista no cargan su código.
export const PasoAgregarVehiculosDiferido = diferido(
  () => import('./paso-agregar-vehiculos').then((modulo) => modulo.PasoAgregarVehiculos),
  { aviso: 'aqui', esqueleto: <EsqueletoDelHueco /> },
)

export const DrawerDeDeclaracionDiferido = diferido(
  () => import('./drawer-de-declaracion').then((modulo) => modulo.DrawerDeDeclaracion),
  { aviso: 'pantalla' },
)

export const ConfirmarAsignarCanalDiferido = diferido(
  () => import('./confirmar-asignar-canal').then((modulo) => modulo.ConfirmarAsignarCanal),
  { aviso: 'pantalla' },
)
