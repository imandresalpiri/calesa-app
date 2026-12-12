import { describe, expect, it } from 'vitest'
import {
  filasDeLaListaDesde,
  repartirLaLista,
  textoDeLosRepuestos,
  totalDeRepuestos,
  type FilaDeLaLista,
} from './lista-del-proyecto'

const cruda = (extra: Record<string, unknown> = {}) => ({
  id: '00000000-0000-4000-8000-000000000001',
  numero: 3,
  estado: 'borrador',
  moneda: 'USD',
  total: '375.00',
  creado_en: '2026-11-12T10:00:00+00:00',
  aceptada_en: null,
  actualizado_en: '2026-11-12T10:00:00+00:00',
  creador: { nombre: ' Rita ' },
  lineas: [{ bloque: 'importado' }, { bloque: 'importado' }, { bloque: 'local' }],
  ...extra,
})

const fila = (numero: number, estado: FilaDeLaLista['estado']): FilaDeLaLista => ({
  ...(filasDeLaListaDesde([cruda({ numero, estado })])?.[0] as FilaDeLaLista),
})

describe('filasDeLaListaDesde', () => {
  it('cuenta los repuestos por bloque y recorta el nombre de quien la creó', () => {
    const [f] = filasDeLaListaDesde([cruda()]) ?? []
    expect(f?.importados).toBe(2)
    expect(f?.locales).toBe(1)
    expect(f?.creadaPor).toBe('Rita')
    expect(f?.total).toBe('375.00')
  })

  it('sin creador o sin líneas: nulo y ceros; un total nulo sigue nulo', () => {
    const [f] = filasDeLaListaDesde([cruda({ creador: null, lineas: [], total: null })]) ?? []
    expect(f).toMatchObject({ creadaPor: null, importados: 0, locales: 0, total: null })
  })

  it('una fila que no tiene la forma esperada anula la lectura', () => {
    expect(filasDeLaListaDesde([cruda({ lineas: [{ bloque: 'raro' }] })])).toBeNull()
  })
})

describe('los textos de los repuestos', () => {
  it('nombra cada bloque con su plural', () => {
    expect(textoDeLosRepuestos(6, 2)).toBe('6 importados · 2 locales')
    expect(textoDeLosRepuestos(1, 1)).toBe('1 importado · 1 local')
    expect(textoDeLosRepuestos(0, 3)).toBe('3 locales')
    expect(textoDeLosRepuestos(0, 0)).toBe('Sin repuestos')
  })

  it('suma los dos bloques', () => {
    expect(totalDeRepuestos(6, 2)).toBe('8 repuestos')
    expect(totalDeRepuestos(1, 0)).toBe('1 repuesto')
    expect(totalDeRepuestos(0, 0)).toBe('Sin repuestos')
  })
})

describe('repartirLaLista', () => {
  it('la aceptada va sola arriba y las anuladas al final, cada grupo de la más nueva a la más vieja', () => {
    const { aceptada, demas } = repartirLaLista([
      fila(6, 'anulada'),
      fila(5, 'borrador'),
      fila(4, 'anulada'),
      fila(3, 'aceptada'),
      fila(2, 'borrador'),
    ])
    expect(aceptada?.numero).toBe(3)
    expect(demas.map((f) => f.numero)).toEqual([5, 2, 6, 4])
  })

  it('sin aceptada no reserva el lugar', () => {
    const { aceptada, demas } = repartirLaLista([fila(2, 'borrador'), fila(1, 'anulada')])
    expect(aceptada).toBeNull()
    expect(demas).toHaveLength(2)
  })
})
