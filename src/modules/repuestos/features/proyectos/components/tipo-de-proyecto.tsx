'use client'

import { CarFrontIcon, PackageIcon } from 'lucide-react'
import type { OrigenDelProyecto } from '../../../entities/proyectos/borrador'

const TIPOS = [
  { valor: 'vehiculo', etiqueta: 'De un vehículo', Icono: CarFrontIcon },
  { valor: 'externo', etiqueta: 'Externo (sin vehículo)', Icono: PackageIcon },
] as const

type Props = {
  valor: OrigenDelProyecto
  disabled: boolean
  alElegir: (origen: OrigenDelProyecto) => void
}

// De qué es el proyecto: dos opciones grandes con su icono. El radio cubre la tarjeta entera.
export function TipoDeProyecto({ valor, disabled, alElegir }: Props) {
  return (
    <fieldset className="grid min-w-0 gap-1.5" disabled={disabled}>
      <legend className="mb-1.5 text-(length:--text-sm) font-medium text-(--color-ink)">
        Tipo de proyecto
      </legend>
      <div className="grid grid-cols-2 gap-2">
        {TIPOS.map(({ valor: tipo, etiqueta, Icono }) => (
          <label
            key={tipo}
            className="relative flex min-h-20 min-w-0 flex-col items-center justify-center gap-1.5 rounded-(--radius-md) border border-(--color-line-strong) bg-(--color-surface) p-2 text-center text-(length:--text-sm) has-checked:border-(--color-primario) has-checked:bg-(--color-primario-soft) has-checked:font-medium has-checked:text-(--color-primario-ink) has-focus-visible:shadow-(--shadow-focus) has-disabled:opacity-60"
          >
            <input
              type="radio"
              name="origen"
              value={tipo}
              className="absolute inset-0 cursor-pointer appearance-none rounded-(--radius-md) outline-none disabled:cursor-default"
              checked={valor === tipo}
              onChange={() => {
                alElegir(tipo)
              }}
            />
            <Icono aria-hidden className="size-6" />
            <span className="break-words">{etiqueta}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
