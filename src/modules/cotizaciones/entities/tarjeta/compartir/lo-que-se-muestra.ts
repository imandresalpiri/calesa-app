// Qué muestra «Compartir la cotización» en las vistas de imagen y de PDF y qué ofrece su selector. Abre con la plantilla de arte por defecto
// de quien mira si todavía se ve en el origen y es del tipo de la vista; si no (se borró, ya no se ve, no hay), con la tarjeta de la cotización
// o el PDF de la cotización, sin avisar. Las plantillas llegan sin miniaturas: el selector dibuja nombres.
export type EleccionDeImagen =
  { tipo: 'plantilla'; id: string } | { tipo: 'tarjeta' } | { tipo: 'fotos' }
export type EleccionDePdf = { tipo: 'plantilla'; id: string } | { tipo: 'de_hoy' }
export type Eleccion = EleccionDeImagen | EleccionDePdf

export type PlantillaOfrecida = {
  id: string
  nombre: string
  ancho: number | null
  alto: number | null
}

// La primera página de un tipo (`TAMANO_DE_VER_MAS`), si había más, y la por defecto con su fila (puede no estar en la página).
export type PlantillasOfrecidas<P extends PlantillaOfrecida = PlantillaOfrecida> = {
  filas: readonly P[]
  hayMas: boolean
  porDefecto: P | null
}

export const ETIQUETA_DE_LA_TARJETA = 'Tarjeta de la cotización'
export const ETIQUETA_DE_LAS_FOTOS = 'Fotos del vehículo'
export const ETIQUETA_DEL_PDF_DE_HOY = 'PDF de la cotización'
export const ETIQUETA_DE_CREAR = 'Crear una nueva'
export const ETIQUETA_DE_VER_MAS = 'Ver más en Artes'

export const TARJETA: EleccionDeImagen = { tipo: 'tarjeta' }
export const FOTOS: EleccionDeImagen = { tipo: 'fotos' }
export const PDF_DE_HOY: EleccionDePdf = { tipo: 'de_hoy' }

export function imagenAlAbrir(plantillas: PlantillasOfrecidas): EleccionDeImagen {
  return plantillas.porDefecto === null
    ? TARJETA
    : { tipo: 'plantilla', id: plantillas.porDefecto.id }
}

export function pdfAlAbrir(plantillas: PlantillasOfrecidas): EleccionDePdf {
  return plantillas.porDefecto === null
    ? PDF_DE_HOY
    : { tipo: 'plantilla', id: plantillas.porDefecto.id }
}

// Las plantillas del selector: la página y, si no está en ella, la por defecto primero (siempre se puede volver a ella).
export function plantillasDelSelector<P extends PlantillaOfrecida>(
  plantillas: PlantillasOfrecidas<P>,
): P[] {
  const { filas, porDefecto } = plantillas
  if (porDefecto === null || filas.some((p) => p.id === porDefecto.id)) {
    return [...filas]
  }
  return [porDefecto, ...filas]
}

export type OpcionDelSelector =
  | { tipo: 'plantilla'; clave: string; etiqueta: string; eleccion: Eleccion }
  | { tipo: 'fija'; clave: string; etiqueta: string; eleccion: Eleccion }

export const claveDeLaEleccion = (eleccion: Eleccion): string =>
  eleccion.tipo === 'plantilla' ? `plantilla:${eleccion.id}` : eleccion.tipo

const deLasPlantillas = (plantillas: PlantillasOfrecidas): OpcionDelSelector[] =>
  plantillasDelSelector(plantillas).map((p) => {
    const eleccion: Eleccion = { tipo: 'plantilla', id: p.id }
    return { tipo: 'plantilla', clave: claveDeLaEleccion(eleccion), etiqueta: p.nombre, eleccion }
  })

const fija = (etiqueta: string, eleccion: Eleccion): OpcionDelSelector => ({
  tipo: 'fija',
  clave: claveDeLaEleccion(eleccion),
  etiqueta,
  eleccion,
})

// Las opciones de la imagen: las plantillas de arte, la tarjeta y, sólo con un vehículo con fotos, las fotos. Sin cotización no hay tarjeta y las fotos se
// ofrecen siempre (sin ellas, el área lo dice).
export function opcionesDeImagen({
  plantillas,
  conFotos,
  sinCotizacion = false,
}: {
  plantillas: PlantillasOfrecidas
  conFotos: boolean
  sinCotizacion?: boolean
}): OpcionDelSelector[] {
  if (sinCotizacion) {
    return [...deLasPlantillas(plantillas), fija(ETIQUETA_DE_LAS_FOTOS, FOTOS)]
  }
  const opciones = [...deLasPlantillas(plantillas), fija(ETIQUETA_DE_LA_TARJETA, TARJETA)]
  return conFotos ? [...opciones, fija(ETIQUETA_DE_LAS_FOTOS, { tipo: 'fotos' })] : opciones
}

export function opcionesDePdf(plantillas: PlantillasOfrecidas): OpcionDelSelector[] {
  return [...deLasPlantillas(plantillas), fija(ETIQUETA_DEL_PDF_DE_HOY, PDF_DE_HOY)]
}

// La plantilla elegida, si la elección es una plantilla que el selector ofrece.
export function plantillaElegida<P extends PlantillaOfrecida>(
  eleccion: Eleccion,
  plantillas: PlantillasOfrecidas<P>,
): P | null {
  if (eleccion.tipo !== 'plantilla') return null
  return plantillasDelSelector(plantillas).find((p) => p.id === eleccion.id) ?? null
}

// El nombre de lo elegido para el botón del selector.
export function etiquetaDeLaEleccion(eleccion: Eleccion, plantillas: PlantillasOfrecidas): string {
  if (eleccion.tipo === 'tarjeta') return ETIQUETA_DE_LA_TARJETA
  if (eleccion.tipo === 'fotos') return ETIQUETA_DE_LAS_FOTOS
  if (eleccion.tipo === 'de_hoy') return ETIQUETA_DEL_PDF_DE_HOY
  return plantillaElegida(eleccion, plantillas)?.nombre ?? ETIQUETA_DE_LA_TARJETA
}

// La plantilla elegida si el selector la ofrece; si no, el respaldo.
function siSeOfrece<E extends Eleccion>(
  eleccion: E,
  plantillas: PlantillasOfrecidas | null,
  respaldo: E,
): E {
  return plantillas !== null && plantillaElegida(eleccion, plantillas) !== null
    ? eleccion
    : respaldo
}

// Sin cotización abre en las fotos y cae a ellas: no hay tarjeta (ni PDF de la cotización) que mostrar; sólo una plantilla de arte que el selector ofrece.
function imagenSinCotizacion(
  elegida: EleccionDeImagen | null,
  plantillas: PlantillasOfrecidas | null,
): EleccionDeImagen {
  const eleccion = elegida ?? FOTOS
  return eleccion.tipo === 'plantilla' ? siSeOfrece(eleccion, plantillas, FOTOS) : FOTOS
}

// Lo que se ve en la imagen: lo elegido o, sin elegir, lo del abrir. Sin las plantillas (`null`: la lectura de artes falló), la tarjeta; una
// plantilla de arte que el selector no ofrece, la tarjeta; las fotos sin un vehículo con fotos, la tarjeta. Una que ya no se ve (404) la
// descarta quien pidió su documento.
export function imagenALaVista(
  elegida: EleccionDeImagen | null,
  {
    plantillas,
    conFotos,
    sinCotizacion = false,
  }: { plantillas: PlantillasOfrecidas | null; conFotos: boolean; sinCotizacion?: boolean },
): EleccionDeImagen {
  if (sinCotizacion) return imagenSinCotizacion(elegida, plantillas)
  const eleccion = elegida ?? (plantillas === null ? TARJETA : imagenAlAbrir(plantillas))
  if (eleccion.tipo === 'fotos') return conFotos ? eleccion : TARJETA
  if (eleccion.tipo === 'tarjeta') return eleccion
  return siSeOfrece(eleccion, plantillas, TARJETA)
}

export function pdfALaVista(
  elegido: EleccionDePdf | null,
  plantillas: PlantillasOfrecidas | null,
): EleccionDePdf {
  const eleccion = elegido ?? (plantillas === null ? PDF_DE_HOY : pdfAlAbrir(plantillas))
  if (eleccion.tipo === 'de_hoy') return eleccion
  return plantillas !== null && plantillaElegida(eleccion, plantillas) !== null
    ? eleccion
    : PDF_DE_HOY
}
