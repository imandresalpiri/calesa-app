'use client'

import {
  ANCHOS_DE_LA_VISTA_PREVIA,
  NOMBRES_DE_LAS_VISTAS,
  type AnchoDeLaVistaPrevia,
} from '../../../../entities/diseno/anchos-de-la-vista-previa'

type Props = { vista: AnchoDeLaVistaPrevia; alElegir: (vista: AnchoDeLaVistaPrevia) => void }

// «Vista: Laptop ▾»: a qué ancho se dibuja (y se edita) la hoja (Celular · Laptop · Grande · Texto al 200 %). Es un `<select>` nativo, de la altura de los botones de la barra.
export function SelectorDeLaVista({ vista, alElegir }: Props) {
  return (
    <div className="flex min-w-0 items-center gap-2" data-selector-de-la-vista="">
      <label htmlFor="vista-de-la-hoja" className="text-(length:--text-sm) text-(--color-ink-soft)">
        Vista
      </label>
      <select
        id="vista-de-la-hoja"
        name="vista-de-la-hoja"
        value={vista}
        className="h-11 min-w-0 rounded-lg border border-(--color-line-strong) bg-(--color-surface) px-2.5 text-(length:--text-base) text-(--color-ink) outline-none focus-visible:shadow-(--shadow-focus) md:h-8 md:text-(length:--text-sm)"
        onChange={(evento) => {
          alElegir(evento.target.value as AnchoDeLaVistaPrevia)
        }}
      >
        {ANCHOS_DE_LA_VISTA_PREVIA.map((opcion) => (
          <option key={opcion} value={opcion}>
            {NOMBRES_DE_LAS_VISTAS[opcion]}
          </option>
        ))}
      </select>
    </div>
  )
}
