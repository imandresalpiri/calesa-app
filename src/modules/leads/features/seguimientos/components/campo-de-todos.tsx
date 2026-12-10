'use client'

import { SearchIcon, XIcon } from 'lucide-react'
import { useId } from 'react'
import { AVISO_DE_BUSQUEDA_CORTA } from '@/shared/lib/filtros/busqueda-en-un-bloque'
import type { BusquedaDelBloque } from '@/shared/ui/ficha-en-bloques/use-busqueda-del-bloque'
import { Input } from '@/shared/ui/input'

type Props = {
  busqueda: BusquedaDelBloque
}

// El campo de «Ver todos los seguimientos» (`?q=`): fijo arriba de la lista (se queda arriba al desplazarla), siempre abierto. Como la lupa
// de un bloque, busca desde 2 caracteres, 300 ms después de la última tecla, y con 1 dice «Escribe 2 o más». La «×» borra lo escrito y
// deja el foco en el campo; Esc cierra el drawer, como siempre.
export function CampoDeTodos({ busqueda }: Props) {
  const { campo, texto, corto, alCambiar, limpiar } = busqueda
  const idDelAviso = useId()
  return (
    <div className="bg-popover sticky -top-4 z-10 -mx-4 -mt-4 px-4 pt-4 pb-3">
      <div className="relative min-w-0">
        <SearchIcon
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-(--color-ink-faint)"
        />
        <Input
          ref={campo}
          type="search"
          aria-label="Buscar en los seguimientos"
          aria-describedby={idDelAviso}
          placeholder="Título, nota o tipo"
          autoComplete="off"
          className={`h-11 w-full pl-8 md:h-9 [&::-webkit-search-cancel-button]:hidden ${corto ? 'pr-40' : 'pr-12'}`}
          value={texto}
          onChange={(evento) => {
            alCambiar(evento.target.value)
          }}
        />
        <div className="absolute inset-y-0 right-0 flex items-center gap-1">
          <span
            id={idDelAviso}
            role="status"
            className="pointer-events-none max-w-24 truncate text-(length:--text-xs) text-(--color-ink-faint)"
          >
            {corto ? AVISO_DE_BUSQUEDA_CORTA : ''}
          </span>
          {texto !== '' ? (
            <button
              type="button"
              aria-label="Borrar lo escrito"
              className="flex size-[44px] shrink-0 items-center justify-center rounded-(--radius-md) text-(--color-ink-soft) outline-none hover:bg-(--color-surface-3) focus-visible:shadow-(--shadow-focus) md:size-9"
              onClick={limpiar}
            >
              <XIcon aria-hidden className="size-4" />
            </button>
          ) : null}
        </div>
      </div>
    </div>
  )
}
