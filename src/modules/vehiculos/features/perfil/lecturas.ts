import 'server-only'
import { ok, type Resultado } from '@/shared/lib/errores'
import { leerAltaDelOrigen } from '../../composicion'
import { ALTA_DE_FABRICA } from '../../entities/alta-por-origen'
import { opcionesDelCampoActivo } from '../../entities/campo-activo-del-alta'
import {
  elegidoVigente,
  textoDelNuevoVehiculoAbreEn,
  type OrigenEnElPerfil,
} from '../../entities/campo-activo-del-perfil'
import {
  modeloDelAlta,
  type CampoDelAlta,
  type TipoDeOrigenDelAlta,
} from '../../entities/modelo-del-alta'

export type OrigenParaElPerfil = {
  id: string
  nombre: string
  tipo: TipoDeOrigenDelAlta
  // La preferencia de la persona para este origen; nulo = no eligió.
  propio: string | null
  // El layout del origen, que la página lee sólo si la persona eligió algo (para saber si sigue en el alta y cómo se llama); si no, nulo.
  campos: readonly CampoDelAlta[] | null
}

export type NuevoVehiculoEnElPerfil = {
  origenes: OrigenEnElPerfil[]
  // La fila «Nuevo vehículo abre en».
  resumen: string
  // Si la consulta de subastas está encendida: con ella, «Traer de la subasta» puede abrir activo.
  apibara: boolean
}

async function enElPerfil(
  origen: OrigenParaElPerfil,
  apibara: boolean,
): Promise<Resultado<OrigenEnElPerfil>> {
  const { id, nombre, tipo } = origen
  if (origen.propio === null || origen.campos === null) {
    return ok({ id, nombre, tipo, elegido: null })
  }
  const alta = await leerAltaDelOrigen(id)
  if (!alta.ok) {
    return alta
  }
  const conApibara = tipo === 'subasta' && apibara
  const modelo = modeloDelAlta({ tipo, apibara: conApibara, campos: origen.campos })
  const { acomodo } = alta.data ?? ALTA_DE_FABRICA
  const opciones = opcionesDelCampoActivo(acomodo, modelo, conApibara)
  return ok({ id, nombre, tipo, elegido: elegidoVigente(origen.propio, opciones) })
}

// Lo que `/perfil` dice del campo que abre el alta de vehículo en cada origen donde la persona da de alta: lo elegido si sigue en el alta, con su
// nombre, y la fila de la tarjeta. Al documento viajan nombres; las opciones de cada origen se leen en el navegador al abrir el modal. Lee la fila
// del alta sólo de los orígenes con algo elegido (unos pocos: son orígenes).
export async function leerNuevoVehiculoDelPerfil(
  origenes: readonly OrigenParaElPerfil[],
  apibara: boolean,
): Promise<Resultado<NuevoVehiculoEnElPerfil>> {
  const leidos = await Promise.all(origenes.map((origen) => enElPerfil(origen, apibara)))
  const listos: OrigenEnElPerfil[] = []
  for (const leido of leidos) {
    if (!leido.ok) {
      return leido
    }
    listos.push(leido.data)
  }
  return ok({ origenes: listos, resumen: textoDelNuevoVehiculoAbreEn(listos), apibara })
}
