// Lo que el editor de la hoja abre aparte del inspector, en `?panel=`: «Sin lugar en la hoja (N)» (un drawer al costado) y los avisos del diseño (un modal). La pieza
// elegida va en `?pieza=` (`pieza-de-la-hoja.ts`) y es otro drawer: nunca hay dos a la vez en el costado.
export const PANEL_SIN_LUGAR = 'sin-lugar'
export const PANEL_AVISOS_DEL_DISENO = 'avisos-del-diseno'

// El nombre del botón de avisos de la barra y el título de su modal: «1 aviso», «3 avisos».
export const nombreDelBotonDeAvisosDelDiseno = (n: number): string =>
  `${String(n)} ${n === 1 ? 'aviso' : 'avisos'}`

// Cuántos avisos tiene el diseño: el rechazo de la base en espejo (si hay) y las frases de «se deduce restando».
export const cantidadDeAvisosDelDiseno = (hayRechazo: boolean, deducidos: number): number =>
  (hayRechazo ? 1 : 0) + deducidos
