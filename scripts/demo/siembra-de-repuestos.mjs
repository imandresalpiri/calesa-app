// Los repuestos de ejemplo de `sembrar.mjs` (`repuestos-de-demo.mjs`), por las RPC de la app y con la sesión del dueño: el proyecto
// (`repuesto_proyecto_crear`) y su vencimiento AP (`repuesto_proyecto_ap_guardar`), los ítems con los datos de la hoja «Pedidos»
// (`repuesto_item_crear`), su transporte (`transporte_guardar` con el contenedor de la demo o `transporte_seguir_al_vehiculo`), su compra
// (`repuesto_compra_guardar`) y la ETA del vehículo que siguen (`transporte_guardar` del vehículo). Proyectos, ítems y compras llevan un id fijo: si ya
// estaban, la RPC los devuelve sin duplicar; un transporte que ya estaba lo dice con `PT409` y se deja como está. Nada de esto corta la siembra: lo que
// falla va a `r.fallos`.
import {
  cambiosDelContenedor,
  datosDeLaCompra,
  datosDelItem,
  datosDelProyecto,
  fechaDeDemo,
  repuestosDeDemo,
  vehiculosParaRepuestos,
} from './repuestos-de-demo.mjs'

const TOPE = 1000

// Un transporte que ya estaba (la siembra corrió antes) responde `PT409`: no es un fallo.
function anotarTransporte(r, que, { error }) {
  if (error && error.code !== 'PT409') r.fallos.push(`transporte de ${que}: ${error.message}`)
}

async function leerLoDeLaBase(c, ids) {
  const [catalogos, monedas, previos] = await Promise.all([
    c.from('repuestos_catalogos').select('id, catalogo, nombre').eq('activo', true).limit(TOPE),
    c.from('monedas').select('codigo').eq('activa', true).order('orden').limit(1),
    c.from('repuestos_items').select('id').in('id', ids).limit(ids.length),
  ])
  const error = catalogos.error ?? monedas.error ?? previos.error
  if (error) return { error }
  const porNombre = new Map(catalogos.data.map((f) => [`${f.catalogo}/${f.nombre}`, f.id]))
  return {
    catalogo: (clave, nombre) => porNombre.get(`${clave}/${nombre}`) ?? null,
    moneda: monedas.data[0]?.codigo ?? null,
    previos: new Set(previos.data.map((f) => f.id)),
  }
}

async function sembrarItem({ c, proyecto, item, base, ahora, r }) {
  const { datos, faltan } = datosDelItem(item, { ...base, ahora })
  if (faltan.length) r.avisos.push(`${item.descripcion}: no hay ${faltan.join(', ')}; queda vacío`)
  const creado = await c.rpc('repuesto_item_crear', {
    p_id: item.id,
    p_proyecto: proyecto.id,
    p_datos: datos,
  })
  if (creado.error) {
    r.fallos.push(`ítem ${item.descripcion}: ${creado.error.message}`)
    return
  }
  if (base.previos.has(item.id)) r.repuestos.yaEstaban++
  else r.repuestos.creados++
  if (item.transporte === 'vehiculo')
    anotarTransporte(
      r,
      item.descripcion,
      await c.rpc('transporte_seguir_al_vehiculo', {
        p_repuesto: item.id,
        p_sigue: true,
        p_actualizado_en_esperado: null,
      }),
    )
  else if (item.transporte === 'contenedor')
    anotarTransporte(
      r,
      item.descripcion,
      await c.rpc('transporte_guardar', {
        p_vehiculo: null,
        p_repuesto: item.id,
        p_actualizado_en_esperado: null,
        p_cambios: cambiosDelContenedor(ahora),
      }),
    )
  const compra = await c.rpc('repuesto_compra_guardar', {
    p_id: item.compraId,
    p_actualizado_en_esperado: null,
    p_datos: datosDeLaCompra(item, proyecto, { moneda: base.moneda, ahora }),
  })
  if (compra.error) r.fallos.push(`compra de ${item.descripcion}: ${compra.error.message}`)
}

async function sembrarProyecto({ c, proyecto, vehiculo, base, ahora, r }) {
  const que = vehiculo ? vehiculo.datos.titulo : proyecto.etiqueta
  const creado = await c.rpc('repuesto_proyecto_crear', {
    p_id: proyecto.id,
    p_datos: datosDelProyecto(proyecto, vehiculo),
  })
  if (creado.error) {
    r.repuestos.omitidos.push({ que: `proyecto de ${que}`, motivo: creado.error.message })
    return
  }
  if (proyecto.apEnDias !== null) {
    const ap = await c.rpc('repuesto_proyecto_ap_guardar', {
      p_proyecto: proyecto.id,
      p_ap_vence_el: fechaDeDemo(ahora, proyecto.apEnDias),
      p_actualizado_en_esperado: creado.data.actualizado_en,
    })
    if (ap.error) r.fallos.push(`vencimiento AP de ${que}: ${ap.error.message}`)
  }
  if (vehiculo && proyecto.etaDelVehiculoEnDias !== null)
    anotarTransporte(
      r,
      vehiculo.datos.titulo,
      await c.rpc('transporte_guardar', {
        p_vehiculo: vehiculo.id,
        p_repuesto: null,
        p_actualizado_en_esperado: null,
        p_cambios: { eta_el: fechaDeDemo(ahora, proyecto.etaDelVehiculoEnDias) },
      }),
    )
  for (const item of proyecto.items) await sembrarItem({ c, proyecto, item, base, ahora, r })
}

/** Siembra los repuestos de ejemplo sobre los vehículos ya sembrados; cuenta los ítems en `r.repuestos`. */
export async function sembrarRepuestos({ dueno, vehiculos, ahora, r }) {
  const proyectos = repuestosDeDemo()
  const par = vehiculosParaRepuestos(vehiculos)
  const c = dueno.cliente
  const base = await leerLoDeLaBase(
    c,
    proyectos.flatMap((p) => p.items.map((i) => i.id)),
  )
  if (base.error) {
    r.fallos.push(`repuestos: ${base.error.message}`)
    return
  }
  for (const proyecto of proyectos) {
    const vehiculo = proyecto.vehiculo === null ? null : (par?.[proyecto.vehiculo] ?? null)
    if (proyecto.vehiculo !== null && !vehiculo) {
      r.repuestos.omitidos.push({
        que: `el proyecto ${String(proyecto.vehiculo + 1)} de un vehículo`,
        motivo: 'no hay dos vehículos sembrados de un mismo origen',
      })
      continue
    }
    await sembrarProyecto({ c, proyecto, vehiculo, base, ahora, r })
  }
}
