'use client'

import type { Route } from 'next'
import Link from 'next/link'
import { Button, buttonVariants } from '@/shared/ui/button'
import { ETIQUETA_DE_LA_ACCION, type AccionDirecta } from '../../../../entities/avisos-del-vehiculo'
import { CLASE_DE_BOTON } from '../refrescar-del-aviso'

// Lo que hace cada acción de un toque de un renglón: «La ganamos» es un enlace (al mover de logística, lo arma `src/app`; null donde no se ofrece).
export type HacerDelAviso = {
  laGanamos: string | null
  noLaGanamos: () => void
  elegirOtro: () => void
}

type Props = {
  accion: AccionDirecta
  hacer: HacerDelAviso
  // El id del motivo que la apaga sin conexión; null con red.
  sinRed: string | null
  // «No la ganamos» en curso: apagada.
  enviando: boolean
}

// La acción principal de un renglón del modal, cuando no es refrescar. Sin red, apagada y descrita por su motivo; «La ganamos» apagada es un botón
// (un enlace no se apaga).
export function AccionDelAviso({ accion, hacer, sinRed, enviando }: Props) {
  const etiqueta = ETIQUETA_DE_LA_ACCION[accion]
  if (accion === 'la_ganamos' && hacer.laGanamos !== null && sinRed === null) {
    return (
      <Link
        href={hacer.laGanamos as Route}
        className={buttonVariants({ variant: 'outline', size: 'sm', className: CLASE_DE_BOTON })}
      >
        {etiqueta}
      </Link>
    )
  }
  const alHacer = accion === 'no_la_ganamos' ? hacer.noLaGanamos : hacer.elegirOtro
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className={CLASE_DE_BOTON}
      disabled={
        sinRed !== null || accion === 'la_ganamos' || (accion === 'no_la_ganamos' && enviando)
      }
      aria-describedby={sinRed ?? undefined}
      onClick={alHacer}
    >
      {etiqueta}
    </Button>
  )
}
