// La vista por defecto de compartir de la empresa (docs/GLOSARIO.md › «Vista por defecto de compartir»): la columna `ajustes_empresa.compartir_vista`,
// en qué vista abre «Compartir la cotización» para quien no eligió la suya. La cambia `empresa_guardar_vista_de_compartir()` con
// `empresa.ajustes.gestionar` y la misma versión de la fila que el formulario de Empresa; la pantalla, la tarjeta «Compartir» de Configuración › Empresa.
import { NOMBRE_CORTO_DE_LA_VISTA, type VistaDeCompartir } from '@/shared/lib/vista-de-compartir'

// El modal de la tarjeta en la URL (`?panel=compartir`).
export const PANEL_DE_VISTA_DE_COMPARTIR = 'compartir'

// El valor de la tarjeta: «Imagen», «Texto», «PDF».
export const textoDeLaVistaDeLaEmpresa = (vista: VistaDeCompartir): string =>
  NOMBRE_CORTO_DE_LA_VISTA[vista]
