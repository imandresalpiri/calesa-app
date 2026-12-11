'use client'

import { CheckIcon } from 'lucide-react'
import { cn } from 'cn'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { useElegirRepuesto } from '../hooks/use-elegir-repuesto'

type Opcion = { id: string; descripcion: string }

type Props = {
  nombre: string
  etiqueta: string
  // `''` = sin repuesto.
  valor: string
  repuestos: readonly Opcion[]
  alElegir: (id: string) => void
  error?: string
  disabled: boolean
}

function OpcionDeRepuesto({
  id,
  fila,
  elegida,
  activa,
  disabled,
  alTocar,
}: {
  id: string
  fila: Opcion
  elegida: boolean
  activa: boolean
  disabled: boolean
  alTocar: () => void
}) {
  return (
    <li role="presentation" className="min-w-0">
      <div
        id={id}
        role="option"
        aria-selected={elegida}
        aria-disabled={disabled ? true : undefined}
        className={cn(
          'flex min-h-11 cursor-pointer items-center justify-between gap-2 rounded-(--radius-sm) px-2 py-1.5 hover:bg-(--color-surface-2) aria-disabled:cursor-default aria-selected:bg-(--color-primario-soft)',
          activa && 'shadow-(--shadow-focus)',
        )}
        onMouseDown={(evento) => {
          // El foco se queda en el buscador hasta que se elige.
          evento.preventDefault()
        }}
        onClick={() => {
          if (!disabled) alTocar()
        }}
      >
        <span className="min-w-0 break-words">{fila.descripcion}</span>
        {elegida ? <CheckIcon aria-hidden className="size-4 shrink-0" /> : null}
      </div>
    </li>
  )
}

// El repuesto de la compra, de una lista siempre a la vista con su buscador (`role="combobox"` + `listbox`): escribir filtra, ↑ ↓ marcan, Enter elige (nunca envía el formulario) y el clic
// también. Los repuestos son los del proyecto, ya leídos por la página: no se pide nada. El alto de la lista es fijo (lo que cambia adentro no mueve lo de abajo).
export function ElegirRepuesto({
  nombre,
  etiqueta,
  valor,
  repuestos,
  alElegir,
  error,
  disabled,
}: Props) {
  const { id, idDe, texto, escribir, filas, activa, marcar, idActiva, elegir, teclear } =
    useElegirRepuesto({ repuestos, alElegir, disabled })
  const idError = error ? `${nombre}-error` : undefined

  return (
    <div className="grid gap-1.5">
      <Label htmlFor={nombre}>{etiqueta}</Label>
      <Input
        id={nombre}
        name={nombre}
        role="combobox"
        aria-expanded
        aria-controls={id}
        aria-autocomplete="list"
        aria-activedescendant={idActiva}
        aria-invalid={error ? true : undefined}
        aria-describedby={idError}
        autoComplete="off"
        className="h-11 md:h-9"
        placeholder="Busca por descripción"
        disabled={disabled}
        value={texto}
        onChange={(evento) => {
          escribir(evento.target.value)
        }}
        onKeyDown={teclear}
      />
      {error ? (
        <p id={idError} className="text-(length:--text-sm) text-(--color-peligro-ink)">
          {error}
        </p>
      ) : null}
      <div className="h-44 overflow-y-auto rounded-(--radius-md) border border-(--color-line-strong) bg-(--color-surface)">
        <ul
          id={id}
          role="listbox"
          aria-label="Repuestos para elegir"
          className={cn('grid content-start', filas.length > 0 && 'p-1')}
        >
          {filas.map((fila, i) => (
            <OpcionDeRepuesto
              key={fila.id === '' ? 'sin-repuesto' : fila.id}
              id={idDe(i)}
              fila={fila}
              elegida={fila.id === valor}
              activa={i === activa}
              disabled={disabled}
              alTocar={() => {
                marcar(i)
                elegir(i)
              }}
            />
          ))}
        </ul>
        {filas.length === 0 ? (
          <p className="p-4 text-center text-(length:--text-sm) text-(--color-ink-soft)">
            Ningún repuesto coincide con «{texto.trim()}».
          </p>
        ) : null}
      </div>
    </div>
  )
}
