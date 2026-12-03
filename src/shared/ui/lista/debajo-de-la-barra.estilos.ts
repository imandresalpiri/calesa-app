// Dónde se pega lo que va debajo de la barra pegajosa de un listado: la barra superior (`--alto-de-la-barra`, la publica el marco), el
// aviso de «Ver como» si está (`--alto-del-aviso`) y la barra pegajosa (`--alto-de-la-barra-del-listado`, 0 cuando no se pega: la publica
// `<BarraPegajosa>`). Clases literales y enteras, para que Tailwind las vea.

// La cabecera de la tabla, cuando la tabla cabe a lo ancho: `sticky` de verdad contra la ventana.
export const CABECERA_PEGADA =
  '[&_thead_th]:sticky [&_thead_th]:top-[calc(var(--alto-de-la-barra)+var(--alto-del-aviso,0px)+var(--alto-de-la-barra-del-listado,0px))]'

// La línea donde se pega, como `scroll-margin-top`: el navegador la resuelve a píxeles y `useCabeceraPegajosa()` la lee cuando la tabla se
// desplaza de costado y su cabecera se corre a mano. De paso, llevar la tabla a la vista la deja debajo de la barra.
export const LINEA_DE_LA_CABECERA =
  'scroll-mt-[calc(var(--alto-de-la-barra)+var(--alto-del-aviso,0px)+var(--alto-de-la-barra-del-listado,0px))]'

// El panel de filtros al costado: pegado, y nunca más alto que lo que queda de ventana (se desplaza por dentro).
export const PANEL_PEGADO =
  'sticky top-[calc(var(--alto-de-la-barra)+var(--alto-del-aviso,0px)+var(--alto-de-la-barra-del-listado,0px))] max-h-[calc(100dvh-var(--alto-de-la-barra)-var(--alto-del-aviso,0px)-var(--alto-de-la-barra-del-listado,0px)-1rem)]'
