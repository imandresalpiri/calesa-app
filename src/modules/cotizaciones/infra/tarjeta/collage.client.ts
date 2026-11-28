// El collage de «Fotos del vehículo» como una sola imagen PNG, armado en el navegador con un `<canvas>` simple (no hace falta el motor del
// editor de artes): fondo blanco y cada foto recortada tipo cover en su celda. Las fotos llegan como blobs de las rutas del mismo origen, así el
// lienzo no queda «manchado» y exporta.
import { recorteQueCubre, type CeldaEnPixeles } from '../../entities/tarjeta/compartir/collage'
import type { Medidas } from '../../entities/tarjeta/compartir/area-de-compartir'

export async function armarElCollage(
  fotos: readonly Blob[],
  celdas: readonly CeldaEnPixeles[],
  formato: Medidas,
): Promise<Blob> {
  const imagenes = await Promise.all(fotos.map((foto) => createImageBitmap(foto)))
  try {
    const lienzo = document.createElement('canvas')
    lienzo.width = formato.ancho
    lienzo.height = formato.alto
    const pintor = lienzo.getContext('2d')
    if (pintor === null) throw new Error('Sin lienzo para armar el collage.')
    pintor.fillStyle = '#ffffff'
    pintor.fillRect(0, 0, lienzo.width, lienzo.height)
    celdas.forEach((celda, i) => {
      const imagen = imagenes[i]
      if (imagen === undefined) return
      const r = recorteQueCubre({ ancho: imagen.width, alto: imagen.height }, celda)
      pintor.drawImage(imagen, r.x, r.y, r.ancho, r.alto, celda.x, celda.y, celda.ancho, celda.alto)
    })
    return await new Promise<Blob>((resolver, rechazar) => {
      lienzo.toBlob((png) => {
        if (png === null) rechazar(new Error('No se pudo armar el collage.'))
        else resolver(png)
      }, 'image/png')
    })
  } finally {
    for (const imagen of imagenes) imagen.close()
  }
}
