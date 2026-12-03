// Pantalla: lo de `leads` en «Nuevo proyecto» de `/repuestos` (lo compone `app/`: `repuestos` no importa `leads`): la lista para elegir el cliente y «Nuevo
// lead», que abre el alta del shell, ya cargada con el marco, para elegir al creado en la clave que dice la pantalla. Sólo `src/app` importa este archivo
// (`.claude/rules/modulos.md`), desde la composición que se pide con `diferido()` al abrir el formulario.
export { useAbrirAltaParaElegir } from '../features/alta/hooks/use-panel-de-alta'
export {
  leadsParaElegir,
  leadsParaElegirPorIds,
} from '../features/para-elegir/hooks/leer-para-elegir'
export type { LeadParaElegir } from '../entities/para-elegir'
