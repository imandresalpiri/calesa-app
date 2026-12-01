'use client'

import { Opciones } from '@/shared/ui/opciones'
import type { AlineacionDeSeccion } from '../../../../entities/diseno'
import { OPCIONES_DE_ALINEACION, PIEZAS } from './etiquetas-del-aspecto'

type Props = {
  valor: AlineacionDeSeccion
  ocupado: boolean
  // El rechazo de forma de la alineación (un valor que no es «arriba» ni «abajo»).
  error?: string | undefined
  alElegir: (valor: AlineacionDeSeccion) => void
}

// Dónde se pegan las piezas de una sección principal más alta que ellas (docs/GLOSARIO.md › «Alineación (de la sección)»): «Piezas: Arriba | Abajo», con
// el rechazo de forma debajo si lo hay.
export function CampoDeLaAlineacion({ valor, ocupado, error, alElegir }: Props) {
  return (
    <div className="grid min-w-0 gap-1">
      <Opciones
        etiqueta={PIEZAS}
        opciones={OPCIONES_DE_ALINEACION}
        valor={valor}
        deshabilitado={ocupado}
        alCambiar={alElegir}
      />
      {error === undefined ? null : (
        <p className="text-(length:--text-sm) text-(--color-peligro-ink)">{error}</p>
      )}
    </div>
  )
}
