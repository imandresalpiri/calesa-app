import 'server-only'
import { conArchivo, leerLogos } from '@/modules/empresa'
import { urlPublica } from '@/shared/lib/almacen'
import type { VarianteDelLogoDeLaTarjeta } from '../../entities/variante-del-logo'

// Las variantes del logo que la tarjeta puede dibujar en una celda que elige una (glosario «Variante del logo»): las que tienen archivo, sin la Principal (va en
// `ContextoDeLaCotizacion.logo`), con la URL pública de `marca`. Va en `features/` porque cruza con `empresa`. `leerLogos()` va con `cache()`: una sola RPC por
// pedido. Nunca rechaza: si la lectura falla, nulas (se dibuja el Principal y el editor no avisa).
export async function leerVariantesDelLogo(): Promise<VarianteDelLogoDeLaTarjeta[] | null> {
  try {
    const logos = await leerLogos()
    if (!logos.ok) {
      console.error('[tarjeta] No se pudieron leer las variantes del logo.', logos.error)
      return null
    }
    return conArchivo(logos.data)
      .filter((v) => v.uso !== 'principal')
      .map((v) => ({ id: v.id, url: urlPublica('marca', v.ruta) }))
  } catch (error) {
    console.error('[tarjeta] No se pudieron leer las variantes del logo.', error)
    return null
  }
}
