import { cambioDeCelda } from './celda'
import type { DatosDeItemNuevo } from './repositorio'

// Lo que se teclea en «Agregar ítem» (8.09-2, C10): la descripción y, si se puso, la cantidad, los datos de catálogo, el precio (con la moneda que irá con él), el tracking y los datos de la
// hoja «Pedidos». Puro: valida con las mismas reglas de las celdas y arma `p_datos` de `repuesto_item_crear`. El primer campo que no pasa se dice junto a su columna.
export type EntradaDeItemNuevo = {
  descripcion: string
  cantidad?: number | undefined
  tipoPiezaId?: string | undefined
  condicionId?: string | undefined
  paisOrigenId?: string | undefined
  modoTransporteId?: string | undefined
  precioCliente?: number | undefined
  moneda?: string | undefined
  tracking?: string | undefined
  pedidoEl?: string | undefined
  tallerId?: string | undefined
  bodegaId?: string | undefined
  numeroDeOrden?: string | undefined
}

export type ItemNuevoValidado =
  { ok: true; datos: DatosDeItemNuevo } | { ok: false; columna: string; error: string }

export function validarItemNuevo(entrada: EntradaDeItemNuevo): ItemNuevoValidado {
  const datos: DatosDeItemNuevo = { descripcion: '' }
  const pasos: [string, ReturnType<typeof cambioDeCelda>][] = [
    ['descripcion', cambioDeCelda('descripcion', entrada.descripcion)],
  ]
  if (entrada.cantidad !== undefined) {
    pasos.push(['cantidad', cambioDeCelda('cantidad', entrada.cantidad)])
  }
  const catalogos = [
    ['tipo_pieza_id', entrada.tipoPiezaId],
    ['condicion_id', entrada.condicionId],
    ['pais_origen_id', entrada.paisOrigenId],
    ['modo_transporte_id', entrada.modoTransporteId],
    ['taller_id', entrada.tallerId],
    ['bodega_id', entrada.bodegaId],
  ] as const
  for (const [columna, id] of catalogos) {
    if (id !== undefined) pasos.push([columna, cambioDeCelda(columna, id)])
  }
  if (entrada.precioCliente !== undefined) {
    pasos.push([
      'precio_cliente',
      cambioDeCelda('precio_cliente', entrada.precioCliente, entrada.moneda),
    ])
  }
  const textos = [
    ['tracking', entrada.tracking],
    ['pedido_el', entrada.pedidoEl],
    ['numero_de_orden', entrada.numeroDeOrden],
  ] as const
  for (const [columna, texto] of textos) {
    if (texto !== undefined) pasos.push([columna, cambioDeCelda(columna, texto)])
  }
  for (const [columna, cambio] of pasos) {
    if (!cambio.ok) {
      return { ok: false, columna, error: cambio.error }
    }
    // Un texto vacío es «sin dato»: no viaja (la base lo dejaría nulo igual).
    for (const [clave, valor] of Object.entries(cambio.fila)) {
      if (valor !== null) Object.assign(datos, { [clave]: valor })
    }
  }
  return { ok: true, datos }
}
