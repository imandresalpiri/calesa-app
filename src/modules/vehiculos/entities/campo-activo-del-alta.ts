// El campo que abre activo en el alta de vehículo de un origen (docs/GLOSARIO.md › «Campo que abre activo»): el de la persona (su preferencia para
// ese origen) si sigue en el alta; si no, el del origen; si no, el de fábrica; y si tampoco está, el título (obligatorio: siempre está). Uno que
// ya no está se salta sin borrarlo. El bloque de la subasta sólo abre activo con la consulta encendida (apagada, es un aviso: nada que tipear).
// Puras.
import type { LecturaDelAcomodo } from '@/shared/lib/acomodo/forma'
import {
  clavesEnOrden,
  nombreDelControl,
  type CampoDelModelo,
  type ModeloDelAcomodo,
} from '@/shared/lib/acomodo/modelo'
import { TRAER_DE_LA_SUBASTA, type TipoDeOrigenDelAlta } from './modelo-del-alta'

export const CAMPO_ACTIVO_DE_RESPALDO = 'titulo'

// Sin elegir nadie: en uno de subasta, lo pegado (con la consulta encendida) o el lote; en uno manual, el título.
export function campoActivoDeFabrica(tipo: TipoDeOrigenDelAlta, apibara: boolean): string {
  if (tipo === 'manual') return CAMPO_ACTIVO_DE_RESPALDO
  return apibara ? TRAER_DE_LA_SUBASTA : 'lote'
}

// Las claves que pueden abrir activas, en el orden en que se leen las tarjetas del alta.
export function clavesQuePuedenAbrir<C extends CampoDelModelo>(
  lectura: LecturaDelAcomodo,
  modelo: ModeloDelAcomodo<C>,
  apibara: boolean,
): string[] {
  return clavesEnOrden(lectura, modelo).filter((clave) => apibara || clave !== TRAER_DE_LA_SUBASTA)
}

export type Elecciones = {
  // La preferencia de quien abre para este origen; null = no eligió.
  propio: string | null
  // La del origen (`vehiculos_alta_por_origen.campo_activo`); null = la de fábrica.
  delOrigen: string | null
  fabrica: string
  // Las que hoy están en el alta (`clavesQuePuedenAbrir()`).
  claves: readonly string[]
}

export function campoQueAbreActivo({ propio, delOrigen, fabrica, claves }: Elecciones): string {
  for (const elegido of [propio, delOrigen, fabrica]) {
    if (elegido !== null && claves.includes(elegido)) return elegido
  }
  return claves.includes(CAMPO_ACTIVO_DE_RESPALDO)
    ? CAMPO_ACTIVO_DE_RESPALDO
    : (claves[0] ?? CAMPO_ACTIVO_DE_RESPALDO)
}

export type OpcionDelCampoActivo = { clave: string; nombre: string }

// Lo que se ofrece para elegir (la pestaña «Alta» y `/perfil`): cada control que puede abrir activo, por su nombre, en el orden del alta.
export function opcionesDelCampoActivo<C extends CampoDelModelo>(
  lectura: LecturaDelAcomodo,
  modelo: ModeloDelAcomodo<C>,
  apibara: boolean,
): OpcionDelCampoActivo[] {
  return clavesQuePuedenAbrir(lectura, modelo, apibara).map((clave) => ({
    clave,
    nombre: nombreDelControl(clave, modelo),
  }))
}
