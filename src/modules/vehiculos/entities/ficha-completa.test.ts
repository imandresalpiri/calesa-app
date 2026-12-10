import { describe, expect, it } from 'vitest'
import { gruposDeLaFichaCompleta, type CampoDeLaFicha } from './ficha-completa'
import type { Vehiculo } from './vehiculo'

const VEHICULO: Vehiculo = {
  id: '00000000-0000-0000-0000-000000000001',
  numero: 12,
  origenId: '00000000-0000-0000-0000-0000000000aa',
  titulo: '2021 Toyota RAV4',
  marca: 'Toyota',
  modelo: null,
  anio: 2021,
  vin: 'JTMW1RFV8MD012345',
  lote: '58540656',
  plataforma: 'copart',
  urlOrigen: 'https://copart.com/lot/1',
  precio: 24500,
  precioNegociable: false,
  aceptaPermuta: null,
  placado: true,
  kilometraje: 42000,
  categoriaId: 'c1',
  faseId: null,
  atributos: {},
  leadId: null,
  publicadoWeb: false,
  destacadoWeb: false,
  precioWeb: null,
  precioWebHasta: null,
  precioWebNota: null,
  limpiezaEl: null,
  portadaRuta: null,
  estadoSubasta: null,
  situacion: 'fase',
  cierreSubastaEn: null,
  creadoPor: null,
  creadoEn: '2026-10-13T12:00:00+00:00',
  actualizadoEn: '2026-10-13T12:00:00+00:00',
}

const campo = (clave: string, mas: Partial<CampoDeLaFicha> = {}): CampoDeLaFicha => ({
  clave,
  etiqueta: clave.toUpperCase(),
  tipo: 'texto',
  opciones: [],
  grupo: null,
  ordenDelGrupo: null,
  activo: true,
  ...mas,
})

const grupos = (campos: readonly CampoDeLaFicha[], atributos: Record<string, unknown> = {}) =>
  gruposDeLaFichaCompleta(
    { ...VEHICULO, atributos },
    {
      tipoDeOrigen: 'subasta',
      campos,
      categorias: [{ id: 'c1', nombre: 'SUV', activa: true }],
      locale: 'es-BO',
    },
  )

const grupoDe = (lista: ReturnType<typeof grupos>, titulo: string) =>
  lista.find((uno) => uno.titulo === titulo)?.datos ?? []

describe('gruposDeLaFichaCompleta', () => {
  it('pone los comunes primero y después los grupos del layout en el orden del catálogo', () => {
    const lista = grupos([
      campo('motor', { grupo: 'Mecánica', ordenDelGrupo: 20 }),
      campo('color', { grupo: 'Aspecto', ordenDelGrupo: 10 }),
      campo('suelto'),
    ])
    expect(lista.map((uno) => uno.titulo)).toEqual([
      'Datos principales',
      'Precio',
      'Aspecto',
      'Mecánica',
      'Otros datos',
    ])
  })

  it('un origen sin grupos junta sus campos en un solo «Datos», y sin campos no suma ninguno', () => {
    expect(grupos([campo('a'), campo('b')]).map((uno) => uno.titulo)).toEqual([
      'Datos principales',
      'Precio',
      'Datos',
    ])
    expect(grupos([]).map((uno) => uno.titulo)).toEqual(['Datos principales', 'Precio'])
  })

  it('cada grupo tiene una clave propia aunque el layout repita un título de los comunes', () => {
    const ids = grupos([campo('a', { grupo: 'Precio', ordenDelGrupo: 1 })]).map((uno) => uno.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('deja los vacíos al final de su grupo, en su orden, y no muestra los inactivos', () => {
    const lista = grupos(
      [campo('uno'), campo('dos'), campo('tres'), campo('cuatro'), campo('x', { activo: false })],
      { dos: 'B', cuatro: 'D', x: 'no' },
    )
    expect(grupoDe(lista, 'Datos').map((uno) => uno.clave)).toEqual([
      'dos',
      'cuatro',
      'uno',
      'tres',
    ])
  })
})

describe('gruposDeLaFichaCompleta: cada valor', () => {
  it('un sí o no sale como tal, también el «No», en el layout y en los comunes', () => {
    const lista = grupos([campo('enciende', { tipo: 'booleano' })], { enciende: false })
    expect(grupoDe(lista, 'Datos')[0]?.valor).toEqual({ tipo: 'si_no', valor: false })
    expect(
      grupoDe(lista, 'Datos principales').find((uno) => uno.clave === 'placado')?.valor,
    ).toEqual({ tipo: 'si_no', valor: true })
    expect(grupoDe(lista, 'Precio').map((uno) => [uno.clave, uno.valor])).toEqual([
      ['precio', { tipo: 'monto', valor: 24500 }],
      ['precioNegociable', { tipo: 'si_no', valor: false }],
      ['aceptaPermuta', { tipo: 'vacio' }],
    ])
  })

  it('los comunes salen sin el título, con la categoría por su nombre y el enlace como enlace', () => {
    const principales = grupoDe(grupos([]), 'Datos principales')
    expect(principales.map((uno) => uno.clave)).not.toContain('titulo')
    expect(principales.find((uno) => uno.clave === 'categoriaId')?.valor).toEqual({
      tipo: 'texto',
      texto: 'SUV',
    })
    expect(principales.find((uno) => uno.clave === 'urlOrigen')?.valor).toEqual({
      tipo: 'enlace',
      url: 'https://copart.com/lot/1',
    })
    expect(principales.at(-1)?.clave).toBe('modelo')
  })

  it('un texto largo va a lo ancho y, si no cabe en seis líneas, se corta', () => {
    const lista = grupos(
      [
        campo('nota', { tipo: 'texto_largo' }),
        campo('largo'),
        campo('muy_largo'),
        campo('lineas'),
        campo('corto'),
        campo('sin_nota', { tipo: 'texto_largo' }),
      ],
      {
        nota: 'Corta',
        largo: 'a'.repeat(81),
        muy_largo: 'a'.repeat(400),
        lineas: 'a\nb\nc\nd\ne\nf\ng',
        corto: 'a'.repeat(80),
      },
    )
    expect(grupoDe(lista, 'Datos').map((uno) => [uno.clave, uno.aLoAncho, uno.cortado])).toEqual([
      ['nota', true, false],
      ['largo', true, false],
      ['muy_largo', true, true],
      ['lineas', false, true],
      ['corto', false, false],
      ['sin_nota', false, false],
    ])
  })
})
