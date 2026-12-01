// Las líneas del «⋯» de la barra del editor de artes, en su orden: exportar el PNG (en un formato de PDF, el de la página que se ve) y duplicar
// en otro formato; empezar otra (`nueva-plantilla`, `reemplazar`), vaciar o eliminar la de ahora, y la lista de atajos. Lo que no se puede va
// apagado y una nota dice por qué (una sola vez si el motivo se repite). Puro: la barra le pone a cada línea lo que hace.
import { tipoDelFormato, type ClaveDeFormato } from '../formatos'
import {
  puedeEditarLaPlantilla,
  puedeEliminarLaPlantilla,
  type Permiso,
  type QuienMira,
} from '../permisos-de-artes'
import type { VisibilidadDeArte } from '../tipos'

export type ClaveDelMenuDelEditor =
  | 'exportar-png'
  | 'otro-formato'
  | 'nueva-plantilla'
  | 'reemplazar'
  | 'vaciar'
  | 'eliminar'
  | 'atajos'

export type LineaDelMenuDelEditor =
  | {
      tipo: 'accion'
      clave: ClaveDelMenuDelEditor
      etiqueta: string
      deshabilitada: boolean
      destructiva?: true
    }
  | { tipo: 'separador'; clave: string }
  | { tipo: 'nota'; clave: string; texto: string }

export const MOTIVO_SIN_CONEXION_PARA_ELIMINAR =
  'Sin conexión: eliminarla o reemplazarla espera a que vuelva.'

export type DeLaPlantillaDelMenu = {
  formato: ClaveDeFormato
  autorId: string
  visibilidad: VisibilidadDeArte
}

type Contexto = { plantilla: DeLaPlantillaDelMenu; quien: QuienMira; enLinea: boolean }

function accion(
  clave: ClaveDelMenuDelEditor,
  etiqueta: string,
  permiso: Permiso = { ok: true },
): Extract<LineaDelMenuDelEditor, { tipo: 'accion' }> {
  return { tipo: 'accion', clave, etiqueta, deshabilitada: !permiso.ok }
}

// Sin conexión, lo que borra se apaga (la base no se alcanza); vaciar es local hasta guardar.
function paraEliminar({ plantilla, quien, enLinea }: Contexto): Permiso {
  const permiso = puedeEliminarLaPlantilla(quien, plantilla)
  if (!permiso.ok) {
    return permiso
  }
  return enLinea ? permiso : { ok: false, motivo: MOTIVO_SIN_CONEXION_PARA_ELIMINAR }
}

export function lineasDelMenuDelEditor(contexto: Contexto): LineaDelMenuDelEditor[] {
  const { plantilla, quien } = contexto
  const esPdf = tipoDelFormato(plantilla.formato) === 'pdf'
  const editar = puedeEditarLaPlantilla(quien, plantilla)
  const eliminar = paraEliminar(contexto)
  const motivos = [...new Set([editar, eliminar].flatMap((p) => (p.ok ? [] : [p.motivo])))]
  return [
    accion('exportar-png', esPdf ? 'Exportar esta página en PNG' : 'Exportar PNG'),
    accion('otro-formato', 'Duplicar en otro formato'),
    { tipo: 'separador', clave: 'separador-de-la-plantilla' },
    accion('nueva-plantilla', 'Nueva plantilla…'),
    accion('reemplazar', 'Reemplazar por una nueva…', eliminar),
    accion('vaciar', 'Vaciar la plantilla', editar),
    { ...accion('eliminar', 'Eliminar la plantilla…', eliminar), destructiva: true },
    ...motivos.map((texto, i) => ({ tipo: 'nota' as const, clave: `motivo-${String(i)}`, texto })),
    { tipo: 'separador', clave: 'separador-de-la-ayuda' },
    accion('atajos', 'Atajos de teclado'),
  ]
}
