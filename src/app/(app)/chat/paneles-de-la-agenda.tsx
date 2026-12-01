import { puedeDarTareaAOtro } from '@/modules/agenda'
import { PanelesDeAgenda } from '@/modules/agenda/pantallas/paneles-de-agenda'
import { diaEnZona } from '@/shared/lib/fechas'
import { puede, type Permisos } from '@/shared/lib/permisos'
import type { PedidosDeLaUrl } from '../_agenda/pedidos'

type Props = { pedidos: PedidosDeLaUrl; permisos: Permisos; zona: string }

// El panel de la agenda que abre una mención de un evento, una tarea o un recordatorio tocada en el hilo (`?evento=`, `?tarea=`, `?recordatorio=`): el
// mismo de `/agenda`, con lo que la página ya leyó por id. Lo que quien mira puede elegir en los formularios, como allí (la base lo vuelve a exigir).
export function PanelesDeLaAgendaEnElChat({ pedidos, permisos, zona }: Props) {
  const ahora = new Date().toISOString()
  const hoy = diaEnZona(ahora, { zona })
  return (
    <PanelesDeAgenda
      evento={pedidos.evento}
      tarea={pedidos.tarea}
      recordatorio={pedidos.recordatorio}
      ahora={ahora}
      puedePublicar={puede(permisos, 'agenda.eventos.publicar')}
      puedeVincularLead={puede(permisos, 'leads.ver')}
      puedeAsignar={puedeDarTareaAOtro(permisos)}
      zona={zona}
      hoy={hoy}
      fecha={hoy}
    />
  )
}
