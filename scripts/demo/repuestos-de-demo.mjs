// Los proyectos de repuestos de ejemplo que siembra `sembrar.mjs` (por `siembra-de-repuestos.mjs`): dos de vehículos de un mismo origen y uno externo,
// con ítems que llevan los datos de la hoja «Pedidos» (fecha de pedido, taller de destino, bodega, N.º de orden, tracking y vía), un contenedor que
// comparten los dos primeros, un ítem que viaja con su vehículo, el vencimiento AP de cada proyecto y una compra por ítem con su proveedor. Taller,
// bodega y vía se nombran como en `supabase/seed.sql` y la siembra los busca por nombre; la moneda es la primera activa de la base. Las fechas son
// días desde la corrida. Puro, sin I/O: lo prueba `repuestos-de-demo.test.ts`.
import { idDeDemo } from './datos-de-demo.mjs'

export const CONTENEDOR_DE_DEMO = 'MRSU7841253'
const DIA = 24 * 60 * 60 * 1000

// [descripción, precio, tracking, pedido hace (días), taller, bodega, N.º de orden, vía, notas, transporte, proveedor, costo]. El transporte:
// `contenedor` (el de la demo, con zarpe y ETA propios), `vehiculo` (viaja con el vehículo del proyecto) o nulo.
const PROYECTOS = [
  {
    vehiculo: 0,
    apEnDias: 45,
    items: [
      [
        'Faro delantero izquierdo',
        320,
        '9234690365070800229791',
        12,
        'Jesús',
        'Miami',
        '13-14482-02970',
        'Marítimo',
        null,
        'contenedor',
        'Cartronic',
        210,
      ],
      [
        'Parachoques delantero',
        480,
        '1Z999AA10123456784',
        12,
        'Jesús',
        'Miami',
        '13-14482-02971',
        'Marítimo',
        'Pintar del color del vehículo',
        'contenedor',
        'Arica',
        305,
      ],
      [
        'Sensor de estacionamiento',
        95,
        '9400111899223197428490',
        5,
        'Alejo',
        'New Jersey',
        'CN27537266',
        'Aéreo',
        null,
        null,
        'CH-Store',
        48,
      ],
    ],
  },
  {
    vehiculo: 1,
    apEnDias: 20,
    etaDelVehiculoEnDias: 18,
    items: [
      [
        'Parrilla frontal',
        260,
        '9261290100830512345678',
        20,
        'Milton',
        'Texas',
        '13-15020-00418',
        'Marítimo',
        null,
        'contenedor',
        'Cartronic',
        150,
      ],
      [
        'Espejo lateral derecho',
        140,
        null,
        20,
        'Milton',
        'Texas',
        'CN27541102',
        'Marítimo',
        'Va en el vehículo',
        'vehiculo',
        'Arica',
        82,
      ],
    ],
  },
  {
    vehiculo: null,
    etiqueta: 'Nissan Frontier 2018 del cliente',
    apEnDias: null,
    items: [
      [
        'Juego de pastillas de freno',
        75,
        '9374889692090012345671',
        3,
        'Freddy',
        'Miami',
        'CN27560330',
        'Aéreo',
        null,
        null,
        'CH-Store',
        31,
      ],
      [
        'Filtro de aire',
        30,
        null,
        1,
        'Edinson',
        'New Jersey',
        '13-15188-01102',
        'Compra local',
        'Lo retira el cliente',
        null,
        'Cartronic',
        12,
      ],
    ],
  },
]

/** Los proyectos con sus ids fijos; `vehiculo` es la posición en el par que elige `vehiculosParaRepuestos` (nula: proyecto externo). */
export function repuestosDeDemo() {
  return PROYECTOS.map((p, i) => ({
    id: idDeDemo('repuesto-proyecto', i + 1),
    vehiculo: p.vehiculo,
    etiqueta: p.etiqueta ?? null,
    apEnDias: p.apEnDias,
    etaDelVehiculoEnDias: p.etaDelVehiculoEnDias ?? null,
    items: p.items.map(
      (
        [
          descripcion,
          precio,
          tracking,
          pedidoHaceDias,
          taller,
          bodega,
          numeroDeOrden,
          via,
          notas,
          transporte,
          proveedor,
          costo,
        ],
        j,
      ) => ({
        id: idDeDemo('repuesto-item', `${String(i + 1)}-${String(j + 1)}`),
        compraId: idDeDemo('repuesto-compra', `${String(i + 1)}-${String(j + 1)}`),
        descripcion,
        precio,
        tracking,
        pedidoHaceDias,
        taller,
        bodega,
        numeroDeOrden,
        via,
        notas,
        transporte,
        proveedor,
        costo,
      }),
    ),
  }))
}

/** La fecha `AAAA-MM-DD` a `dias` de `ahora` (negativo: antes). */
export function fechaDeDemo(ahora, dias) {
  return new Date(ahora.getTime() + dias * DIA).toISOString().slice(0, 10)
}

/** Dos vehículos sembrados de un mismo origen (el contenedor es de un origen): los dos primeros del primer origen que tenga dos. Nulo si ninguno. */
export function vehiculosParaRepuestos(vehiculos) {
  const porOrigen = new Map()
  for (const v of vehiculos) {
    const grupo = [...(porOrigen.get(v.origen.id) ?? []), v]
    if (grupo.length === 2) return grupo
    porOrigen.set(v.origen.id, grupo)
  }
  return null
}

/** Lo que crea el proyecto (`repuesto_proyecto_crear`): el vehículo o, si es externo, su etiqueta. */
export function datosDelProyecto(proyecto, vehiculo) {
  return vehiculo ? { vehiculo_id: vehiculo.id } : { vehiculo_etiqueta: proyecto.etiqueta }
}

/**
 * Lo que crea el ítem (`repuesto_item_crear`). `catalogo(clave, nombre)` da el id del valor o nulo: lo que no está en la base se deja vacío y se dice
 * en `faltan`.
 */
export function datosDelItem(item, { catalogo, moneda, ahora }) {
  const faltan = []
  const valor = (clave, nombre) => {
    const id = catalogo(clave, nombre)
    if (id === null) faltan.push(`«${nombre}» (${clave})`)
    return id
  }
  const datos = {
    descripcion: item.descripcion,
    cantidad: 1,
    precio_cliente: item.precio,
    moneda,
    pedido_el: fechaDeDemo(ahora, -item.pedidoHaceDias),
    numero_de_orden: item.numeroDeOrden,
    taller_id: valor('taller', item.taller),
    bodega_id: valor('bodega', item.bodega),
    modo_transporte_id: valor('modo_transporte', item.via),
  }
  if (item.tracking) datos.tracking = item.tracking
  if (item.notas) datos.notas = item.notas
  for (const k of ['taller_id', 'bodega_id', 'modo_transporte_id'])
    if (datos[k] === null) delete datos[k]
  return { datos, faltan }
}

/** Los cambios del transporte propio de un ítem en el contenedor de la demo (`transporte_guardar`): zarpó hace una semana y llega en tres. */
export function cambiosDelContenedor(ahora) {
  return {
    contenedor: CONTENEDOR_DE_DEMO,
    zarpe_el: fechaDeDemo(ahora, -7),
    eta_el: fechaDeDemo(ahora, 21),
  }
}

/** La compra del ítem (`repuesto_compra_guardar`, idempotente por id): su proveedor y su costo, hoy. */
export function datosDeLaCompra(item, proyecto, { moneda, ahora }) {
  return {
    proyecto_id: proyecto.id,
    item_id: item.id,
    proveedor: item.proveedor,
    moneda,
    monto: item.costo,
    fecha: fechaDeDemo(ahora, -item.pedidoHaceDias),
  }
}
