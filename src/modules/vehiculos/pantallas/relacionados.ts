// Pantalla: el bloque «Relacionados» de la ficha del vehículo y de la unidad de logística, y su esqueleto (también el de la ficha del lead). Lo compone `app/`:
// `logistica` no importa `vehiculos`. Sólo `src/app` importa este archivo (`.claude/rules/modulos.md`): reexporta lo que esas pantallas dibujan y nada más. El
// de la ficha del lead (con su lupa) sale por `vehiculos-del-lead.ts`: un componente de cliente reexportado acá viajaría en el JS de cada ruta que importa el esqueleto.
export { RelacionadosDelVehiculoCliente } from '../features/relacionados/components/relacionados-del-vehiculo-cliente'
export { EsqueletoDeRelacionados } from '../features/relacionados/components/esqueleto-de-relacionados'
export type {
  HuecosDeRelacionados,
  PropsDeElegirLead,
} from '../features/relacionados/components/huecos'
