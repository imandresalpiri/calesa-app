// Pantalla del núcleo de `flujos`: el editor del flujo, en la pestaña Fases de un origen (su logística o sus repuestos) y en Repuestos › Configuración (el de los proyectos sin vehículo). Sólo `src/app` importa este archivo (`.claude/rules/modulos.md`): reexporta lo que esa
// pantalla dibuja y nada más.
export { PantallaDelFlujo } from '../features/configuracion/components/pantalla-del-flujo'
export type { HuecosDelFlujo, SeccionesDelPanel } from '../features/configuracion/components/huecos'
export { queFlujoEs, type FlujoFijo } from '../entities/selector-de-flujos'
