import { describe, expect, it } from 'vitest'
import { leerFiltros } from '@/shared/lib/filtros'
import { condicionesDeUltimoSeguimiento } from './filtro-ultimo-seguimiento'
import { esquemaDeFiltrosDeLeads } from './filtros'

const ESQUEMA = esquemaDeFiltrosDeLeads({
  campos: [],
  origenes: [],
  tipos: [],
  verTodos: false,
  etiquetas: [],
})
const AHORA = '2026-12-02T12:00:00.000Z'
const de = (valor: string) =>
  condicionesDeUltimoSeguimiento(leerFiltros(ESQUEMA, { ultimo_seguimiento: valor }), AHORA)

describe('condicionesDeUltimoSeguimiento', () => {
  it('cuenta los días desde el reloj del servidor', () => {
    expect(de('7d')).toEqual([{ tipo: 'ultimo_seguimiento', desde: '2026-11-25T12:00:00.000Z' }])
    expect(de('30d')).toEqual([{ tipo: 'ultimo_seguimiento', desde: '2026-11-02T12:00:00.000Z' }])
    expect(de('mas_de_30d')).toEqual([
      { tipo: 'ultimo_seguimiento', antesDe: '2026-11-02T12:00:00.000Z' },
    ])
  })

  it('«Cualquiera», nada o algo desconocido no filtra', () => {
    expect([de('cualquiera'), de(''), de('90d'), de('constructor')]).toEqual([[], [], [], []])
  })
})
