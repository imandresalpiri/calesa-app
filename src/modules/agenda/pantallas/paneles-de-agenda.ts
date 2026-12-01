// Los paneles de evento, tarea y recordatorio por URL (`?evento=`, `?tarea=`, `?recordatorio=`, y «Nuevo evento» y «Nueva tarea»), aparte del calendario:
// los dibujan `/agenda` y `/chat` (una mención de la agenda abre su panel sin salir de la conversación), y `/chat` no paga el calendario. La página lee
// los pedidos con `src/app/(app)/_agenda/pedidos.ts`; aquí no hay lecturas.
export { PanelesDeAgenda } from '../features/paneles/components/paneles-de-agenda'
