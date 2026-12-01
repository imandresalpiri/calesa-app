// Lo que dicen los diálogos del «⋯» del editor al dejar la plantilla de ahora (`?panel=eliminar|reemplazar|guardar-antes`): eliminarla,
// reemplazarla por una nueva (se elimina al crear la otra) o empezar otra con cambios sin guardar. Puro.
import type { VisibilidadDeArte } from '../tipos'

export const PANEL_ELIMINAR_DESDE_EL_EDITOR = 'eliminar'
export const PANEL_REEMPLAZAR_DESDE_EL_EDITOR = 'reemplazar'
export const PANEL_GUARDAR_ANTES = 'guardar-antes'
// Quien reemplaza: la clave de la URL de «Nueva plantilla» con el id de la que se elimina al crearla.
export const CLAVE_DE_LA_QUE_SE_REEMPLAZA = 'reemplaza'

export type PorDefectoDeLaPlantilla = { origenNombre: string; tipo: 'imagen' | 'pdf' }

type Que = {
  nombre: string
  visibilidad: VisibilidadDeArte
  // La que quien mira tiene por defecto apuntando a esta (la lee sólo su dueño).
  porDefecto: PorDefectoDeLaPlantilla | null
}

// Lo que se pierde, en una frase por cosa: lo que no se puede deshacer, las imágenes, y quién deja de usarla por defecto.
function loQueSePierde({ visibilidad, porDefecto }: Que): string {
  const partes = ['No se puede deshacer. Las imágenes que usa quedan en la biblioteca.']
  if (porDefecto !== null) {
    const tipo = porDefecto.tipo === 'pdf' ? 'PDF' : 'imagen'
    partes.push(
      `Es tu plantilla por defecto para ${tipo} (${porDefecto.origenNombre}): dejará de serlo.`,
    )
  }
  if (visibilidad === 'empresa') {
    partes.push(
      'Es de la empresa: todo el equipo deja de verla, y quien la tenga por defecto, de usarla.',
    )
  }
  return partes.join(' ')
}

export function textosDeEliminar(que: Que): { titulo: string; descripcion: string } {
  return { titulo: `Eliminar «${que.nombre}»`, descripcion: loQueSePierde(que) }
}

// «Reemplazar por una nueva…»: se confirma antes (nombra la que se elimina) y recién después se abre «Nueva plantilla».
export function textosDeReemplazar(que: Que): { titulo: string; descripcion: string } {
  return {
    titulo: `Reemplazar «${que.nombre}» por una nueva`,
    descripcion: `Se elimina «${que.nombre}» cuando crees la nueva. ${loQueSePierde(que)}`,
  }
}

export const TEXTOS_DE_GUARDAR_ANTES = {
  titulo: 'Tienes cambios sin guardar',
  descripcion:
    'Empezar otra plantilla te lleva a ella. Puedes guardar esta antes de seguir o descartar los cambios.',
} as const
