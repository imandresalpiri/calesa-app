'use client'

import { Opciones } from '@/shared/ui/opciones'
import { OPCIONES_DE_ALINEACION } from '@/shared/ui/rejilla/campo-va'
import type { AlineacionDeSeccion } from '../../../../entities/diseno'
import { PIEZAS } from './etiquetas-del-aspecto'

type Props = {
  valor: AlineacionDeSeccion
  ocupado: boolean
  // El rechazo de forma de la alineación (un valor que no es «arriba» ni «abajo»).
  error?: string | undefined
  alElegir: (valor: AlineacionDeSeccion) => void
}

// De qué lado van las piezas de una sección principal más alta que ellas, si no dicen el suyo (docs/GLOSARIO.md › «Alineación (de la sección)»): «Piezas, por
// defecto: Arriba | Abajo», con el rechazo de forma debajo si lo hay.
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
