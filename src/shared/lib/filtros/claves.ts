// Las claves de la URL de un listado, en un archivo sin imports: lo que viaja en todo marco y sólo necesita una clave (los avisos, un panel por URL, el paginador)
// las toma de acá y no del resto de los filtros, que lleva Zod (`./modo`): el editor de artes no lo tiene en su JS en frío (`e2e/presupuesto-js.spec.ts`).

// Las que un listado comparte con su `FilterShell`. La página de la lista (cambiar
// un filtro vuelve a la primera) y el panel abierto (la hoja de filtros del celular, o el que
// abra el listado: «nuevo», un registro).
export const CLAVE_DE_CURSOR = 'cursor'
export const CLAVE_DE_PANEL = 'panel'
// Lo que se abre sobre el panel de un ítem sin soltar `?item=` (un `?panel=` lo cerraría): `?seccion=documentos|notas|historial` (el drawer de esa tarjeta) y `?editar=<grupo>` (el modal de un grupo de campos).
// Las lee quien dibuja cada uno y las suelta quien cierra el panel del ítem.
export const CLAVE_DE_SECCION_DEL_ITEM = 'seccion'
// El modal de «Qué falta» abierto dentro del panel de un ítem (`?dialogo=que-falta|mover`): `?panel=` cerraría el panel.
export const CLAVE_DE_DIALOGO_DEL_ITEM = 'dialogo'
export const CLAVE_DE_EDICION_DEL_ITEM = 'editar'
// De a cuántos ítems se ve la página (`?por=10|25|50|100`): no es un filtro, y cambiarla vuelve a la primera página.
export const CLAVE_DE_POR_PAGINA = 'por'
export const PANEL_DE_FILTROS = 'filtros'
