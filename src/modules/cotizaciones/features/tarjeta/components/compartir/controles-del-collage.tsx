'use client'

import { useId } from 'react'
import { FORMATOS_DE_ARTE } from '@/modules/artes/client'
import {
  FORMATOS_DEL_COLLAGE,
  type FormatoDelCollage,
} from '../../../../entities/tarjeta/compartir/collage'
import { InterruptorChico } from '../../../hoja/components/interruptor-chico'

type Props = {
  activo: boolean
  alCambiar: (activo: boolean) => void
  formato: FormatoDelCollage
  alElegirFormato: (formato: FormatoDelCollage) => void
}

const nombreDe = (clave: FormatoDelCollage) =>
  FORMATOS_DE_ARTE.find((f) => f.clave === clave)?.nombre ?? clave

// Arriba de «Fotos del vehículo», dentro del área: el interruptor «Collage» y el formato (Cuadrado, Vertical o Historia) como control
// segmentado, siempre a la vista (apagado sin collage): encenderlo no mueve nada.
export function ControlesDelCollage({ activo, alCambiar, formato, alElegirFormato }: Props) {
  const nombre = useId()
  return (
    <div className="flex min-w-0 flex-wrap items-center gap-x-4 gap-y-1 border-b border-(--color-line) px-2 py-1">
      <InterruptorChico
        etiqueta="Collage"
        ayuda="Junta las fotos marcadas en una sola imagen, en el orden en que se marcaron."
        valor={activo}
        alCambiar={alCambiar}
        marca={{ 'data-interruptor-collage': '' }}
      />
      <fieldset className="min-w-0 border-0 p-0" disabled={!activo}>
        <legend className="sr-only">Formato del collage</legend>
        <div className="inline-flex max-w-full flex-wrap rounded-4xl border border-(--color-line) bg-(--color-surface) p-0.5 has-disabled:opacity-60">
          {FORMATOS_DEL_COLLAGE.map((clave) => (
            <label
              key={clave}
              className="flex min-h-[44px] cursor-pointer items-center rounded-4xl px-3 text-(length:--text-sm) text-(--color-ink) has-checked:bg-(--color-primario-soft) has-checked:font-medium has-checked:shadow-[inset_0_0_0_1px_var(--color-primario)] has-focus-visible:shadow-(--shadow-focus) has-disabled:cursor-not-allowed md:pointer-fine:min-h-8"
            >
              <input
                type="radio"
                name={nombre}
                value={clave}
                checked={formato === clave}
                onChange={() => {
                  alElegirFormato(clave)
                }}
                className="sr-only"
              />
              {nombreDe(clave)}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  )
}
