import { describe, expect, it } from 'vitest'
import type { ClavePermiso, Permisos } from '@/shared/lib/permisos'
import { claveDelFlujo, type FlujoVisible } from './flujo-del-proyecto'
import {
  elegirElOrigen,
  enlaceDelFlujoDelOrigen,
  origenesOfrecidos,
  rutaDelOrigen,
} from './origen-de-repuestos'

const guid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const flujo = (n: number, nombre: string, extra: Partial<FlujoVisible> = {}): FlujoVisible => ({
  flujoId: guid(n),
  origenId: guid(n + 100),
  nombre,
  color: '#2563eb',
  usaRepuestos: true,
  tieneAbiertos: false,
  ...extra,
})

const COPART = flujo(1, 'Copart')
const COREA = flujo(2, 'Corea')
const SIN = flujo(3, 'Sin vehículo', { origenId: null, color: null })
const APAGADO = flujo(4, 'Japón', { usaRepuestos: false, tieneAbiertos: true })
const SOLO_STOCK = flujo(5, 'China', { usaRepuestos: false })
const VISIBLES = [COPART, COREA, APAGADO, SOLO_STOCK, SIN]

describe('origenesOfrecidos', () => {
  it('un apagado sigue mientras tenga abiertos; el que sólo guarda stock, en «Stock»', () => {
    const sinStock = [COPART, COREA, APAGADO, SIN]
    expect(origenesOfrecidos(VISIBLES, 'proyectos')).toEqual(sinStock)
    expect(origenesOfrecidos(VISIBLES, 'cadena')).toEqual(sinStock)
    expect(origenesOfrecidos(VISIBLES, 'stock')).toEqual(VISIBLES)
  })
})

describe('elegirElOrigen', () => {
  const ofrecidos = [COPART, COREA, SIN]
  const elegir = (pedido: string | null | undefined, ultimo: string | null = null) =>
    elegirElOrigen({ ofrecidos, delProyecto: null, pedido, ultimo })

  it('con `?origen=`, ése, y se recuerda si no era ya el último', () => {
    expect(elegir(COREA.origenId)).toEqual({ flujo: COREA, recordar: true })
    expect(elegir('sin-vehiculo', 'sin-vehiculo')).toEqual({ flujo: SIN, recordar: false })
  })

  it('sin él, apagado, ajeno o inexistente: el último usado, sin recordar nada', () => {
    for (const pedido of [null, undefined, '', 'corea', SOLO_STOCK.origenId]) {
      expect(elegir(pedido, COREA.origenId)).toEqual({ flujo: COREA, recordar: false })
    }
  })

  it('la primera vez, o si el último ya no se ofrece, el primero; sin ninguno, nulo', () => {
    expect(elegir(null)).toEqual({ flujo: COPART, recordar: false })
    expect(elegir(null, SOLO_STOCK.origenId)).toEqual({ flujo: COPART, recordar: false })
    expect(
      elegirElOrigen({ ofrecidos: [], delProyecto: null, pedido: null, ultimo: null }).flujo,
    ).toBeNull()
  })

  it('con `?proyecto=` manda su flujo, aunque su pestaña ya no se ofrezca', () => {
    expect(
      elegirElOrigen({ ofrecidos, delProyecto: SOLO_STOCK, pedido: COREA.origenId, ultimo: null }),
    ).toEqual({ flujo: SOLO_STOCK, recordar: false })
  })

  it('la clave de cada pestaña vuelve a elegirla', () => {
    for (const cada of ofrecidos) expect(elegir(claveDelFlujo(cada)).flujo).toBe(cada)
  })
})

describe('rutaDelOrigen', () => {
  it('conserva la vista y nada más', () => {
    expect(rutaDelOrigen('sin-vehiculo', 'proyectos')).toBe('/repuestos?origen=sin-vehiculo')
    expect(rutaDelOrigen(guid(1), 'stock')).toBe(`/repuestos?vista=stock&origen=${guid(1)}`)
  })
})

describe('enlaceDelFlujoDelOrigen', () => {
  const con = (...claves: ClavePermiso[]): Permisos =>
    claves.map((clave) => ({ clave, origenId: COREA.origenId, alcance: 'todos' }))

  it('pide `origenes.gestionar` y lo que abre Fases, en ese origen', () => {
    const enlace = {
      href: `/configuracion/origenes/${String(COREA.origenId)}/fases?flujo=repuestos`,
      etiqueta: 'Configurar el flujo de Corea',
    }
    expect(enlaceDelFlujoDelOrigen(con('origenes.gestionar', 'flujos.configurar'), COREA)).toEqual(
      enlace,
    )
    expect(
      enlaceDelFlujoDelOrigen(con('origenes.gestionar', 'logistica.catalogos.gestionar'), COREA),
    ).toEqual(enlace)
    expect(enlaceDelFlujoDelOrigen(con('origenes.gestionar'), COREA)).toBeNull()
    expect(enlaceDelFlujoDelOrigen(con('flujos.configurar'), COREA)).toBeNull()
    expect(
      enlaceDelFlujoDelOrigen(con('origenes.gestionar', 'flujos.configurar'), COPART),
    ).toBeNull()
  })

  it('«Sin vehículo» no lo lleva', () => {
    expect(enlaceDelFlujoDelOrigen(con('origenes.gestionar', 'flujos.configurar'), SIN)).toBeNull()
  })
})
