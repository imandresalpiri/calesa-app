// El terreno de `chat-menciones-de-agenda.spec.ts`: sobre el del chat, lo que Ana menciona con «#» de la agenda y de repuestos. Ana ve sus leads
// (`leads.ver` propios), los proyectos de repuestos (`repuestos.ver`) y puede asignar tareas; Luis sólo conversa y recibe tareas. Por SQL: un lead de
// Ana con un recordatorio suyo, un evento privado de Ana, una tarea de Ana con Luis de responsable (él la ve) y un proyecto con cliente y sin vehículo.
// En la directa de Ana con Luis, un mensaje de Ana ya trae los cuatro tokens: lo que se prueba es leerlo con la sesión de cada uno.
import { borrarLeadsDePrueba, crearLead } from './leads'
import { limpiarChat, prepararChat, sembrarMensaje, type TerrenoDelChat } from './chat'
import { sql } from './sql'

export const TITULO_DEL_RECORDATORIO = 'Llamar zafiro E2E'
export const TITULO_DEL_EVENTO = 'Visita rubi E2E'
export const TITULO_DE_LA_TAREA = 'Revisar onix E2E'
export const CLIENTE_DEL_PROYECTO = 'Teodora Granate E2E'
export const VEHICULO_DEL_PROYECTO = 'Hilux granate E2E'

export type TerrenoDeMencionesDeAgenda = TerrenoDelChat & {
  recordatorio: string
  evento: string
  tarea: string
  proyecto: string
  numeroDelProyecto: string
}

// Los proyectos no tienen dueño que caiga con las personas de prueba: se borran por su cliente.
function borrarProyectosDePrueba(): void {
  sql(`delete from public.repuestos_proyectos where cliente_nombre = '${CLIENTE_DEL_PROYECTO}'`)
}

export async function prepararMencionesDeAgenda(
  proyecto: string,
): Promise<TerrenoDeMencionesDeAgenda> {
  const t = await prepararChat(proyecto, {
    permisosDeAna: [
      'chat.participar',
      { clave: 'leads.ver', alcance: 'propios' },
      'repuestos.ver',
      'agenda.tareas.asignar',
    ],
    permisosDeLuis: ['chat.participar', 'agenda.tareas.recibir'],
  })
  await borrarLeadsDePrueba()
  borrarProyectosDePrueba()
  const lead = await crearLead({
    nombre: 'Cliente Agenda',
    telefono: '70033442',
    deQuien: t.ana.email,
  })
  const [recordatorio = '', evento = '', tarea = '', proyectoYNumero = ''] = sql(`
    insert into public.recordatorios (usuario_id, lead_id, titulo, recordar_en)
      values ('${t.ana.id}', '${lead}', '${TITULO_DEL_RECORDATORIO}', now() + interval '1 day') returning id;
    insert into public.eventos (titulo, inicia_en, visibilidad, creado_por)
      values ('${TITULO_DEL_EVENTO}', now() + interval '2 days', 'privado', '${t.ana.id}') returning id;
    insert into public.tareas (titulo, creado_por, responsable_id)
      values ('${TITULO_DE_LA_TAREA}', '${t.ana.id}', '${t.luis.id}') returning id;
    insert into public.repuestos_proyectos (vehiculo_etiqueta, cliente_nombre)
      values ('${VEHICULO_DEL_PROYECTO}', '${CLIENTE_DEL_PROYECTO}') returning id || '|' || numero;
  `).split('\n')
  const [proyectoId = '', numeroDelProyecto = ''] = proyectoYNumero.split('|')
  sembrarMensaje(
    t.conLuis,
    t.ana.id,
    `Pendientes #[recordatorio:${recordatorio}] #[evento:${evento}] #[tarea:${tarea}] #[proyecto_repuestos:${proyectoId}]`,
    5,
  )
  return { ...t, recordatorio, evento, tarea, proyecto: proyectoId, numeroDelProyecto }
}

export async function limpiarMencionesDeAgenda(): Promise<void> {
  borrarProyectosDePrueba()
  await borrarLeadsDePrueba()
  await limpiarChat()
}
