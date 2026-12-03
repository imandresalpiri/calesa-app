'use client'

import type { CSSProperties, ReactNode } from 'react'
import { cn } from 'cn'
import { Bloque } from '@/shared/ui/bloque'
import { gruposDeLasTarjetas, lugarDibujado } from '@/shared/lib/acomodo/alineacion'
import type { CampoDelModelo, ControlColocado, TarjetaColocada } from '@/shared/lib/acomodo/modelo'
import type { PiezaEnLaRejilla } from '@/shared/lib/rejilla/rejilla'
import { ControlesDeLaTarjeta, claseDelBloque } from './controles-de-la-tarjeta'

type Props<C extends CampoDelModelo> = {
  // En orden de lectura (`aplicarElAcomodo()`): así va el DOM, el foco al primer error y la vista angosta.
  tarjetas: readonly TarjetaColocada<C>[]
  dibujarControl: (control: ControlColocado<C>, tarjeta: TarjetaColocada<C>) => ReactNode
  // El editor: lo suyo alrededor del bloque (elegir, bordes, «⋯»), dentro del lugar donde se dibuja la tarjeta.
  dibujarTarjeta?: (
    tarjeta: TarjetaColocada<C>,
    bloque: ReactNode,
    dibujada: PiezaEnLaRejilla,
  ) => ReactNode
  // El editor: las pistas de las filas dibujadas, con las vacías a la vista; el alta, filas a la medida de lo que llevan.
  pistas?: string
  // El editor: lo que dice una tarjeta sin controles (el alta no la dibuja).
  sinControles?: string
  // El editor: la rejilla se deja medir y recibe lo que se suelta (`data-rejilla`, `ref`), cada tarjeta es una pieza (`data-pieza`) y encima va la marca
  // de soltar.
  lienzo?: { rejilla: string; ref: (nodo: HTMLElement | null) => void; marca: ReactNode }
}

// El lugar de la tarjeta en la rejilla de 12, por variables: desde 64 rem de ancho del formulario; debajo, una columna en orden de lectura.
const LUGAR =
  'relative grid min-w-0 @min-[64rem]/alta:[grid-column:var(--columna)/span_var(--ancho)] @min-[64rem]/alta:[grid-row:var(--fila)/span_var(--alto)]'

const variablesDelLugar = (lugar: PiezaEnLaRejilla) =>
  ({
    '--columna': String(lugar.posicion.columna),
    '--fila': String(lugar.posicion.fila),
    '--ancho': String(lugar.ancho),
    '--alto': String(lugar.alto),
  }) as CSSProperties

// Las tarjetas de un alta («Nuevo lead», el alta de vehículo) en su rejilla libre (docs/GLOSARIO.md › «Acomodo del alta»): un `<Bloque>` por tarjeta, en una columna y desde 64 rem
// del ancho del formulario (`@container/alta`) en 12, cada una en su lugar; nada se corre. Con tarjetas arriba y abajo, las de abajo
// van después de las de arriba (`gruposDeLasTarjetas()`). Dentro, sus controles (`<ControlesDeLaTarjeta>`).
// La dibujan el alta (con sus controles) y el lienzo del editor (con controles de muestra).
export function RejillaDelAlta<C extends CampoDelModelo>({
  tarjetas,
  dibujarControl,
  dibujarTarjeta,
  pistas,
  sinControles,
  lienzo,
}: Props<C>) {
  const grupos = gruposDeLasTarjetas(tarjetas)
  return (
    <div
      ref={lienzo?.ref}
      data-rejilla={lienzo?.rejilla}
      className={cn(
        'grid grid-cols-[minmax(0,1fr)] gap-4 @min-[64rem]/alta:grid-cols-12 @min-[64rem]/alta:[grid-template-rows:var(--filas)]',
        lienzo && 'relative',
      )}
      style={pistas ? ({ '--filas': pistas } as CSSProperties) : undefined}
    >
      {tarjetas.map((tarjeta) => {
        const dibujada = lugarDibujado(tarjeta, grupos)
        const bloque = (
          <Bloque
            titulo={tarjeta.titulo}
            {...(tarjeta.nota ? { descripcion: tarjeta.nota } : {})}
            className={claseDelBloque(tarjeta.controles)}
          >
            <ControlesDeLaTarjeta
              controles={tarjeta.controles}
              dibujar={(control) => dibujarControl(control, tarjeta)}
              sinControles={sinControles}
            />
          </Bloque>
        )
        return (
          <div
            key={tarjeta.id}
            data-tarjeta-del-alta={tarjeta.id}
            data-pieza={lienzo ? '' : undefined}
            className={LUGAR}
            style={variablesDelLugar(dibujada)}
          >
            {dibujarTarjeta ? dibujarTarjeta(tarjeta, bloque, dibujada) : bloque}
          </div>
        )
      })}
      {lienzo?.marca}
    </div>
  )
}
