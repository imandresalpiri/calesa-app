// Pantalla del área `proyectos` de `repuestos`: la cabecera de `/repuestos/[id]` (con su esqueleto y las líneas de fechas que `src/app` pone dentro del vehículo) y el cliente del
// proyecto, que la hoja de una cotización (`/repuestos/[id]/cotizaciones/[cotizacion]`) recibe ya dibujado. Sólo `src/app` importa este archivo (`.claude/rules/modulos.md`): reexporta lo
// que esa pantalla dibuja y nada más. Va aparte de `pantallas/proyectos.ts` (`/repuestos`) para que el detalle no cargue el JS del listado.
export { CabeceraDeProyecto } from '../features/proyectos/components/cabecera-de-proyecto'
export { EsqueletoDeLaCabecera } from '../features/proyectos/components/esqueleto-de-la-cabecera'
export { LineaDeLlegada, LineaDelAp } from '../features/proyectos/components/fechas-del-proyecto'
export { VehiculoQueNoSeVe } from '../features/proyectos/components/vehiculo-de-la-cabecera'
export { ClienteDelProyecto } from '../features/proyectos/components/cliente-del-proyecto'
