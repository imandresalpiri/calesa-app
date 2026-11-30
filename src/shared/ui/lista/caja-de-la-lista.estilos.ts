// Las clases de la caja de la lista (`<CajaDeLaLista>`), en un solo lugar: las usan `<FilterShell>`, la caja y el esqueleto del listado
// (`<EsqueletoListado>`), así lo que carga mide lo mismo que lo que llega. Todas van con `caja:` (`globals.css`): desde 768 px de ancho,
// 600 px de alto y 40 rem de listado; por debajo (el celular, el texto al 200 %, una ventana baja) no hacen nada y la página se desplaza
// como siempre. Clases literales, para que Tailwind las vea.

// El alto mínimo del listado: la ventana menos la barra superior (`--topbar`), el relleno de `<main>` (5 rem: 1,5 arriba y 3,5 abajo, que
// deja sitio a los botones flotantes) y lo que el marco pone arriba del listado (`--arriba-de-la-lista`: la barra de Logística). Es un
// mínimo y no un alto: si la barra, los chips y los avisos dejan menos de 20 rem a la caja (`CAJA`), el listado crece y vuelve el
// desplazamiento de la página; nunca queda una caja inservible.
export const ALTO_DEL_LISTADO =
  'caja:flex caja:flex-col caja:min-h-[calc(100dvh-var(--topbar)-5rem-var(--arriba-de-la-lista,0rem))]'

// Cada envoltorio entre el cuerpo del listado y la caja: llena el alto que queda y se lo pasa a su hijo. Ninguno lleva `min-h-0`: el mínimo
// de la caja tiene que subir hasta el listado (si no, se pierde el desplazamiento de la página de respaldo).
export const HASTA_LA_CAJA = 'caja:flex caja:flex-1 caja:flex-col'

// La tarjeta: llena el alto que queda, con su borde y su fondo, y nunca mide menos de 20 rem.
export const CAJA =
  'caja:flex caja:flex-1 caja:flex-col caja:min-h-[20rem] caja:overflow-hidden caja:rounded-(--radius-card) caja:border caja:border-(--color-line) caja:bg-(--color-surface)'

// Lo que se desplaza: ocupa el alto que deja el pie y lo de adentro no aporta alto (va `absolute`), así una lista larga no estira la caja.
export const ENVOLTORIO_DEL_AREA = 'caja:relative caja:flex-1'
export const AREA =
  'caja:absolute caja:inset-0 caja:overflow-auto caja:overscroll-contain caja:scroll-pt-(--fila) caja:p-3 caja:has-[>[data-tabla-de-lista]]:p-0'

// El pie, fijo: la paginación, «Seguir buscando», el aviso del tope y las barras de selección. Sin nada adentro, no ocupa lugar.
export const PIE =
  'grid gap-2 empty:hidden caja:border-t caja:border-(--color-line) caja:px-3 caja:py-2'

// El atributo del área que se desplaza: lo buscan `useALaVista()` (su raíz) y los e2e.
export const ATRIBUTO_DEL_AREA = 'data-area-de-la-lista'
