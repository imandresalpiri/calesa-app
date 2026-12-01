// Qué abre tocar una mención y cómo se dice lo que no se ve. Puro, sin I/O.
// - `drawer`: lead, vehículo y cotización abren el drawer de la mención (`?mencion=`) sin salir del chat.
// - `panel`: evento, tarea y recordatorio abren el panel de la agenda en `/chat` (`?evento=`, `?tarea=`, `?recordatorio=`).
// - `ruta`: el proyecto de repuestos lleva a su página (es un enlace: con Ctrl o Cmd, otra pestaña).
// - `ninguno`: la persona no abre nada.
import { RUTAS } from '@/shared/lib/rutas'
import type { ClaseDeMencion, Referencia } from './menciones'

export type DestinoDeMencion = 'drawer' | 'panel' | 'ruta' | 'ninguno'

export function destinoDeMencion(clase: ClaseDeMencion): DestinoDeMencion {
  switch (clase) {
    case 'lead':
    case 'vehiculo':
    case 'cotizacion':
      return 'drawer'
    case 'evento':
    case 'tarea':
    case 'recordatorio':
      return 'panel'
    case 'proyecto_repuestos':
      return 'ruta'
    case 'usuario':
      return 'ninguno'
  }
}

// La clave de la URL que abre el panel de la agenda de cada clase (la misma que lee `/agenda`).
export const CLAVE_DE_PANEL_DE_MENCION = {
  evento: 'evento',
  tarea: 'tarea',
  recordatorio: 'recordatorio',
} as const
export type ClaseDelPanel = keyof typeof CLAVE_DE_PANEL_DE_MENCION

export function esClaseDelPanel(clase: ClaseDeMencion): clase is ClaseDelPanel {
  return destinoDeMencion(clase) === 'panel'
}

export function rutaDelProyectoMencionado(id: string): string {
  return `${RUTAS.repuestos}/${encodeURIComponent(id)}`
}

// A dónde lleva una mención tocada en el widget, que flota sobre otra pantalla: a `/chat` con la conversación y lo mencionado abierto, o a la página
// del proyecto. La persona no lleva a ningún lado.
export function rutaDeMencionEnElChat(conversacion: string, referencia: Referencia): string | null {
  const c = `/chat?c=${encodeURIComponent(conversacion)}`
  const id = encodeURIComponent(referencia.id)
  const clase = referencia.clase
  switch (destinoDeMencion(clase)) {
    case 'drawer':
      return `${c}&mencion=${clase}:${id}`
    case 'panel':
      return esClaseDelPanel(clase) ? `${c}&${CLAVE_DE_PANEL_DE_MENCION[clase]}=${id}` : null
    case 'ruta':
      return rutaDelProyectoMencionado(referencia.id)
    case 'ninguno':
      return null
  }
}

// «este lead», «este vehículo», «esta cotización»: lo que se dice de lo que no se ve de las clases del drawer.
const DEMOSTRATIVO: Record<'lead' | 'vehiculo' | 'cotizacion', string> = {
  lead: 'este lead',
  vehiculo: 'este vehículo',
  cotizacion: 'esta cotización',
}

// «un recordatorio», «una tarea»…: las clases nuevas se dicen dentro de una frase, en minúscula.
const INDEFINIDO: Record<'recordatorio' | 'evento' | 'tarea' | 'proyecto_repuestos', string> = {
  recordatorio: 'un recordatorio',
  evento: 'un evento',
  tarea: 'una tarea',
  proyecto_repuestos: 'un proyecto de repuestos',
}

// Lo que se lee en lugar de una mención que no se ve o ya no está, sin nombre ni id de lo mencionado.
export function textoNoVisible(
  clase: ClaseDeMencion,
  situacion: 'sin_acceso' | 'eliminado',
): string {
  switch (clase) {
    case 'usuario':
      return situacion === 'eliminado' ? 'Eliminado' : 'Persona no disponible'
    case 'lead':
    case 'vehiculo':
    case 'cotizacion':
      return situacion === 'eliminado' ? 'Eliminado' : `No tienes acceso a ${DEMOSTRATIVO[clase]}`
    case 'recordatorio':
    case 'evento':
    case 'tarea':
    case 'proyecto_repuestos':
      return `${INDEFINIDO[clase]} ${situacion === 'eliminado' ? 'que ya no existe' : 'que no puedes ver'}`
  }
}
