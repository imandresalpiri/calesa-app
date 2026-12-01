import { memoriaDeLectura, type MemoriaDeLectura } from '@/shared/lib/memoria-de-lectura'
import { leerTablaDeAyuda } from '../../../composicion.client'
import type { DeDondeCalcula } from '../../../entities/pedido-de-recalculo'
import type { PedidoDeTabla, TablaDeAyuda } from '../../../entities/tabla-de-ayuda'

// Una tabla de referencia leída desde la hoja (la de una ayuda o las opciones de un dato del vehículo) vale 5 minutos con la misma hoja abierta, o la misma cotización: volver
// a abrir la ayuda o el panel no la lee de nuevo. Otra hoja abierta (guardar un dato del vehículo, una versión nueva) es otra clave y se lee otra vez. En el Live, la misma
// tabla de otro bloque es otra lectura (cada bloque esconde lo suyo): su celda y su lugar van en la clave.
const VIDA_MS = 5 * 60 * 1000
const memorias = new Map<string, MemoriaDeLectura<TablaDeAyuda>>()

type EnElLive = PedidoDeTabla['enElLive']

export function claveDeLaTabla(de: DeDondeCalcula, tabla: string, enElLive?: EnElLive): string {
  const deDonde =
    de.tipo === 'guardada'
      ? `cotizacion\u0000${de.cotizacionId}\u0000${tabla}`
      : `abierta\u0000${de.abierta}\u0000${tabla}`
  return enElLive === undefined
    ? deDonde
    : `${deDonde}\u0000live\u0000${enElLive.nodo}\u0000${String(enElLive.indice)}`
}

export function memoriaDeLaTabla(
  de: DeDondeCalcula,
  tabla: string,
  enElLive?: EnElLive,
): MemoriaDeLectura<TablaDeAyuda> {
  const clave = claveDeLaTabla(de, tabla, enElLive)
  let memoria = memorias.get(clave)
  if (!memoria) {
    memoria = memoriaDeLectura(
      () => leerTablaDeAyuda(enElLive === undefined ? { tabla, de } : { tabla, de, enElLive }),
      VIDA_MS,
    )
    memorias.set(clave, memoria)
  }
  return memoria
}
