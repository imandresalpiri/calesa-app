import type { ReactNode } from 'react'
import { separarLaDestacada, type DatosDeLaTarjeta } from '../../../entities/tarjetas-de-la-ficha'
import { ConRanura } from './con-ranura'
import { FilaDeTarjetas } from './fila-de-tarjetas'
import type { PropsDeLasTarjetasDeLaFicha } from './tipos'

type Props = Pick<
  PropsDeLasTarjetasDeLaFicha,
  'etiqueta' | 'etiquetaDeLaDestacada' | 'bajoLaDestacada' | 'filas' | 'verMas' | 'textoDeVerMas'
> & {
  // Cada tarjeta, igual en la ranura que en la fila (su `<li>` con `key`).
  tarjeta: (fila: DatosDeLaTarjeta) => ReactNode
}

// Las tarjetas de una ficha repartidas: la destacada en la ranura fija (con `etiquetaDeLaDestacada`) y las demás en la fila que se desliza.
export function FilaConDestacada({
  etiqueta,
  etiquetaDeLaDestacada,
  bajoLaDestacada,
  filas,
  verMas,
  textoDeVerMas,
  tarjeta,
}: Props) {
  const { destacada, resto } =
    etiquetaDeLaDestacada === undefined
      ? { destacada: null, resto: filas }
      : separarLaDestacada(filas)
  const fila =
    resto.length === 0 && verMas === null ? null : (
      <FilaDeTarjetas etiqueta={etiqueta} verMas={verMas} textoDeVerMas={textoDeVerMas}>
        {resto.map(tarjeta)}
      </FilaDeTarjetas>
    )
  if (destacada === null) {
    return fila
  }
  return (
    <ConRanura
      ranura={
        <ul aria-label={etiquetaDeLaDestacada} className="grid h-full grid-cols-[minmax(0,1fr)]">
          {tarjeta(destacada)}
        </ul>
      }
      debajo={bajoLaDestacada}
    >
      {fila}
    </ConRanura>
  )
}
