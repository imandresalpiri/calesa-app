'use client'

import { useId, type ReactNode } from 'react'
import { cn } from 'cn'

// `icono`: lo dibuja quien llama (un `<IconoDelCatalogo>`), así este control no carga el catálogo en cada pantalla que lo usa.
type Opcion<Valor extends string> = { valor: Valor; etiqueta: string; icono?: ReactNode }

type Props<Valor extends string> = {
  etiqueta: string
  ayuda?: string
  opciones: readonly Opcion<Valor>[]
  valor: Valor | null
  alCambiar: (valor: Valor) => void
  deshabilitado?: boolean
  // Las que no se pueden elegir ahora (el resto sí): apagadas a la vista. El motivo lo dice quien llama, en `ayuda`.
  apagadas?: readonly Valor[]
  // «segmentos» (de fábrica): una barra para pocas opciones cortas. «chips»: pastillas sueltas que bajan de renglón (más opciones, con icono).
  forma?: 'segmentos' | 'chips'
  // El id del radio elegido o, sin elección, del primero: lo que enfoca quien lleva el foco a este control.
  id?: string
  // El motivo, debajo. El radio con `id` lleva `aria-invalid`: es el que encuentra `enfocarPrimerError`.
  error?: string
}

const PIEL = {
  segmentos: {
    lista:
      'inline-flex w-fit max-w-full flex-wrap gap-1 rounded-(--radius-md) bg-(--color-paper-dim) p-1',
    opcion: cn(
      'rounded-(--radius-sm) text-(--color-ink-soft)',
      'peer-checked:bg-(--color-surface) peer-checked:font-medium peer-checked:text-(--color-ink) peer-checked:shadow-(--shadow-sm)',
    ),
  },
  chips: {
    lista: 'flex flex-wrap gap-2',
    opcion: cn(
      'rounded-full border border-(--color-line) bg-(--color-surface) text-(--color-ink-soft)',
      'peer-checked:border-(--color-primario) peer-checked:bg-(--color-primario-soft) peer-checked:font-medium peer-checked:text-(--color-ink)',
    ),
  },
} as const

// Elegir una entre pocas opciones a la vista (tema, densidad, el tipo de un lead). Son radios nativos con otra piel:
// las flechas, el foco y el lector de pantalla funcionan sin escribir nada.
export function Opciones<Valor extends string>({
  etiqueta,
  ayuda,
  opciones,
  valor,
  alCambiar,
  deshabilitado,
  apagadas,
  forma = 'segmentos',
  id,
  error,
}: Props<Valor>) {
  const grupo = useId()
  const idDelError = error ? `${grupo}-error` : undefined
  const conId = opciones.some((o) => o.valor === valor) ? valor : (opciones[0]?.valor ?? null)
  const piel = PIEL[forma]

  return (
    <fieldset className="grid gap-1.5" disabled={deshabilitado}>
      <legend className="mb-1.5 text-(length:--text-sm) font-medium text-(--color-ink)">
        {etiqueta}
      </legend>
      <div className={piel.lista}>
        {opciones.map((opcion) => {
          const apagada = apagadas?.includes(opcion.valor) ?? false
          return (
            <label
              key={opcion.valor}
              className={apagada ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}
            >
              <input
                type="radio"
                name={grupo}
                value={opcion.valor}
                id={opcion.valor === conId ? id : undefined}
                checked={valor === opcion.valor}
                disabled={apagada || undefined}
                aria-invalid={error && opcion.valor === conId ? true : undefined}
                aria-describedby={idDelError}
                className="peer sr-only"
                onChange={() => {
                  if (!apagada) alCambiar(opcion.valor)
                }}
              />
              <span
                className={cn(
                  'flex min-h-11 items-center gap-1.5 px-3 text-(length:--text-sm) md:min-h-8',
                  piel.opcion,
                  'peer-focus-visible:shadow-(--shadow-focus)',
                )}
              >
                {opcion.icono}
                {opcion.etiqueta}
              </span>
            </label>
          )
        })}
      </div>
      {error ? (
        <p id={idDelError} className="text-(length:--text-sm) text-(--color-peligro-ink)">
          {error}
        </p>
      ) : null}
      {ayuda ? <p className="text-(length:--text-sm) text-(--color-ink-faint)">{ayuda}</p> : null}
    </fieldset>
  )
}
