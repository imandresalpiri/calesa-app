'use client'

import type { ComponentProps } from 'react'
import { BarraDelCliente } from '@/modules/leads/pantallas/cotizar'

// El paso «Cliente» de una preventa guardada: el de cotizar (`?panel=cliente` escribe `?lead=`, que «Guardar» manda), sin «Quitar».
export function BarraDelClienteDeLaGuardada(
  props: Omit<ComponentProps<typeof BarraDelCliente>, 'sinQuitar' | 'obligatorio'>,
) {
  return <BarraDelCliente {...props} sinQuitar />
}
