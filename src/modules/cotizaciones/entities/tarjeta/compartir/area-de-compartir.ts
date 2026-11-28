// La proporción del área de «Compartir la cotización»: la de lo que se ve en la vista de imagen. El área tiene la misma caja en las tres vistas
// y en el esqueleto (nada salta): el texto y el PDF se desplazan por dentro.
import type { EleccionDeImagen } from './lo-que-se-muestra'

// La tarjeta de la cotización: 960 × 512.
export const PROPORCION_DE_LA_TARJETA = 15 / 8

export type Medidas = { ancho: number; alto: number }

// Las fotos sin collage se ven en su grilla: la caja de la tarjeta. Con collage, la de su formato. Una plantilla de arte sin medidas (la
// personalizada sin guardar) usa la de la tarjeta.
export function proporcionDelArea(
  eleccion: EleccionDeImagen,
  { plantilla, collage }: { plantilla: Medidas | null; collage: Medidas | null },
): number {
  if (eleccion.tipo === 'plantilla' && plantilla !== null && plantilla.alto > 0) {
    return plantilla.ancho / plantilla.alto
  }
  if (eleccion.tipo === 'fotos' && collage !== null && collage.alto > 0) {
    return collage.ancho / collage.alto
  }
  return PROPORCION_DE_LA_TARJETA
}
