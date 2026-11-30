// Lo que la caja de la lista (`<CajaDeLaLista>`) descuenta en Logística, además de lo que descuenta siempre: la barra de Logística desde `md` (4,5 rem: sus
// dos filas, `h-9` y `h-8`, y el `gap-1`; `barra-de-logistica.tsx`) y el `gap-4` que la separa del listado (1 rem). Los mismos 5,5 rem que cuenta
// `vehiculo/[id]/alto-del-detalle.ts`. Lo define `src/app`, no el módulo: es el marco el que sabe cuánto ocupa. La caja sólo lo usa desde 768 px. Una clase
// literal, para que Tailwind la vea.
export const CLASE_DE_ARRIBA_DE_LA_LISTA = '[--arriba-de-la-lista:5.5rem]'
