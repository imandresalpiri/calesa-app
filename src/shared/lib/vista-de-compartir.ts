// En qué vista abre «Compartir la cotización» (docs/GLOSARIO.md › «Vista por defecto de compartir»): la imagen, el texto o el PDF. Lo eligen la
// empresa (`ajustes_empresa.compartir_vista`) y cada persona (la preferencia `compartir.vista`); lo leen `empresa`, `equipo` y `cotizaciones`,
// por eso vive aquí. Los mismos valores que el `check` de la columna y de la preferencia.

export const VISTAS_DE_COMPARTIR = ['imagen', 'texto', 'pdf'] as const
export type VistaDeCompartir = (typeof VISTAS_DE_COMPARTIR)[number]

// La de fábrica: sin elegir nadie, abre en la imagen.
export const VISTA_DE_COMPARTIR_DE_FABRICA: VistaDeCompartir = 'imagen'

// Cómo se nombra cada una en un menú o un selector («Abrir siempre en: Imagen»).
export const NOMBRE_CORTO_DE_LA_VISTA: Record<VistaDeCompartir, string> = {
  imagen: 'Imagen',
  texto: 'Texto',
  pdf: 'PDF',
}

export function esVistaDeCompartir(valor: unknown): valor is VistaDeCompartir {
  return VISTAS_DE_COMPARTIR.some((vista) => vista === valor)
}
