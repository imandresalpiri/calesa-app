import type { Permisos } from '@/shared/lib/permisos'
import { TOPE_DE_ORIGENES_DEL_MENU } from '@/shared/lib/paginacion'
import { rutaDeUnCatalogo, rutaDelFlujoDeRepuestos, type PanelDeCatalogo } from '@/shared/lib/rutas'
import type { DestinoFueraDelNavegador } from '../destinos-de-busqueda'
import { puedeAbrirLaPestana } from '../origenes/acceso'

// Cada catálogo de logística con su título y lo que la persona escribiría para encontrarlo.
const CATALOGOS: readonly {
  clave: PanelDeCatalogo
  titulo: string
  palabras: readonly string[]
}[] = [
  {
    clave: 'puertos',
    titulo: 'Puertos',
    palabras: ['puerto', 'embarque', 'llegada', 'país', 'código', 'logística', 'catálogos'],
  },
  {
    clave: 'navieras',
    titulo: 'Navieras',
    palabras: ['naviera', 'barco', 'embarque', 'logística', 'catálogos'],
  },
  {
    clave: 'categorias-de-gasto',
    titulo: 'Categorías de gasto',
    palabras: ['gastos', 'gasto', 'categoría', 'propósito', 'tributos', 'logística', 'catálogos'],
  },
  {
    clave: 'tipos-de-documento',
    titulo: 'Tipos de documento',
    palabras: ['documentos', 'requisitos', 'archivos', 'logística', 'catálogos'],
  },
]

// El flujo de repuestos del origen, en la misma pestaña (`?flujo=repuestos`).
const PALABRAS_DE_REPUESTOS = ['usa', 'fases', 'reglas', 'requisitos', 'interruptor', 'proyectos']

// Lo que el buscador de Configuración encuentra en la pestaña Fases de cada origen que la persona abre (`flujos.configurar` o los catálogos de logística ahí):
// los cuatro catálogos de logística, en su orden, y el flujo de repuestos, con su camino «Orígenes › <origen> › Fases › Puertos» y el tope del menú. Cada
// catálogo abre su drawer en esa pestaña (`?panel=puertos`). Sin permiso para cambiarlo, se muestra en lectura.
export function destinosDeLosCatalogos(
  origenes: readonly { id: string; nombre: string }[],
  permisos: Permisos,
): DestinoFueraDelNavegador[] {
  return origenes
    .filter((origen) => puedeAbrirLaPestana(permisos, origen.id, 'fases'))
    .slice(0, TOPE_DE_ORIGENES_DEL_MENU)
    .flatMap((origen) => {
      const lugar = `Orígenes › ${origen.nombre} › Fases`
      return [
        ...CATALOGOS.map((catalogo) => ({
          clave: `${origen.id}-${catalogo.clave}`,
          lugar,
          titulo: catalogo.titulo,
          ruta: rutaDeUnCatalogo(origen.id, catalogo.clave),
          palabras: catalogo.palabras,
        })),
        {
          clave: `${origen.id}-repuestos`,
          lugar,
          titulo: 'Flujo de repuestos',
          ruta: rutaDelFlujoDeRepuestos(origen.id),
          palabras: PALABRAS_DE_REPUESTOS,
        },
      ]
    })
}
