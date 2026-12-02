// Lo que `/perfil` dice del campo que abre activo en el alta de vehículo (docs/GLOSARIO.md › «Campo que abre activo»): una preferencia por origen
// donde la persona da de alta. Los textos de la fila «Nuevo vehículo abre en» y de la opción que borra la elección propia. Puras.
import type { OpcionDelCampoActivo } from './campo-activo-del-alta'
import type { TipoDeOrigenDelAlta } from './modelo-del-alta'

// El panel del modal (`/perfil?panel=nuevo-vehiculo-abre-en`).
export const PANEL_NUEVO_VEHICULO_ABRE_EN = 'nuevo-vehiculo-abre-en'

export const LO_QUE_PONE_EL_ORIGEN = 'Lo que pone el origen'

// El valor de la opción que borra la elección propia (la preferencia se borra: manda el origen).
export const LO_DEL_ORIGEN = ''

export type OrigenDelPerfil = { id: string; nombre: string; tipo: TipoDeOrigenDelAlta }

export type OrigenEnElPerfil = OrigenDelPerfil & {
  // Lo que eligió la persona para este origen, si sigue en el alta; nulo = manda el origen.
  elegido: OpcionDelCampoActivo | null
}

// Lo que lee el modal al abrirse: los orígenes donde la persona da de alta y si la consulta de subastas está encendida.
export type OrigenesDelPerfil = { origenes: OrigenDelPerfil[]; apibara: boolean }

// Lo que viaja en el documento de `/perfil`: la fila, lo elegido que sigue en el alta (por origen; unos pocos) y cuántos orígenes tendrá el
// modal (su esqueleto mide eso).
export type NuevoVehiculoEnElPerfil = {
  resumen: string
  elegidos: Readonly<Record<string, OpcionDelCampoActivo>>
  cuantos: number
}

// Lo elegido, si sigue entre lo que puede abrir activo; si no (un campo borrado o apagado, un control que se quitó), nulo: se salta sin borrarlo.
export function elegidoVigente(
  propio: string | null,
  opciones: readonly OpcionDelCampoActivo[],
): OpcionDelCampoActivo | null {
  return propio === null ? null : (opciones.find((opcion) => opcion.clave === propio) ?? null)
}

// La opción nula del select de un origen, con lo que pone hoy (el del origen o el de fábrica), cuando ya se leyó.
export function textoDeLoQuePoneElOrigen(nombre: string | null): string {
  return nombre === null ? LO_QUE_PONE_EL_ORIGEN : `${LO_QUE_PONE_EL_ORIGEN} (${nombre})`
}

// La fila «Nuevo vehículo abre en»: lo que pone el origen si la persona no eligió nada vigente; con un solo origen, lo elegido; con varios, cada
// elegido con su origen y, si quedan otros, que en esos manda el origen.
export function textoDelNuevoVehiculoAbreEn(origenes: readonly OrigenEnElPerfil[]): string {
  const elegidos = origenes.flatMap((origen) =>
    origen.elegido === null ? [] : [{ origen: origen.nombre, campo: origen.elegido.nombre }],
  )
  const [unico] = elegidos
  if (unico === undefined) return LO_QUE_PONE_EL_ORIGEN
  if (origenes.length === 1) return unico.campo
  const lista = elegidos.map((elegido) => `${elegido.origen}: ${elegido.campo}`).join(' · ')
  return elegidos.length === origenes.length
    ? lista
    : `${lista} · en los demás, lo que pone el origen`
}
