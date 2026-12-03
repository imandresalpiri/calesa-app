import { RUTAS } from '@/shared/lib/rutas'
import { idDeLaPestana } from '@/shared/ui/id-de-la-pestana'

// Las pestañas de Repuestos › Configuración, en el orden en que se dibujan: el flujo de los proyectos sin vehículo (el de cada origen está en su pestaña Fases), el cotizador y los catálogos. Cada una es una sub-ruta
// (`/repuestos/configuracion/<clave>`) y todas se abren con `repuestos.configurar`: cada página comprueba la clave, porque un layout no protege a su página.
// La base vuelve a exigirla en cada escritura. No hay pestañas apagadas: sin la clave, ninguna se abre y la página lo dice.
// Cada pestaña lleva el `id` `<prefijo>-<clave>` (`idDeLaPestana()`): el editor del flujo se nombra con la suya.
export const PREFIJO_DE_PESTANA_DE_LA_CONFIGURACION = 'pestana-de-repuestos'

export type PestanaDeLaConfiguracion = { clave: string; titulo: string; ruta: string }

export const PESTANAS_DE_LA_CONFIGURACION: readonly PestanaDeLaConfiguracion[] = [
  { clave: 'flujo', titulo: 'Flujo de los proyectos sin vehículo', ruta: RUTAS.flujoDeRepuestos },
  { clave: 'cotizador', titulo: 'Cotizador', ruta: RUTAS.cotizadorDeRepuestos },
  { clave: 'catalogos', titulo: 'Catálogos', ruta: RUTAS.catalogosDeRepuestos },
]

export const ID_DE_LA_PESTANA_DEL_FLUJO = idDeLaPestana(
  PREFIJO_DE_PESTANA_DE_LA_CONFIGURACION,
  'flujo',
)
