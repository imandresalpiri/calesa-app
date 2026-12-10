'use client'

import { useId } from 'react'
import { conArchivo, type ListaDeLogos } from '../../../entities/logos'
import { MOTIVO_MENU_SIN_LOGO } from '../../../entities/motivos'
import { MiniaturaDeLogo } from '../../logos/components/miniatura-de-logo'

type Props = {
  logos: ListaDeLogos
  // El id de la lista elegido (`principal`, `oscuro` o el de una variante).
  elegido: string
  alElegir: (id: string) => void
  deshabilitado: boolean
  // Lo que la base rechazó del logo (22023, hint logo), debajo.
  motivo: string | null
}

// «Logo»: los logos de la empresa con archivo en miniatura sobre el damero, con su nombre; uno solo se elige (por defecto, el Principal). Son radios: las
// flechas cambian de uno a otro. Sin ninguno con archivo, apagado y el motivo, en el mismo lugar.
export function SelectorDeLogoDelMenu({ logos, elegido, alElegir, deshabilitado, motivo }: Props) {
  const grupo = useId()
  const conElArchivo = conArchivo(logos)
  const sinLogos = conElArchivo.length === 0
  return (
    <fieldset disabled={deshabilitado || sinLogos} className="grid min-w-0 gap-1.5">
      <legend className="mb-1.5 text-(length:--text-sm) font-medium text-(--color-ink)">
        Logo
      </legend>
      {sinLogos ? (
        <p className="text-(length:--text-sm) text-(--color-ink-faint)">{MOTIVO_MENU_SIN_LOGO}</p>
      ) : (
        <div className="grid grid-cols-[repeat(auto-fill,minmax(5rem,1fr))] gap-2">
          {conElArchivo.map((logo) => (
            <label
              key={logo.id}
              className="grid min-w-0 cursor-pointer justify-items-center gap-1 rounded-(--radius-md) p-1 text-center has-checked:bg-(--color-surface-2) has-checked:ring-2 has-checked:ring-(--color-ink) has-focus-visible:shadow-(--shadow-focus) has-disabled:cursor-not-allowed"
            >
              <input
                type="radio"
                name={grupo}
                value={logo.id}
                checked={elegido === logo.id}
                onChange={() => {
                  alElegir(logo.id)
                }}
                className="sr-only"
              />
              <MiniaturaDeLogo variante={logo} alt="" />
              <span className="w-full truncate text-(length:--text-xs) text-(--color-ink-soft)">
                {logo.nombre}
              </span>
            </label>
          ))}
        </div>
      )}
      {motivo === null ? null : (
        <p role="alert" className="text-(length:--text-sm) text-(--color-peligro-ink)">
          {motivo}
        </p>
      )}
    </fieldset>
  )
}
