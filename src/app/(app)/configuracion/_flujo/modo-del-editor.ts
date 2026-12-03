import { puede, type Permisos } from '@/shared/lib/permisos'

export type ModoDelEditor = 'edicion' | 'lectura'

// Cómo se arma el editor del flujo. En un origen, quien configura sus flujos (el de logística y el de repuestos) los edita; quien sólo gestiona ahí los
// catálogos de logística entra a la pestaña Fases y ve el diagrama sin cambiarlo (sin huecos de escritura, sin «Reglas» ni «Revisar»). El de los proyectos sin
// vehículo (`origenId` nulo) sólo lo abre quien lo configura (la página ya lo comprobó): siempre en edición. Es la primera llave: la base vuelve a decidir
// cada escritura.
export function modoDelEditor(permisos: Permisos, origenId: string | null): ModoDelEditor {
  return origenId === null || puede(permisos, 'flujos.configurar', origenId) ? 'edicion' : 'lectura'
}
