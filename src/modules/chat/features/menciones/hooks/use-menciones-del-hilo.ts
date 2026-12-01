'use client'

import { destinoDeMencion, esClaseDelPanel } from '../../../entities/destinos-de-mencion'
import type { Referencia } from '../../../entities/menciones'
import type { Mensaje } from '../../../entities/mensajes'
import type { ContextoDeMenciones } from '../contexto-de-menciones'
import { useMencionPorUrl } from './use-mencion-por-url'
import { usePanelDeAgendaPorUrl } from './use-panel-de-agenda-por-url'
import { useReferenciasDelHilo } from './use-referencias-del-hilo'

// Todo lo de las menciones del hilo en un lugar: resolverlas, abrir una por la URL y lo que se le da a cada burbuja. Tocar una abre el drawer (lead,
// vehículo, cotización) o el panel de la agenda (evento, tarea, recordatorio); el proyecto de repuestos es un enlace y la persona no abre nada.
export function useMencionesDelHilo(mensajes: readonly Mensaje[]) {
  const url = useMencionPorUrl()
  const panelDeAgenda = usePanelDeAgendaPorUrl()
  const referencias = useReferenciasDelHilo({ mensajes, adicional: url.referencia })
  const abrir = (referencia: Referencia) => {
    const clase = referencia.clase
    if (destinoDeMencion(clase) === 'drawer') {
      url.abrir(referencia)
    } else if (esClaseDelPanel(clase)) {
      panelDeAgenda.abrir(clase, referencia.id)
    }
  }
  const menciones: ContextoDeMenciones = {
    estadoDe: referencias.estadoDe,
    reintentar: referencias.reintentar,
    abrir,
  }
  return { menciones, abierta: url.referencia, cerrar: url.cerrar }
}
