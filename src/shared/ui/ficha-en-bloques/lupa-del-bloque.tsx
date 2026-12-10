'use client'

import { SearchIcon, XIcon } from 'lucide-react'
import { useEffect, useId, useRef } from 'react'
import { AVISO_DE_BUSQUEDA_CORTA } from '@/shared/lib/filtros/busqueda-en-un-bloque'
import { Input } from '../input'
import type { BusquedaDelBloque } from './use-busqueda-del-bloque'

type Props = {
  // El nombre del bloque, como lo dice su título («Seguimiento»): «Buscar en Seguimiento».
  bloque: string
  // Qué se puede buscar («Título, nota o tipo»).
  marcador: string
  busqueda: BusquedaDelBloque
}

const BOTON =
  'flex size-[44px] shrink-0 items-center justify-center rounded-(--radius-md) text-(--color-ink-soft) outline-none hover:bg-(--color-surface-3) focus-visible:shadow-(--shadow-focus) md:size-8'

// La lupa de la cabecera de un bloque (`docs/GLOSARIO.md` › «Búsqueda en un bloque»), junto al título. Abierta, el campo y su «×» se sobreponen
// a la fila del título (`FILA_CON_LUPA`: el `h2` queda invisible pero sigue nombrando la región), así que el bloque no cambia de alto.
// Esc o «×» la cierran y el foco vuelve a la lupa; al abrirla, el foco va al campo. Con 1 carácter el campo dice «Escribe 2 o más».
export function LupaDelBloque({ bloque, marcador, busqueda }: Props) {
  const { abierta, campo } = busqueda
  const lupa = useRef<HTMLButtonElement>(null)
  // Se abrió con la lupa (no por la URL al llegar): el foco va al campo. Se cerró con Esc o «×»: vuelve a la lupa.
  const enfocarElCampo = useRef(false)
  const volverALaLupa = useRef(false)
  const idDelAviso = useId()
  useEffect(() => {
    if (abierta && enfocarElCampo.current) {
      enfocarElCampo.current = false
      campo.current?.focus()
    }
    if (!abierta && volverALaLupa.current) {
      volverALaLupa.current = false
      lupa.current?.focus()
    }
  }, [abierta, campo])
  const cerrar = () => {
    volverALaLupa.current = true
    busqueda.cerrar()
  }
  return (
    <>
      <button
        ref={lupa}
        type="button"
        aria-label={`Buscar en ${bloque}`}
        aria-expanded={abierta}
        className={`${BOTON} ${abierta ? 'invisible' : ''}`}
        onClick={() => {
          enfocarElCampo.current = true
          busqueda.abrir()
        }}
      >
        <SearchIcon aria-hidden className="size-4" />
      </button>
      {abierta ? (
        <div data-lupa-abierta className="absolute inset-0 flex min-w-0 items-center gap-1">
          <div className="relative min-w-0 grow">
            <SearchIcon
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-(--color-ink-faint)"
            />
            <Input
              ref={campo}
              type="search"
              aria-label={`Buscar en ${bloque}`}
              aria-describedby={idDelAviso}
              placeholder={marcador}
              autoComplete="off"
              className={`h-11 w-full pl-8 md:h-8 [&::-webkit-search-cancel-button]:hidden ${busqueda.corto ? 'pr-28' : 'pr-2.5'}`}
              value={busqueda.texto}
              onChange={(evento) => {
                busqueda.alCambiar(evento.target.value)
              }}
              onKeyDown={(evento) => {
                if (evento.key === 'Escape') {
                  evento.preventDefault()
                  evento.stopPropagation()
                  cerrar()
                }
              }}
            />
            <span
              id={idDelAviso}
              role="status"
              className="pointer-events-none absolute top-1/2 right-2.5 max-w-24 -translate-y-1/2 truncate text-(length:--text-xs) text-(--color-ink-faint)"
            >
              {busqueda.corto ? AVISO_DE_BUSQUEDA_CORTA : ''}
            </span>
          </div>
          <button type="button" aria-label="Cerrar la búsqueda" className={BOTON} onClick={cerrar}>
            <XIcon aria-hidden className="size-4" />
          </button>
        </div>
      ) : null}
    </>
  )
}
