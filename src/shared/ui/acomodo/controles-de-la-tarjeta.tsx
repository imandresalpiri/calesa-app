import type { ReactNode } from 'react'
import { cn } from 'cn'
import { repartoDe, type RepartoDeLaTarjeta } from '@/shared/lib/acomodo/alineacion'
import type { AnchoDelCampo } from '@/shared/lib/acomodo/forma'
import type { CampoDelModelo, ControlColocado } from '@/shared/lib/acomodo/modelo'
import type { Alineacion } from '@/shared/lib/rejilla/grupos'

// Lo que ocupa cada control en la sub-rejilla de 6 de su tarjeta; en una tarjeta de menos de 28 rem, todos a lo ancho.
const ANCHO: Readonly<Record<AnchoDelCampo, string>> = {
  tercio: '@min-[28rem]/tarjeta:col-span-2',
  mitad: '@min-[28rem]/tarjeta:col-span-3',
  entera: '@min-[28rem]/tarjeta:col-span-6',
}

const SUB_REJILLA = 'grid grid-cols-[minmax(0,1fr)] gap-4 @min-[28rem]/tarjeta:grid-cols-6'

// Dónde queda lo que le sobra a una tarjeta más alta que sus controles, con alguno abajo: encima de todos o entre los dos grupos.
const SOBRANTE: Readonly<Record<Exclude<RepartoDeLaTarjeta, 'arriba'>, string>> = {
  abajo: 'content-end',
  dos_grupos: 'content-between gap-4',
}

// El `<Bloque>` de la tarjeta: con algún control abajo, su cuerpo se queda con todo el alto; si no, el de siempre.
export const claseDelBloque = (controles: readonly { alineacion: Alineacion }[]): string =>
  repartoDe(controles) === 'arriba' ? 'content-start' : 'grid-rows-[auto_1fr]'

type Props<C extends CampoDelModelo> = {
  // En su orden de lectura (`colocarLasTarjetas()`): los de arriba primero.
  controles: readonly ControlColocado<C>[]
  dibujar: (control: ControlColocado<C>) => ReactNode
  // Lo que dice una tarjeta sin controles.
  sinControles?: string | undefined
}

// Los controles de una tarjeta, en orden, en una sub-rejilla de 6; con controles arriba y abajo, una por grupo (docs/GLOSARIO.md › «Acomodo del alta»):
// van en flujo, sin una fila propia, y lo que sobra queda en medio.
export function ControlesDeLaTarjeta<C extends CampoDelModelo>({
  controles,
  dibujar,
  sinControles,
}: Props<C>) {
  const reparto = repartoDe(controles)
  const deUnLado = (lado: Alineacion) =>
    controles
      .filter((c) => c.alineacion === lado)
      .map((control) => (
        <div
          key={control.clave}
          data-control-del-alta={control.clave}
          className={cn(
            'grid min-w-0',
            lado === 'abajo' ? 'content-end' : 'content-start',
            ANCHO[control.ancho],
          )}
        >
          {dibujar(control)}
        </div>
      ))
  if (reparto === 'arriba') {
    return (
      <div className="@container/tarjeta min-w-0">
        <div className={SUB_REJILLA}>
          {controles.length === 0 && sinControles ? (
            <p className="text-(length:--text-sm) text-(--color-ink-soft) @min-[28rem]/tarjeta:col-span-6">
              {sinControles}
            </p>
          ) : null}
          {deUnLado('arriba')}
        </div>
      </div>
    )
  }
  return (
    <div
      className={cn('@container/tarjeta grid min-w-0 grid-cols-[minmax(0,1fr)]', SOBRANTE[reparto])}
    >
      {reparto === 'dos_grupos' ? (
        <div data-grupo-de-campos="arriba" className={SUB_REJILLA}>
          {deUnLado('arriba')}
        </div>
      ) : null}
      <div data-grupo-de-campos="abajo" className={SUB_REJILLA}>
        {deUnLado('abajo')}
      </div>
    </div>
  )
}
