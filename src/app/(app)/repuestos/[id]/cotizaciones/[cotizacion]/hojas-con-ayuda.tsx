'use client'

import type { ComponentProps } from 'react'
import {
  CLAVE_DE_LA_AYUDA_AL_COTIZAR_REPUESTOS,
  guardarPreferencia,
} from '@/modules/equipo/pantallas/preferencia-de-la-ayuda'
import { HojaDeLectura, HojaEditable } from '@/modules/repuestos/pantallas/cotizador-cotizacion'

// Si la ayuda al cotizar quedó abierta (`repuestos.cotizar.ayuda`). Sin red, nada visible: el próximo cambio la vuelve a guardar.
function recordarLaAyuda(abierta: boolean): void {
  void guardarPreferencia({ clave: CLAVE_DE_LA_AYUDA_AL_COTIZAR_REPUESTOS, valor: abierta }).catch(
    () => undefined,
  )
}

// Las dos hojas con la preferencia de la ayuda al cotizar: `repuestos` no importa `equipo`, así que se la pasa `src/app`.
export function HojaEditableConAyuda(
  props: Omit<ComponentProps<typeof HojaEditable>, 'alRecordarLaAyuda'>,
) {
  return <HojaEditable {...props} alRecordarLaAyuda={recordarLaAyuda} />
}

export function HojaDeLecturaConAyuda(
  props: Omit<ComponentProps<typeof HojaDeLectura>, 'alRecordarLaAyuda'>,
) {
  return <HojaDeLectura {...props} alRecordarLaAyuda={recordarLaAyuda} />
}
