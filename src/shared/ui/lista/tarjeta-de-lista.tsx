'use client'

import type { ReactNode } from 'react'
import { cn } from 'cn'
import { EsquinaDeAcciones } from './esquina-de-acciones'
import { manejadoresDelClic, type DestinoDeLaFila } from './ir-desde-la-fila'
import { CLASES_DE_VISTO, useVistoDeLista } from './visto'

// `alAbrir` abre su resumen; `href` lleva a su ficha (con `<EnlaceDeLaFila>` en el nombre). Sin ninguno (la lista del equipo) la tarjeta no es
// un objetivo de clic.
type Props = DestinoDeLaFila & {
  abierta?: boolean
  // El id del registro, para su marca de «visto».
  idDeVisto?: string
  // El «⋯» y, si la lista las tiene, la casilla: objetivos propios de la tarjeta, fuera de la zona que abre. Van en su esquina de
  // arriba a la derecha (`<EsquinaDeAcciones>`); una tarjeta con foto arriba no los pasa acá: los pone sobre la foto.
  acciones?: ReactNode
  // El «⋯» flota en la esquina, sobre la tarjeta y sin columna propia (la de leads): el título reserva su hueco.
  accionesSobrepuestas?: boolean
  // Se estira al alto de su celda (una grilla con filas iguales, `auto-rows-fr`): todas las tarjetas de la lista miden lo mismo.
  estirada?: boolean
  // Borde de 2 px del color de éxito (la cotización final en las fichas): quien la usa lo dice además con texto.
  conBordeDeExito?: boolean
  children: ReactNode
}

function clasesDeLaTarjeta(como: {
  estirada: boolean
  seAbre: boolean
  abierta: boolean
  conBordeDeExito: boolean
}) {
  return cn(
    CLASES_DE_VISTO,
    '@container relative flex rounded-(--radius-card) border border-(--color-line) bg-(--color-surface) has-[[data-abre-resumen]:focus-visible]:bg-(--color-surface-2)',
    como.estirada ? 'h-full items-stretch' : 'items-start',
    como.seAbre && 'cursor-pointer',
    como.abierta && 'bg-(--color-surface-2)',
    como.conBordeDeExito && 'border-2 border-(--color-positivo)',
  )
}

// Una tarjeta de la lista en el celular. Mide lo que la pantalla (`min-w-0`) y es un `@container`: con el texto al 200 % la tarjeta
// mide menos de 16 rem y sus piezas se apilan en vez de ensanchar la página (`@max-[16rem]:…`). Un clic en cualquier parte la abre (su
// resumen o su ficha), salvo el de lo que tiene adentro (`esClicPropio`); con el teclado se alcanza el nombre (`<AbrirResumen>` o
// `<EnlaceDeLaFila>`). Una `<ul>` de
// tarjetas es `grid-cols-[minmax(0,1fr)]`: una columna `auto` empujaría el «⋯» fuera de la vista.
export function TarjetaDeLista({
  alAbrir,
  href,
  abierta = false,
  idDeVisto,
  acciones,
  accionesSobrepuestas = false,
  estirada = false,
  conBordeDeExito = false,
  children,
}: Props) {
  const visto = useVistoDeLista(idDeVisto)
  const destino: DestinoDeLaFila = href === undefined ? { alAbrir } : { href }
  return (
    <li className="min-w-0">
      <article
        data-state={abierta ? 'selected' : undefined}
        data-visto={visto ?? undefined}
        className={clasesDeLaTarjeta({
          estirada,
          seAbre: (alAbrir ?? href) !== undefined,
          abierta,
          conBordeDeExito,
        })}
        {...manejadoresDelClic(destino)}
      >
        <div className="grid min-h-11 min-w-0 flex-1 gap-2 p-3">{children}</div>
        {acciones ? (
          <EsquinaDeAcciones sobreImagen={accionesSobrepuestas}>{acciones}</EsquinaDeAcciones>
        ) : null}
      </article>
    </li>
  )
}
