import { afterEach, describe, expect, it, vi } from 'vitest'
import { ok } from '@/shared/lib/errores'
import type { DeDondeCalcula } from '../../../entities/pedido-de-recalculo'
import type { PedidoDeTabla } from '../../../entities/tabla-de-ayuda'
import { claveDeLaTabla, memoriaDeLaTabla } from './memoria-de-tablas'

const leerTablaDeAyuda = vi.fn((pedido: PedidoDeTabla) =>
  Promise.resolve(
    ok({ clave: pedido.tabla, nombre: pedido.tabla, columnas: [], filas: [], hayMas: false }),
  ),
)
vi.mock('../../../composicion.client', () => ({
  leerTablaDeAyuda: (pedido: PedidoDeTabla) => leerTablaDeAyuda(pedido),
}))

afterEach(() => {
  vi.clearAllMocks()
})

let n = 0
// Cada prueba con su hoja abierta: la memoria es del módulo.
const otraAbierta = (): DeDondeCalcula => {
  n += 1
  return { tipo: 'abierta', origenId: 'o', abierta: `abierta-${String(n)}`, vehiculoId: null }
}

describe('memoria de las tablas de la ayuda en el Live', () => {
  it('fuera del Live la clave no cambia; en el Live suma la celda y el bloque', () => {
    const de: DeDondeCalcula = { tipo: 'guardada', cotizacionId: 'c', vehiculoId: null }
    expect(claveDeLaTabla(de, 'fletes')).toBe('cotizacion\u0000c\u0000fletes')
    const live = claveDeLaTabla(de, 'fletes', { nodo: 'flete', indice: 1 })
    expect(live).not.toBe(claveDeLaTabla(de, 'fletes'))
    expect(live).not.toBe(claveDeLaTabla(de, 'fletes', { nodo: 'flete', indice: 2 }))
    expect(live).not.toBe(claveDeLaTabla(de, 'fletes', { nodo: 'seguro', indice: 1 }))
  })

  it('la misma tabla en dos bloques del Live son dos lecturas, cada una con su bloque; la de fuera del Live, otra sin él', async () => {
    const de = otraAbierta()
    await memoriaDeLaTabla(de, 'fletes', { nodo: 'flete', indice: 0 }).leer()
    await memoriaDeLaTabla(de, 'fletes', { nodo: 'flete', indice: 2 }).leer()
    await memoriaDeLaTabla(de, 'fletes').leer()
    await memoriaDeLaTabla(de, 'fletes', { nodo: 'flete', indice: 0 }).leer()
    expect(leerTablaDeAyuda.mock.calls.map(([p]) => p)).toStrictEqual([
      { tabla: 'fletes', de, enElLive: { nodo: 'flete', indice: 0 } },
      { tabla: 'fletes', de, enElLive: { nodo: 'flete', indice: 2 } },
      { tabla: 'fletes', de },
    ])
  })
})
