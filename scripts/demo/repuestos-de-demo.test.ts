import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { definicionSql } from '../lib/definicion-sql'
import {
  CONTENEDOR_DE_DEMO,
  cambiosDelContenedor,
  datosDeLaCompra,
  datosDelItem,
  datosDelProyecto,
  fechaDeDemo,
  repuestosDeDemo,
  vehiculosParaRepuestos,
} from './repuestos-de-demo.mjs'

const AHORA = new Date('2026-12-11T15:00:00Z')
const proyectos = repuestosDeDemo()
const items = proyectos.flatMap((p) => p.items)
const catalogoFijo = (clave: string, nombre: string) => `${clave}:${nombre}`

// Las claves que acepta una RPC de la lista cerrada de su definición vigente (`k <> all (array[...])` o `x <> all (array[...])`).
function clavesAceptadas(funcion: string): string[] {
  const { texto } = definicionSql(funcion)
  const lista = /<> all \(array\[([^\]]+)\]\)/.exec(texto)?.[1] ?? ''
  return [...lista.matchAll(/'([a-z_]+)'/g)].map((m) => m[1] ?? '')
}

describe('repuestos de demo: los datos', () => {
  it('ids fijos que no se repiten', () => {
    const ids = [
      ...proyectos.map((p) => p.id),
      ...items.map((i) => i.id),
      ...items.map((i) => i.compraId),
    ]
    expect(new Set(ids).size).toBe(ids.length)
    expect(repuestosDeDemo()[0]?.id).toBe(proyectos[0]?.id)
  })

  it('cada ítem lleva los datos de la hoja «Pedidos», su vía y una compra con proveedor', () => {
    for (const i of items) {
      expect(i.pedidoHaceDias).toBeGreaterThanOrEqual(0)
      expect(i.taller).toBeTruthy()
      expect(i.bodega).toBeTruthy()
      expect(i.numeroDeOrden).toBeTruthy()
      expect(i.via).toBeTruthy()
      expect(['Cartronic', 'Arica', 'CH-Store']).toContain(i.proveedor)
      expect(i.costo).toBeGreaterThan(0)
    }
  })

  it('taller, bodega y vía son valores que siembra supabase/seed.sql', () => {
    const semilla = readFileSync(join(process.cwd(), 'supabase/seed.sql'), 'utf8')
    for (const i of items)
      for (const [clave, nombre] of [
        ['taller', i.taller],
        ['bodega', i.bodega],
        ['modo_transporte', i.via],
      ])
        expect(semilla).toContain(`('${clave}', '${nombre}'`)
  })

  it('el contenedor va en ítems de los dos proyectos de vehículos; uno viaja con su vehículo y otro es externo', () => {
    const conContenedor = proyectos.filter((p) =>
      p.items.some((i) => i.transporte === 'contenedor'),
    )
    expect(conContenedor.length).toBeGreaterThanOrEqual(2)
    expect(conContenedor.every((p) => p.vehiculo !== null)).toBe(true)
    const siguen = proyectos.filter((p) => p.items.some((i) => i.transporte === 'vehiculo'))
    expect(siguen).toHaveLength(1)
    expect(siguen[0]?.vehiculo).not.toBeNull()
    expect(siguen[0]?.etaDelVehiculoEnDias).not.toBeNull()
    expect(proyectos.some((p) => p.vehiculo === null && p.etiqueta)).toBe(true)
  })
})

describe('repuestos de demo: lo que se manda a la base', () => {
  it('el proyecto, el ítem y la compra mandan sólo claves que su RPC acepta', () => {
    const proyecto = proyectos[0]
    const item = proyecto?.items[0]
    if (!proyecto || !item) throw new Error('sin datos')
    const delProyecto = Object.keys({
      ...datosDelProyecto(proyecto, { id: 'v' }),
      ...datosDelProyecto(proyectos[2] ?? proyecto, null),
    })
    expect(clavesAceptadas('repuesto_proyecto_crear')).toEqual(expect.arrayContaining(delProyecto))
    const conTodo = items.find((i) => i.tracking && i.notas) ?? item
    const { datos } = datosDelItem(conTodo, { catalogo: catalogoFijo, moneda: 'USD', ahora: AHORA })
    expect(clavesAceptadas('repuesto_item_crear')).toEqual(
      expect.arrayContaining(Object.keys(datos)),
    )
    const compra = datosDeLaCompra(item, proyecto, { moneda: 'USD', ahora: AHORA })
    expect(clavesAceptadas('_repuesto_compra_de_datos')).toEqual(
      expect.arrayContaining(Object.keys(compra)),
    )
  })

  it('un valor que no está en la base queda vacío y se dice', () => {
    const item = items[0]
    if (!item) throw new Error('sin datos')
    const { datos, faltan } = datosDelItem(item, {
      catalogo: (clave: string, nombre: string) =>
        clave === 'taller' ? null : `${clave}:${nombre}`,
      moneda: 'USD',
      ahora: AHORA,
    })
    expect(datos).not.toHaveProperty('taller_id')
    expect(datos).toMatchObject({ bodega_id: `bodega:${item.bodega}`, pedido_el: '2026-11-29' })
    expect(faltan).toEqual([`«${item.taller}» (taller)`])
  })

  it('fechas a días de la corrida y el contenedor de la demo', () => {
    expect(fechaDeDemo(AHORA, -10)).toBe('2026-12-01')
    expect(cambiosDelContenedor(AHORA)).toEqual({
      contenedor: CONTENEDOR_DE_DEMO,
      zarpe_el: '2026-12-04',
      eta_el: '2027-01-01',
    })
  })

  it('los dos vehículos son los primeros de un mismo origen', () => {
    const v = (id: string, origen: string) => ({ id, origen: { id: origen } })
    expect(
      vehiculosParaRepuestos([v('1', 'a'), v('2', 'b'), v('3', 'a')])?.map((x) => x.id),
    ).toEqual(['1', '3'])
    expect(vehiculosParaRepuestos([v('1', 'a'), v('2', 'b')])).toBeNull()
  })
})
