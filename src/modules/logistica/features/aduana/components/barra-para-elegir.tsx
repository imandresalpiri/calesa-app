'use client'

import { useEffect, useRef, type RefObject } from 'react'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { textoDeElegidos } from '../../../entities/aduana/para-elegir'
import type { VehiculosParaDeclarar } from '../hooks/use-vehiculos-para-declarar'

type Props = {
  lista: VehiculosParaDeclarar
  refDeLaLista: RefObject<HTMLUListElement | null>
  elegidos: number
  alQuitarTodos: () => void
}

// Lo de arriba de la lista: el buscador, «Sólo sin declaración» y cuántos van elegidos. ↓ en el buscador entra a la lista.
export function BarraParaElegir({ lista, refDeLaLista, elegidos, alQuitarTodos }: Props) {
  const refDelBuscador = useRef<HTMLInputElement>(null)
  // El botón que abrió el paso ya no está: el foco va al buscador. Con el dedo no, que el teclado taparía la lista.
  useEffect(() => {
    if (window.matchMedia('(pointer: fine)').matches) {
      refDelBuscador.current?.focus()
    }
  }, [])
  return (
    <>
      <Input
        ref={refDelBuscador}
        type="search"
        aria-label="Buscar por título, VIN o lote"
        placeholder="Buscar por título, VIN o lote"
        autoComplete="off"
        className="h-11 shrink-0 md:h-9"
        value={lista.texto}
        onChange={(evento) => {
          lista.escribir(evento.target.value)
        }}
        onKeyDown={(evento) => {
          if (evento.key === 'ArrowDown') {
            evento.preventDefault()
            refDeLaLista.current?.focus()
          }
        }}
      />
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-2">
        <Button
          type="button"
          variant={lista.soloSinDeclaracion ? 'secondary' : 'outline'}
          className="h-11 rounded-full md:h-8"
          aria-pressed={lista.soloSinDeclaracion}
          onClick={() => {
            lista.filtrar(!lista.soloSinDeclaracion)
          }}
        >
          Sólo sin declaración
        </Button>
        <span className="flex items-center gap-1">
          <span role="status" className="text-(length:--text-sm) text-(--color-ink-soft)">
            {textoDeElegidos(elegidos)}
          </span>
          <Button
            type="button"
            variant="ghost"
            className="h-11 md:h-8"
            disabled={elegidos === 0}
            onClick={alQuitarTodos}
          >
            Quitar todos
          </Button>
        </span>
      </div>
    </>
  )
}
