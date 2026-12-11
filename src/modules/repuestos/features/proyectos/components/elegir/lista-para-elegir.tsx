'use client'

import { cn } from 'cn'
import { useEffect, useId, type ReactNode } from 'react'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { EstadoDeLaLista } from '@/shared/ui/lista-para-elegir/estado-de-la-lista'
import type { ListaParaElegirDe } from '../../hooks/use-lista-para-elegir'

export const HAY_MAS = 'Hay más: escribe para acotar.'

type Props<T extends { id: string }> = {
  // La etiqueta del buscador y el nombre de la lista (distintos: cada uno se nombra solo).
  etiqueta: string
  nombreDeLaLista: string
  // El `id` y el `name` del buscador: ahí va el foco si el envío rechaza el campo.
  nombre: string
  marcador: string
  // El `data-elige` del campo: adonde vuelve el foco al cerrar el alta abierta desde él.
  elige?: string
  error?: string
  disabled: boolean
  lista: ListaParaElegirDe<T>
  deshabilitada?: (fila: T) => boolean
  dibujar: (fila: T) => ReactNode
  // Lo que se toca de una fila fuera de la opción (un enlace): dentro de una opción no habría forma de llegar.
  debajo?: (fila: T) => ReactNode
  // Lo que se dice sin filas.
  vacio: ReactNode
  minimo: string
  // El alto de la lista, fijo: lo que cambia adentro no mueve lo de abajo.
  alto: string
}

function textoDeAbajo<T>(lista: ListaParaElegirDe<T>, minimo: string): string {
  if (lista.faltaTexto) return minimo
  if (lista.error) return ''
  if (lista.cargando) return 'Buscando…'
  return lista.hayMas ? HAY_MAS : ''
}

function Opciones<T extends { id: string }>({
  id,
  idDe,
  nombreDeLaLista,
  lista,
  disabled,
  deshabilitada = () => false,
  dibujar,
  debajo,
}: Props<T> & { id: string; idDe: (i: number) => string }) {
  return (
    <ul
      id={id}
      role="listbox"
      aria-label={nombreDeLaLista}
      aria-busy={lista.cargando}
      className={cn('grid content-start', lista.filas.length > 0 && 'p-1')}
    >
      {lista.filas.map((fila, i) => (
        <li key={fila.id} role="presentation" className="min-w-0">
          <div
            id={idDe(i)}
            role="option"
            aria-selected={i === lista.activa}
            aria-disabled={disabled || deshabilitada(fila) ? true : undefined}
            className="min-h-11 cursor-pointer rounded-(--radius-sm) px-2 py-1.5 hover:bg-(--color-surface-2) aria-disabled:cursor-default aria-selected:bg-(--color-primario-soft)"
            onMouseDown={(evento) => {
              // El foco se queda en el buscador hasta que se elige.
              evento.preventDefault()
            }}
            onClick={() => {
              if (!disabled) lista.elegir(fila)
            }}
          >
            {dibujar(fila)}
          </div>
          {debajo?.(fila)}
        </li>
      ))}
    </ul>
  )
}

// Un buscador con su lista siempre a la vista (`role="listbox"`): ↑/↓ marcan, Enter elige, el clic también. Resuelve cargando, sin filas, error con
// «Reintentar» (lo escrito queda) y, con más de una página, pide acotar.
export function ListaParaElegir<T extends { id: string }>(props: Props<T>) {
  const { etiqueta, nombre, lista, error } = props
  const id = useId()
  const idDe = (i: number) => `${id}-${String(i)}`
  const idActiva = lista.activa < 0 ? undefined : idDe(lista.activa)
  const idError = error ? `${nombre}-error` : undefined
  useEffect(() => {
    if (idActiva) {
      document.getElementById(idActiva)?.scrollIntoView({ block: 'nearest' })
    }
  }, [idActiva])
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
        data-elige={props.elige}
        className="h-11 md:h-9"
        placeholder={props.marcador}
        disabled={props.disabled}
        value={lista.texto}
        onChange={(evento) => {
          lista.escribir(evento.target.value)
        }}
        onKeyDown={lista.teclear}
      />
      {error ? (
        <p id={idError} className="text-(length:--text-sm) text-(--color-peligro-ink)">
          {error}
        </p>
      ) : null}
      <div
        data-lista-para-elegir=""
        className={cn(
          'overflow-y-auto rounded-(--radius-md) border border-(--color-line-strong) bg-(--color-surface)',
          props.alto,
        )}
      >
        <Opciones {...props} id={id} idDe={idDe} />
        <EstadoDeLaLista
          error={lista.error}
          hayFilas={lista.filas.length > 0}
          esperando={!lista.leida || lista.cargando}
          vacio={props.vacio}
          alReintentar={lista.reintentar}
        />
      </div>
      <p role="status" className="min-h-5 text-(length:--text-sm) text-(--color-ink-soft)">
        {textoDeAbajo(lista, props.minimo)}
      </p>
    </div>
  )
}
