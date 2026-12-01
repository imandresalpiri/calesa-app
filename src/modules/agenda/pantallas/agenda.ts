// Lo que dibuja `/agenda` (sólo `src/app`): el calendario (la hoja del día, semana y mes) y la columna de pendientes. Los paneles de evento, tarea y
// recordatorio van en `pantallas/paneles-de-agenda.ts` (también los dibuja `/chat`) y los esqueletos, en `pantallas/agenda-esqueletos.ts`. La página
// lee con `leerAgenda` y `leerPendientes` de `@/modules/agenda`; aquí no hay lecturas.
export { CalendarioDeAgenda } from '../features/calendario/components/calendario-de-agenda'
export { ColumnaDePendientes } from '../features/pendientes/components/columna-de-pendientes'
