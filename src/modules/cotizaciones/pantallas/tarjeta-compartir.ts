// Pantallas que ofrecen «Compartir cotización» de una cotización que no es la de la página (el «⋯» del listado, las tarjetas y la tabla de vehículos, el resumen y la ficha
// del vehículo): el diálogo, que se monta una vez por pantalla, y lo que lo abre (`?panel=compartir&para=<id>`; el de un vehículo, `?panel=compartir-vehiculo&para=<id>`). Sólo cáscaras: el panel va por `diferido()`. Sólo
// `src/app` importa este archivo (`.claude/rules/modulos.md`).
export {
  DialogoDeCompartirDeLaFila,
  DialogoDeCompartirDelVehiculo,
} from '../features/tarjeta/components/compartir'
export { useAbrirCompartirDeLaFila } from '../features/tarjeta/hooks/use-abrir-compartir-de-la-fila'
export { useAbrirCompartirDelVehiculo } from '../features/tarjeta/hooks/use-abrir-compartir-del-vehiculo'
