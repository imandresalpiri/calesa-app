'use client'

import type { CSSProperties, ReactNode } from 'react'
import { cn } from 'cn'
import { Bloque } from '@/shared/ui/bloque'
import type { AnchoDelCampo } from '@/shared/lib/acomodo/forma'
import type { CampoDelModelo, ControlColocado, TarjetaColocada } from '@/shared/lib/acomodo/modelo'

type Props<C extends CampoDelModelo> = {
  // En orden de lectura (`aplicarElAcomodo()`): así va el DOM, el foco al primer error y la vista angosta.
  tarjetas: readonly TarjetaColocada<C>[]
  dibujarControl: (control: ControlColocado<C>, tarjeta: TarjetaColocada<C>) => ReactNode
  // El editor: lo suyo alrededor del bloque (elegir, bordes, «⋯»), dentro del lugar de la tarjeta.
  dibujarTarjeta?: (tarjeta: TarjetaColocada<C>, bloque: ReactNode) => ReactNode
  // El editor: las pistas de las filas (`pistasDeLasFilas()`), con las vacías a la vista; el alta, filas a la medida de lo que llevan.
  pistas?: string
  // El editor: lo que dice una tarjeta sin controles (el alta no la dibuja).
  sinControles?: string
  // El editor: la rejilla se deja medir y recibe lo que se suelta (`data-rejilla`, `ref`), cada tarjeta es una pieza (`data-pieza`) y encima va la marca
  // de soltar.
  lienzo?: { rejilla: string; ref: (nodo: HTMLElement | null) => void; marca: ReactNode }
}

// Lo que ocupa cada control en la sub-rejilla de 6 de su tarjeta; en una tarjeta de menos de 28 rem, todos a lo ancho.
const ANCHO: Readonly<Record<AnchoDelCampo, string>> = {
  tercio: '@min-[28rem]/tarjeta:col-span-2',
  mitad: '@min-[28rem]/tarjeta:col-span-3',
  entera: '@min-[28rem]/tarjeta:col-span-6',
}

// El lugar de la tarjeta en la rejilla de 12, por variables: desde 64 rem de ancho del formulario; debajo, una columna en orden de lectura.
const LUGAR =
  'relative grid min-w-0 @min-[64rem]/alta:[grid-column:var(--columna)/span_var(--ancho)] @min-[64rem]/alta:[grid-row:var(--fila)/span_var(--alto)]'

const variablesDelLugar = ({ lugar }: TarjetaColocada) =>
  ({
    '--columna': String(lugar.posicion.columna),
    '--fila': String(lugar.posicion.fila),
    '--ancho': String(lugar.ancho),
    '--alto': String(lugar.alto),
  }) as CSSProperties

// Las tarjetas de un alta («Nuevo lead», el alta de vehículo) en su rejilla libre (docs/GLOSARIO.md › «Acomodo del alta»): un `<Bloque>` por tarjeta, en una columna y desde 64 rem
// del ancho del formulario (`@container/alta`) en 12, cada una en su lugar; nada se corre. Dentro, los controles en orden en una sub-rejilla de 6.
// La dibujan el alta (con sus controles) y el lienzo del editor (con controles de muestra).
export function RejillaDelAlta<C extends CampoDelModelo>({
  tarjetas,
  dibujarControl,
  dibujarTarjeta,
  pistas,
  sinControles,
  lienzo,
}: Props<C>) {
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
        const bloque = (
          <Bloque
            titulo={tarjeta.titulo}
            {...(tarjeta.nota ? { descripcion: tarjeta.nota } : {})}
            className="content-start"
          >
            <div className="@container/tarjeta min-w-0">
              <div className="grid grid-cols-[minmax(0,1fr)] gap-4 @min-[28rem]/tarjeta:grid-cols-6">
                {tarjeta.controles.length === 0 && sinControles ? (
                  <p className="text-(length:--text-sm) text-(--color-ink-soft) @min-[28rem]/tarjeta:col-span-6">
                    {sinControles}
                  </p>
                ) : null}
                {tarjeta.controles.map((control) => (
                  <div
                    key={control.clave}
                    data-control-del-alta={control.clave}
                    className={cn('grid min-w-0 content-start', ANCHO[control.ancho])}
                  >
                    {dibujarControl(control, tarjeta)}
                  </div>
                ))}
              </div>
            </div>
          </Bloque>
        )
        return (
          <div
            key={tarjeta.id}
            data-tarjeta-del-alta={tarjeta.id}
            data-pieza={lienzo ? '' : undefined}
            className={LUGAR}
            style={variablesDelLugar(tarjeta)}
          >
            {dibujarTarjeta ? dibujarTarjeta(tarjeta, bloque) : bloque}
          </div>
        )
      })}
      {lienzo?.marca}
    </div>
  )
}
