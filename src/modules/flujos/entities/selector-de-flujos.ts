// Los flujos que quien mira puede configurar, con el nombre y el color de su origen, y la elección del que abre una página. Puro; los orígenes los
// trae `src/app` (el módulo no importa `origenes`) y los flujos los filtra `flujosConfigurables()` por permisos.
import type { AmbitoDeFlujo, FlujoConfigurable, FlujoVisible } from './flujo'

// Lo que el selector necesita de un origen: su nombre y su color vienen de la fila, nunca de un texto fijo.
export type OrigenDelSelector = { id: string; nombre: string; color: string; activo: boolean }

export type EntradaDelSelector<F extends FlujoConfigurable = FlujoConfigurable> = {
  // El nombre del origen o, en el de los proyectos sin vehículo, el del flujo.
  titulo: string
  // El de los proyectos sin vehículo no tiene color de origen.
  color: string | null
  flujo: F
}

// Por cada origen, en el orden recibido, sus flujos (logística y repuestos) y, al final, el de los proyectos sin vehículo. Un flujo cuyo origen no llegó en
// la lista no se ofrece (D11).
export function armarSelector<F extends FlujoConfigurable>(
  flujos: readonly F[],
  origenes: readonly OrigenDelSelector[],
): EntradaDelSelector<F>[] {
  const deOrigenes = origenes.flatMap((origen) =>
    (['vehiculos', 'repuestos'] as const).flatMap((ambito): EntradaDelSelector<F>[] => {
      const flujo = flujos.find((f) => f.ambito === ambito && f.origenId === origen.id)
      return flujo
        ? [
            {
              titulo: origen.activo ? origen.nombre : `${origen.nombre} (inactivo)`,
              color: origen.color,
              flujo,
            },
          ]
        : []
    }),
  )
  const sinVehiculo = flujos.find((f) => f.ambito === 'repuestos' && f.origenId === null)
  return sinVehiculo
    ? [...deOrigenes, { titulo: sinVehiculo.nombre, color: null, flujo: sinVehiculo }]
    : deOrigenes
}

// El flujo que abre una página: la logística de un origen (`{ origenId }`) o sus repuestos (con `ambito`), en su pestaña Fases; o el de los proyectos sin
// vehículo (sólo `ambito`), en Repuestos › Configuración.
export type FlujoFijo = { origenId: string } | { ambito: 'repuestos'; origenId?: string }

// El ámbito y el origen de ese flujo. Un origen tiene dos: se busca siempre por las dos cosas.
export function queFlujoEs(fijo: FlujoFijo): { ambito: AmbitoDeFlujo; origenId: string | null } {
  return 'ambito' in fijo
    ? { ambito: fijo.ambito, origenId: fijo.origenId ?? null }
    : { ambito: 'vehiculos', origenId: fijo.origenId }
}

// La entrada de ese flujo, o `null` si no está entre las que quien mira puede configurar. Nunca cae en otra: la pestaña de un origen no abre el
// flujo de otro, ni Repuestos el de Logística.
export function entradaFija<F extends FlujoConfigurable>(
  entradas: readonly EntradaDelSelector<F>[],
  fijo: FlujoFijo,
): EntradaDelSelector<F> | null {
  const { ambito, origenId } = queFlujoEs(fijo)
  return entradas.find((e) => e.flujo.ambito === ambito && e.flujo.origenId === origenId) ?? null
}

// El flujo dicho dentro de una frase («El flujo de … todavía no tiene fases», «Fase de …»): el origen, «repuestos de <origen>» o «los proyectos sin vehículo».
export function nombreEnFrase({ flujo, titulo }: EntradaDelSelector): string {
  if (flujo.ambito === 'vehiculos') {
    return titulo
  }
  return flujo.origenId === null ? 'los proyectos sin vehículo' : `repuestos de ${titulo}`
}

// Lo que dice la página cuando su flujo no está: cada origen nace con los suyos, así que no hay acción para crearlo.
export function textoSinFlujo(fijo: FlujoFijo): string {
  const { ambito, origenId } = queFlujoEs(fijo)
  if (origenId === null) {
    return 'Todavía no hay flujo para los proyectos sin vehículo.'
  }
  return ambito === 'repuestos'
    ? 'Este origen todavía no tiene flujo de repuestos.'
    : 'Este origen todavía no tiene flujo.'
}

// Un flujo del que se pueden copiar las fases («Empezar con las fases de…»), con el nombre y el color de su origen (el de los proyectos sin vehículo no
// tiene). Sólo strings: cruza del servidor al cliente.
export type FlujoParaCopiar = {
  flujoId: string
  origenId: string | null
  titulo: string
  color: string | null
}

// Lo que se copia sale de un flujo que quien mira configura: uno que sólo ve en lectura (gestiona ahí los catálogos de logística) no se ofrece.
const configurable = (entrada: EntradaDelSelector<FlujoConfigurable | FlujoVisible>) =>
  !('soloLectura' in entrada.flujo && entrada.flujo.soloLectura)

// Las entradas de donde puede copiar ese flujo: las de su mismo ámbito que quien mira configura, menos la suya. Las entradas ya vienen filtradas por
// permisos, así que el de los proyectos sin vehículo sólo está con `repuestos.configurar`.
const entradasParaCopiar = (
  entradas: readonly EntradaDelSelector<FlujoConfigurable | FlujoVisible>[],
  destino: Pick<FlujoConfigurable, 'id' | 'ambito'>,
) =>
  entradas.filter(
    (e) => configurable(e) && e.flujo.ambito === destino.ambito && e.flujo.id !== destino.id,
  )

// De dónde puede copiar las fases el flujo `destino`, menos los que no tienen ninguna fase activa (`conFases`), en el orden de las entradas. Una logística
// copia de otra y unos repuestos de otros: nunca se mezclan.
export function flujosParaCopiar(
  entradas: readonly EntradaDelSelector<FlujoConfigurable | FlujoVisible>[],
  destino: Pick<FlujoConfigurable, 'id' | 'ambito'>,
  conFases: ReadonlySet<string>,
): FlujoParaCopiar[] {
  return entradasParaCopiar(entradas, destino)
    .filter(({ flujo }) => conFases.has(flujo.id))
    .map(({ flujo, titulo, color }) => ({
      flujoId: flujo.id,
      origenId: flujo.origenId,
      titulo,
      color,
    }))
}

// Los flujos que vale la pena preguntar si tienen fases.
export function candidatosParaCopiar(
  entradas: readonly EntradaDelSelector<FlujoConfigurable | FlujoVisible>[],
  destino: Pick<FlujoConfigurable, 'id' | 'ambito'>,
): string[] {
  return entradasParaCopiar(entradas, destino).map((e) => e.flujo.id)
}
