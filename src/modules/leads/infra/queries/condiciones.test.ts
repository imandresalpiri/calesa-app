import { describe, expect, it } from 'vitest'
import type { Filtrable } from '@/shared/lib/supabase/consultas'
import type { CondicionDeFiltro, CondicionDeLead } from '../../entities/filtros'
import { aplicarCondicionesDeLeads } from './condiciones'

interface Anotador extends Filtrable<Anotador> {
  pedidos: string[]
}

function anotador(pedidos: string[] = []): Anotador {
  const con = (pedido: string) => anotador([...pedidos, pedido])
  return {
    pedidos,
    in: (columna, valores) => con(`${columna}=in.(${valores.join(',')})`),
    eq: (columna, valor) => con(`${columna}=eq.${String(valor)}`),
    is: (columna) => con(`${columna}=is.null`),
    gte: (columna, valor) => con(`${columna}=gte.${String(valor)}`),
    lte: (columna, valor) => con(`${columna}=lte.${String(valor)}`),
    lt: (columna, valor) => con(`${columna}=lt.${String(valor)}`),
    ilike: (columna, patron) => con(`${columna}=ilike.${patron}`),
    contains: (columna, valor) => con(`${columna}=cs.${JSON.stringify(valor)}`),
    overlaps: (columna, valores) => con(`${columna}=ov.{${valores.join(',')}}`),
    or: (filtros) => con(`or=(${filtros})`),
  }
}

const pedidosDe = (...condiciones: CondicionDeLead[]) =>
  aplicarCondicionesDeLeads(anotador(), condiciones).pedidos

describe('aplicarCondicionesDeLeads', () => {
  it('sin condiciones no toca la consulta', () => {
    expect(pedidosDe()).toEqual([])
  })

  it('la búsqueda mira el nombre, con el texto literal y citado', () => {
    expect(
      pedidosDe({
        tipo: 'busqueda',
        texto: 'a, b (c) "d" 50%_',
        numero: null,
        soloNumero: false,
        idsDelNumero: [],
      }),
    ).toEqual(['or=(nombre.ilike."*a, b (c) \\"d\\" 50\\\\%\\\\_*")'])
  })

  const ID = '5a1f5b0e-6f0a-4f6e-9a55-1b6e2a1f0c11'

  it('un número suma el lead con ese número (ya resuelto a su id), y nunca el teléfono', () => {
    const pedidos = pedidosDe({
      tipo: 'busqueda',
      texto: '124',
      numero: 124,
      soloNumero: false,
      idsDelNumero: [ID],
    })
    expect(pedidos).toEqual([`or=(nombre.ilike."*124*",id.in.(${ID}))`])
    expect(pedidos.join()).not.toMatch(/telefono|numero/)
  })

  it('«#124» busca sólo el número: el lead con ese id, o ninguno', () => {
    const base = { tipo: 'busqueda', texto: '124', numero: 124, soloNumero: true } as const
    expect(pedidosDe({ ...base, idsDelNumero: [ID] })).toEqual([`or=(id.in.(${ID}))`])
    // Sin lead con ese número (o que no se ve): un id que ninguna fila tiene.
    expect(pedidosDe({ ...base, idsDelNumero: [] })).toEqual([
      'id=in.(00000000-0000-0000-0000-000000000000)',
    ])
  })

  it('un número sin lead visible sigue buscando el nombre', () => {
    expect(
      pedidosDe({
        tipo: 'busqueda',
        texto: '124',
        numero: 124,
        soloNumero: false,
        idsDelNumero: [],
      }),
    ).toEqual(['or=(nombre.ilike."*124*")'])
  })

  it('tipo y origen del lead son columnas; «míos» es la cartera', () => {
    expect(
      pedidosDe(
        { tipo: 'columna_en', columna: 'tipo_lead_id', valores: ['t1'] },
        { tipo: 'columna_en', columna: 'origen_lead_id', valores: ['o1', 'o2'] },
        { tipo: 'en_cartera', desdeLaCartera: false },
      ),
    ).toEqual(['tipo_lead_id=in.(t1)', 'origen_lead_id=in.(o1,o2)', 'en_cartera=eq.true'])
  })
})

describe('aplicarCondicionesDeLeads: atributos y marcas', () => {
  it('los atributos pasan por la traducción compartida, sobre la columna que eligió el layout (9h)', () => {
    expect(
      pedidosDe({ tipo: 'atributo_texto', clave: 'ciudad', texto: 'cruz', columna: 'atributos' }),
    ).toEqual(['atributos->>ciudad=ilike.*cruz*'])
    expect(
      pedidosDe(
        {
          tipo: 'atributos_contienen',
          alternativas: [{ ciudad: 'lp' }],
          columna: 'atributos_publicos',
        },
        {
          tipo: 'atributo_rango_numero',
          clave: 'edad',
          min: 30,
          max: null,
          columna: 'atributos_publicos',
        },
      ),
    ).toEqual(['atributos_publicos=cs.{"ciudad":"lp"}', 'atributos_publicos->edad=gte.30'])
  })

  it('las marcas de quien mira van sobre las columnas de la vista', () => {
    expect(
      pedidosDe(
        { tipo: 'tachado', valor: false },
        { tipo: 'favorito', valor: true },
        { tipo: 'etiquetas', ids: ['a', 'b'] },
      ),
    ).toEqual(['esta_tachado=eq.false', 'es_favorito=eq.true', 'etiquetas=ov.{a,b}'])
  })

  it('«Sin seguimiento» pide sin último seguimiento y creado antes del instante; su contrario, lo opuesto', () => {
    const creadosAntesDe = '2026-11-20T12:00:00.000Z'
    expect(pedidosDe({ tipo: 'sin_seguimiento', valor: true, creadosAntesDe })).toEqual([
      'ultimo_seguimiento_en=is.null',
      `creado_en=lt.${creadosAntesDe}`,
    ])
    expect(pedidosDe({ tipo: 'sin_seguimiento', valor: false, creadosAntesDe })).toEqual([
      `or=(ultimo_seguimiento_en.not.is.null,creado_en.gte.${creadosAntesDe})`,
    ])
  })

  it('«Último seguimiento» compara la fecha de la fila', () => {
    const borde = '2026-11-25T12:00:00.000Z'
    expect(pedidosDe({ tipo: 'ultimo_seguimiento', desde: borde })).toEqual([
      `ultimo_seguimiento_en=gte.${borde}`,
    ])
    expect(pedidosDe({ tipo: 'ultimo_seguimiento', antesDe: borde })).toEqual([
      `ultimo_seguimiento_en=lt.${borde}`,
    ])
  })
})

describe('aplicarCondicionesDeLeads: el resto de un listado que ordena', () => {
  const resto = (...condiciones: CondicionDeFiltro[]) =>
    pedidosDe({ tipo: 'no_cumple', condiciones })
  const borde = '2026-11-25T12:00:00.000Z'

  it('no cumplir alguno es un solo `or`, en el orden de los filtros, y un nulo tampoco cumple', () => {
    expect(
      resto(
        { tipo: 'en_cartera', desdeLaCartera: false },
        { tipo: 'columna_en', columna: 'origen_lead_id', valores: ['o1', 'o2'] },
      ),
    ).toEqual([
      'or=(en_cartera.not.is.true,origen_lead_id.not.in.("o1","o2"),origen_lead_id.is.null)',
    ])
  })

  it('cada filtro con lo contrario', () => {
    expect(resto({ tipo: 'ultimo_seguimiento', desde: borde })).toEqual([
      `or=(ultimo_seguimiento_en.lt."${borde}",ultimo_seguimiento_en.is.null)`,
    ])
    expect(resto({ tipo: 'ultimo_seguimiento', antesDe: borde })).toEqual([
      `or=(ultimo_seguimiento_en.gte."${borde}",ultimo_seguimiento_en.is.null)`,
    ])
    expect(resto({ tipo: 'sin_seguimiento', valor: true, creadosAntesDe: borde })).toEqual([
      `or=(ultimo_seguimiento_en.not.is.null,creado_en.gte."${borde}")`,
    ])
    expect(resto({ tipo: 'sin_seguimiento', valor: false, creadosAntesDe: borde })).toEqual([
      `or=(and(ultimo_seguimiento_en.is.null,creado_en.lt."${borde}"))`,
    ])
    expect(
      resto(
        { tipo: 'tachado', valor: true },
        { tipo: 'favorito', valor: false },
        { tipo: 'etiquetas', ids: ['a', 'b'] },
      ),
    ).toEqual([
      'or=(esta_tachado.not.is.true,es_favorito.not.is.false,etiquetas.not.ov."{a,b}",etiquetas.is.null)',
    ])
  })

  it('un campo, sobre su columna', () => {
    expect(
      resto({ tipo: 'atributo_texto', clave: 'ci', texto: '123', columna: 'atributos_publicos' }),
    ).toEqual(['or=(atributos_publicos->>ci.not.ilike."*123*",atributos_publicos->>ci.is.null)'])
  })

  it('sin filtros no hay resto', () => {
    expect(resto()).toEqual(['id=in.(00000000-0000-0000-0000-000000000000)'])
  })
})
