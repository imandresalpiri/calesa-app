'use client'

import type { Alineacion } from '@/shared/lib/rejilla/grupos'
import { Opciones } from '@/shared/ui/opciones'

export const VA = 'Va'

// Los dos lados de un contenedor más alto que lo suyo.
export const OPCIONES_DE_ALINEACION: readonly { valor: Alineacion; etiqueta: string }[] = [
  { valor: 'arriba', etiqueta: 'Arriba' },
  { valor: 'abajo', etiqueta: 'Abajo' },
]

const COMO_SU_CONTENEDOR = 'como_su_contenedor'

export type PropsDeVa = {
  // Sin valor, sigue a su contenedor; uno que no se conoce queda sin elección.
  valor: string | undefined
  ocupado: boolean
  // El rechazo de su alineación (un valor que no es «arriba» ni «abajo»).
  error: string | undefined
  // Nulo: como su contenedor.
  alElegir: (valor: Alineacion | null) => void
}

// De qué lado de su contenedor va una pieza (docs/GLOSARIO.md › «Alineación (de la sección)»): «Va: Como la sección | Arriba | Abajo». `como` nombra al
// contenedor («Como la sección», «Como la tarjeta»).
export function CampoVa({ valor, como, ocupado, error, alElegir }: PropsDeVa & { como: string }) {
  const opciones = [
    { valor: COMO_SU_CONTENEDOR, etiqueta: como },
    ...OPCIONES_DE_ALINEACION,
  ] as const
  const elegida = opciones.find((o) => o.valor === (valor ?? COMO_SU_CONTENEDOR))
  return (
    <Opciones
      etiqueta={VA}
      opciones={opciones}
      valor={elegida?.valor ?? null}
      deshabilitado={ocupado}
      {...(error === undefined ? {} : { error })}
      alCambiar={(nuevo) => {
        alElegir(nuevo === COMO_SU_CONTENEDOR ? null : nuevo)
      }}
    />
  )
}
