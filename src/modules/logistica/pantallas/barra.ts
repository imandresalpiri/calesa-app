// La barra de arriba de toda página de Logística (núcleo de `logistica`). El selector de origen es `@/shared/ui/pestanas-de-origen`; las pestañas de la segunda
// fila y el ⚙ los dibuja `src/app/(app)/logistica/barra-de-logistica.tsx` en el servidor. Sólo `src/app` importa este archivo (`.claude/rules/modulos.md`).
// La segunda fila, que se desplaza con su pista si no caben sus pestañas.
export { FilaConDesborde } from '../features/nucleo/components/fila-con-desborde'
// Las rutas de las pestañas: una ruta de Logística en un origen (`?origen=`).
export { enElOrigen } from '../entities/nucleo/enlaces'
