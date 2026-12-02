'use client'

import { Opciones } from '@/shared/ui/opciones'
import type { AlineacionDeSeccion } from '../../../../entities/diseno'
import { COMO_LA_SECCION, OPCIONES_DE_VA, VA } from './etiquetas-del-aspecto'

export type PropsDeVa = {
  // Sin valor, sigue a su sección.
  valor: AlineacionDeSeccion | undefined
  ocupado: boolean
  // El rechazo de forma de su alineación (un valor que no es «arriba» ni «abajo»).
  error: string | undefined
  // Nulo: «Como la sección».
  alElegir: (valor: AlineacionDeSeccion | null) => void
}

// De qué lado de su sección va la pieza (docs/GLOSARIO.md › «Alineación (de la sección)»): «Va: Como la sección | Arriba | Abajo».
export function CampoVa({ valor, ocupado, error, alElegir }: PropsDeVa) {
  return (
    <Opciones
      etiqueta={VA}
      opciones={OPCIONES_DE_VA}
      valor={valor ?? COMO_LA_SECCION}
      deshabilitado={ocupado}
      {...(error === undefined ? {} : { error })}
      alCambiar={(elegido) => {
        alElegir(elegido === COMO_LA_SECCION ? null : elegido)
      }}
    />
  )
}
