// Los valores de `?panel=` que abren el modal «Nuevo». Constantes puras: las importan la barra superior y el «Nuevo» de la agenda sin traer el modal.
// Distintos de `nuevo` (el alta de un vehículo), `nuevo-lead`, `nuevo-evento` y `nueva-tarea`.
export const PANEL_NUEVO_DE_LA_BARRA = 'crear'
// El mismo modal, filtrado a lo que se agenda (evento, tarea y recordatorio): lo abre «Nuevo» de la agenda.
export const PANEL_NUEVO_EN_LA_AGENDA = 'nuevo-en-la-agenda'
// El mismo modal «Nuevo», abierto ya en su segundo paso (elegir el lead de la cartera) para «Anotar seguimiento» y «Agendar recordatorio»: lo abre la acción rápida
// cuando es una de esas dos. Distintos de los `?panel=` de la ficha de un lead.
export const PANEL_NUEVO_SEGUIMIENTO = 'crear-seguimiento'
export const PANEL_NUEVO_RECORDATORIO = 'crear-recordatorio'
