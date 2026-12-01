'use client'

import {
  NOMBRES_DE_LAS_VISTAS,
  VISTAS_DEL_ACOMODO,
  type VistaDelAcomodo,
} from '../hooks/use-vista-del-acomodo'

type Props = { vista: VistaDelAcomodo; alElegir: (vista: VistaDelAcomodo) => void }

// «Vista: Escritorio ▾»: a qué ancho se dibuja (y se edita) el formulario. Un `<select>` nativo, de la altura de los botones de la barra (como el de la hoja).
export function SelectorDeLaVista({ vista, alElegir }: Props) {
  return (
    <div className="flex min-w-0 items-center gap-2" data-selector-de-la-vista="">
      <label
        htmlFor="vista-del-acomodo"
        className="text-(length:--text-sm) text-(--color-ink-soft)"
      >
        Vista
      </label>
      <select
        id="vista-del-acomodo"
        name="vista-del-acomodo"
        value={vista}
        className="h-11 min-w-0 rounded-lg border border-(--color-line-strong) bg-(--color-surface) px-2.5 text-(length:--text-base) text-(--color-ink) outline-none focus-visible:shadow-(--shadow-focus) md:h-8 md:text-(length:--text-sm)"
        onChange={(evento) => {
          alElegir(evento.target.value as VistaDelAcomodo)
        }}
      >
        {VISTAS_DEL_ACOMODO.map((opcion) => (
          <option key={opcion} value={opcion}>
            {NOMBRES_DE_LAS_VISTAS[opcion]}
          </option>
        ))}
      </select>
    </div>
  )
}
