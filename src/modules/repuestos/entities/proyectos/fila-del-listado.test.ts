import { describe, expect, it } from 'vitest'
import {
  avisoDelAp,
  clienteDeLaFila,
  diasQuieto,
  itemsDeUnaFase,
  resumenDeFases,
  segmentosDeFases,
  textoDelUltimoMovimiento,
} from './fila-del-listado'

// Mediodía en La Paz (UTC−4): el 20 de diciembre.
const AHORA = new Date('2026-12-20T16:00:00Z')
const contexto = { ahora: AHORA, zona: 'America/La_Paz' }

describe('clienteDeLaFila', () => {
  it('el nombre si hay; «Sin cliente» si no; «Cliente que no puedes ver» si es un lead oculto', () => {
    expect(clienteDeLaFila({ clienteNombre: ' Ana ', clienteOculto: false })).toEqual({
      texto: 'Ana',
      hay: true,
    })
    expect(clienteDeLaFila({ clienteNombre: null, clienteOculto: false }).texto).toBe('Sin cliente')
    expect(clienteDeLaFila({ clienteNombre: null, clienteOculto: true })).toEqual({
      texto: 'Cliente que no puedes ver',
      hay: false,
    })
  })
})

describe('el resumen por fase', () => {
  const fase = (nombre: string | null, items: number, color: string | null = '#0ea5e9') => ({
    faseId: nombre === null ? null : `f-${nombre}`,
    nombre,
    color: nombre === null ? null : color,
    items,
  })

  it('una parte por fase con ítems, en el orden del flujo', () => {
    expect(
      resumenDeFases([fase('En tránsito', 3), fase('Comprando', 2), fase('Entregado', 5)]),
    ).toBe('3 en tránsito · 2 comprando · 5 entregado')
  })

  it('topa cada número en 9+ y nombra los ítems sin fase', () => {
    expect(itemsDeUnaFase(9)).toBe('9')
    expect(itemsDeUnaFase(10)).toBe('9+')
    expect(resumenDeFases([fase('Comprando', 40), fase(null, 1)])).toBe('9+ comprando · 1 sin fase')
  })

  it('sin ítems dice que no hay repuestos todavía', () => {
    expect(resumenDeFases([])).toBe('Sin repuestos todavía')
    expect(resumenDeFases([fase('Comprando', 0)])).toBe('Sin repuestos todavía')
  })

  it('la barra tiene un tramo por fase con ítems, tan ancho como ellos', () => {
    expect(segmentosDeFases([fase('A', 3), fase('B', 0), fase(null, 1)])).toEqual([
      { clave: 'f-A', color: '#0ea5e9', items: 3 },
      { clave: 'sin-fase-1', color: null, items: 1 },
    ])
  })
})

describe('avisoDelAp', () => {
  const aviso = (apVenceEl: string | null, cerradoEn: string | null = null) =>
    avisoDelAp({ apVenceEl, cerradoEn }, contexto)

  it('sin AP no se dibuja', () => {
    expect(aviso(null)).toBeNull()
  })

  it('cuenta los días del calendario de la empresa y avisa en ámbar con 30 o menos', () => {
    expect(aviso('2027-01-01')).toEqual({ texto: 'AP vence en 12 días', tono: 'pronto' })
    expect(aviso('2026-12-21')).toEqual({ texto: 'AP vence mañana', tono: 'pronto' })
    expect(aviso('2026-12-20')).toEqual({ texto: 'AP vence hoy', tono: 'pronto' })
    expect(aviso('2027-01-19')).toEqual({ texto: 'AP vence en 30 días', tono: 'pronto' })
    expect(aviso('2027-01-20')).toEqual({ texto: 'AP vence en 31 días', tono: 'normal' })
  })

  it('vencido va en rojo y con su texto', () => {
    expect(aviso('2026-12-19')).toEqual({ texto: 'AP venció ayer', tono: 'vencido' })
    expect(aviso('2026-12-10')).toEqual({ texto: 'AP venció hace 10 días', tono: 'vencido' })
  })

  it('en un proyecto cerrado el texto queda, sin tono', () => {
    expect(aviso('2026-12-10', '2026-12-01T00:00:00Z')?.tono).toBe('normal')
    expect(aviso('2026-12-21', '2026-12-01T00:00:00Z')?.tono).toBe('normal')
  })
})

describe('un proyecto quieto', () => {
  const quieto = (cambios: Partial<Parameters<typeof diasQuieto>[0]> = {}) =>
    diasQuieto(
      { cerradoEn: null, pendientes: 2, ultimaActividad: '2026-11-29T16:00:00Z', ...cambios },
      contexto,
    )

  it('abierto, con repuestos por llegar y 14 días o más sin movimiento', () => {
    expect(quieto()).toBe(21)
    expect(quieto({ ultimaActividad: '2026-12-06T16:00:00Z' })).toBe(14)
    expect(quieto({ ultimaActividad: '2026-12-07T16:00:00Z' })).toBeNull()
  })

  it('un cerrado o uno sin pendientes nunca está quieto', () => {
    expect(quieto({ cerradoEn: '2026-12-01T00:00:00Z' })).toBeNull()
    expect(quieto({ pendientes: 0 })).toBeNull()
  })
})

describe('textoDelUltimoMovimiento', () => {
  it('lo dice en relativo', () => {
    expect(textoDelUltimoMovimiento({ ultimaActividad: '2026-12-17T16:00:00Z' }, contexto)).toBe(
      'Último movimiento hace 3 días',
    )
  })
})
