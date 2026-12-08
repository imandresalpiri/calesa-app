// Las URL de los logos que dibujan las celdas de una o más geometrías (la tarjeta y su hermana): cada una una vez, en orden, sin la muestra de las cifras de
// ejemplo (`''`). Lo que bajan el PDF y la imagen; una tarjeta sin celda de logo no pide nada.
import type { Geometria } from './geometria-de-la-tarjeta'

export function urlsDeLosLogos(geometrias: readonly Pick<Geometria, 'celdas'>[]): string[] {
  const urls = new Set<string>()
  for (const g of geometrias) {
    for (const c of g.celdas) {
      if (c.contenido.tipo === 'logo' && c.contenido.url !== '') urls.add(c.contenido.url)
    }
  }
  return [...urls]
}
