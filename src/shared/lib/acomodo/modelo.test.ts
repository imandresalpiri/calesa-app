import { describe, expect, it } from 'vitest'
import type { AcomodoDelAlta, LecturaDelAcomodo, TarjetaDelAcomodo } from './forma'
import {
  aplicarElAcomodo,
  clavesEnOrden,
  colocarLasTarjetas,
  completarElAcomodo,
  limpiarParaGuardar,
  nombreDelControl,
  nombresDelAcomodo,
  type CampoDelModelo,
  type ModeloDelAcomodo,
} from './modelo'

// Un alta cualquiera: un control fijo («nombre») y campos de dos grupos; el modelo no sabe de leads ni de vehículos.
const campo = (clave: string, grupoId: string | null, activo = true): CampoDelModelo => ({
  clave,
  etiqueta: clave.toUpperCase(),
  grupoId,
  activo,
  requerido: false,
})

const tarjeta = (
  id: string,
  campos: string[],
  lugar: Partial<Pick<TarjetaDelAcomodo, 'columna' | 'fila' | 'ancho' | 'alto'>> = {},
): TarjetaDelAcomodo => ({
  id,
  titulo: null,
  nota: null,
  columna: 1,
  fila: 1,
  ancho: 6,
  alto: 1,
  ...lugar,
  campos: campos.map((clave) => ({ clave, ancho: 'entera' })),
})

const FABRICA: AcomodoDelAlta = {
  version: 1,
  tarjetas: [
    tarjeta('principal', ['nombre', 'marca']),
    tarjeta('precio', ['precio'], { columna: 7 }),
  ],
}

const modeloCon = (campos: CampoDelModelo[]): ModeloDelAcomodo => ({
  campos,
  fijos: ['nombre'],
  obligatorios: { claves: ['nombre'], motivo: 'Falta el nombre.' },
  fabrica: FABRICA,
  tituloAutomatico: (id) => (id === 'principal' ? 'Lo principal' : `Tarjeta ${id}`),
  notaAutomatica: (controles) => (controles.length > 1 ? `${controles.length} datos` : null),
  nombreDelFijo: (clave) => (clave === 'nombre' ? 'Nombre' : undefined),
})

const MODELO = modeloCon([campo('marca', 'g1'), campo('precio', 'g2'), campo('color', 'g1')])

const propio = (tarjetas: TarjetaDelAcomodo[]): LecturaDelAcomodo => ({
  estado: 'propio',
  acomodo: { version: 1, tarjetas },
})

const clavesPorTarjeta = (acomodo: AcomodoDelAlta) =>
  Object.fromEntries(acomodo.tarjetas.map((t) => [t.id, t.campos.map((c) => c.clave)]))

describe('completarElAcomodo', () => {
  it('sin uno propio (de fábrica, ilegible o vacío) usa el de fábrica', () => {
    expect(completarElAcomodo({ estado: 'fabrica' }, MODELO)).toBe(FABRICA)
    expect(completarElAcomodo({ estado: 'ilegible' }, MODELO)).toBe(FABRICA)
    expect(completarElAcomodo(propio([]), MODELO)).toBe(FABRICA)
  })

  it('quita lo que ya no es un campo activo ni un fijo, y las repetidas', () => {
    // La fábrica se arma con los campos activos de hoy: sin «precio», apagado.
    const modelo = {
      ...modeloCon([campo('marca', 'g1'), campo('precio', 'g2', false)]),
      fabrica: { version: 1 as const, tarjetas: [tarjeta('principal', ['nombre', 'marca'])] },
    }
    const lectura = propio([tarjeta('a', ['nombre', 'marca', 'borrado', 'precio', 'marca'])])
    expect(clavesPorTarjeta(completarElAcomodo(lectura, modelo))).toEqual({
      a: ['nombre', 'marca'],
    })
  })

  it('un campo activo que falta va al final de la última tarjeta con otro de su grupo', () => {
    const lectura = propio([
      tarjeta('a', ['nombre', 'marca']),
      tarjeta('b', ['precio'], { columna: 7 }),
    ])
    expect(clavesPorTarjeta(completarElAcomodo(lectura, MODELO))).toEqual({
      a: ['nombre', 'marca'],
      b: ['precio'],
    })
    const conColor = modeloCon([...MODELO.campos, campo('anio', 'g1')])
    expect(clavesPorTarjeta(completarElAcomodo(lectura, conColor))).toEqual({
      a: ['nombre', 'marca'],
      b: ['precio'],
    })
  })

  it('sin otro de su grupo, va a su tarjeta de fábrica; si tampoco está, a una nueva con ese id', () => {
    const sinPrecio = propio([tarjeta('principal', ['nombre', 'marca'])])
    const completo = completarElAcomodo(sinPrecio, MODELO)
    expect(clavesPorTarjeta(completo)).toEqual({
      principal: ['nombre', 'marca'],
      precio: ['precio'],
    })
    const nueva = completo.tarjetas.find((t) => t.id === 'precio')
    expect(nueva).toMatchObject({ titulo: null, columna: 7, fila: 2, ancho: 6, alto: 1 })
  })

  it('un fijo que falta va al final de su tarjeta de fábrica, o de la primera en orden de lectura', () => {
    const lectura = propio([
      tarjeta('b', ['precio'], { columna: 7 }),
      tarjeta('a', ['marca'], { columna: 1 }),
    ])
    expect(clavesPorTarjeta(completarElAcomodo(lectura, MODELO))).toEqual({
      b: ['precio'],
      a: ['marca', 'nombre'],
    })
  })

  it('conserva títulos y lugares de lo guardado', () => {
    const lectura = propio([
      { ...tarjeta('a', ['nombre', 'marca', 'precio'], { fila: 3 }), titulo: 'Mío', nota: '' },
    ])
    const [unica] = completarElAcomodo(lectura, MODELO).tarjetas
    expect(unica).toMatchObject({ id: 'a', titulo: 'Mío', nota: '', fila: 3 })
  })
})

describe('limpiarParaGuardar', () => {
  it('deja fijos y campos (activos o no) una vez cada uno, con títulos y notas sin espacios en los bordes', () => {
    const modelo = modeloCon([campo('marca', 'g1'), campo('precio', 'g2', false)])
    const acomodo: AcomodoDelAlta = {
      version: 1,
      tarjetas: [
        {
          ...tarjeta('a', ['nombre', 'marca', 'otro', 'precio', 'nombre']),
          titulo: '  ',
          nota: ' Algo ',
        },
        { ...tarjeta('b', ['marca']), titulo: ' Título ', nota: null },
      ],
    }
    const limpio = limpiarParaGuardar(acomodo, modelo)
    expect(clavesPorTarjeta(limpio)).toEqual({ a: ['nombre', 'marca', 'precio'], b: [] })
    expect(limpio.tarjetas.map((t) => [t.titulo, t.nota])).toEqual([
      [null, 'Algo'],
      ['Título', null],
    ])
  })
})

describe('arriba y abajo', () => {
  const conLados: AcomodoDelAlta = {
    version: 1,
    tarjetas: [
      { ...tarjeta('al-pie', ['precio']), alineacion: 'abajo' },
      {
        ...tarjeta('principal', [], { columna: 7 }),
        campos: [
          { clave: 'nombre', ancho: 'entera', alineacion: 'abajo' },
          { clave: 'marca', ancho: 'mitad' },
          { clave: 'color', ancho: 'mitad' },
        ],
      },
    ],
  }

  it('lo de arriba va antes que lo de abajo: las tarjetas y los controles de cada una', () => {
    const colocadas = colocarLasTarjetas(conLados, MODELO)
    expect(colocadas.map((t) => [t.id, t.alineacion])).toEqual([
      ['principal', 'arriba'],
      ['al-pie', 'abajo'],
    ])
    expect(colocadas[0]?.controles.map((c) => [c.clave, c.alineacion])).toEqual([
      ['marca', 'arriba'],
      ['color', 'arriba'],
      ['nombre', 'abajo'],
    ])
    expect(clavesEnOrden({ estado: 'propio', acomodo: conLados }, MODELO)).toEqual([
      'marca',
      'color',
      'nombre',
      'precio',
    ])
  })

  it('completar y limpiar conservan de qué lado va cada pieza, en el mismo orden de claves', () => {
    const completo = completarElAcomodo({ estado: 'propio', acomodo: conLados }, MODELO)
    expect(JSON.stringify(completo)).toBe(JSON.stringify(conLados))
    expect(JSON.stringify(limpiarParaGuardar(conLados, MODELO))).toBe(JSON.stringify(conLados))
  })
})

describe('colocarLasTarjetas', () => {
  const acomodo: AcomodoDelAlta = {
    version: 1,
    tarjetas: [
      tarjeta('abajo', ['precio'], { fila: 2 }),
      tarjeta('derecha', ['color'], { columna: 7 }),
      tarjeta('principal', ['nombre', 'marca']),
      tarjeta('vacia', [], { fila: 3 }),
    ],
  }

  it('va en orden de lectura, con el título y la nota automáticos, sin las tarjetas vacías', () => {
    const colocadas = colocarLasTarjetas(acomodo, MODELO)
    expect(colocadas.map((t) => [t.id, t.titulo, t.nota])).toEqual([
      ['principal', 'Lo principal', '2 datos'],
      ['derecha', 'Tarjeta derecha', null],
      ['abajo', 'Tarjeta abajo', null],
    ])
    expect(colocadas[0]?.controles.map((c) => [c.clave, c.campo?.clave ?? null])).toEqual([
      ['nombre', null],
      ['marca', 'marca'],
    ])
  })

  it('no dibuja los fijos ocultos ni los campos apagados; el editor pide también las vacías', () => {
    const modelo = modeloCon([
      campo('marca', 'g1'),
      campo('precio', 'g2'),
      campo('color', 'g1', false),
    ])
    const colocadas = colocarLasTarjetas(acomodo, modelo, { ocultos: ['nombre'], conVacias: true })
    expect(
      Object.fromEntries(colocadas.map((t) => [t.id, t.controles.map((c) => c.clave)])),
    ).toEqual({ principal: ['marca'], derecha: [], abajo: ['precio'], vacia: [] })
  })

  it('una nota escrita manda sobre la automática; vacía, no hay nota', () => {
    const conNotas: AcomodoDelAlta = {
      version: 1,
      tarjetas: [
        { ...tarjeta('principal', ['nombre', 'marca']), nota: '' },
        { ...tarjeta('b', ['precio'], { fila: 2 }), nota: 'Lo que cuesta' },
      ],
    }
    expect(colocarLasTarjetas(conNotas, MODELO).map((t) => t.nota)).toEqual([null, 'Lo que cuesta'])
  })
})

describe('aplicarElAcomodo y clavesEnOrden', () => {
  it('lo de fábrica con los campos de hoy, colocado, y sus claves en orden de lectura', () => {
    expect(aplicarElAcomodo({ estado: 'fabrica' }, MODELO).map((t) => t.id)).toEqual([
      'principal',
      'precio',
    ])
    const lectura = propio([
      tarjeta('b', ['precio'], { fila: 2 }),
      tarjeta('a', ['nombre', 'marca', 'color']),
    ])
    expect(clavesEnOrden(lectura, MODELO)).toEqual(['nombre', 'marca', 'color', 'precio'])
    expect(clavesEnOrden(lectura, MODELO, { ocultos: ['nombre'] })).toEqual([
      'marca',
      'color',
      'precio',
    ])
  })
})

describe('nombres', () => {
  it('un fijo por su nombre, un campo por su etiqueta, y si no, su clave', () => {
    expect(nombreDelControl('nombre', MODELO)).toBe('Nombre')
    expect(nombreDelControl('marca', MODELO)).toBe('MARCA')
    expect(nombreDelControl('perdido', MODELO)).toBe('perdido')
  })

  it('el editor nombra tarjetas y controles entre comillas', () => {
    const nombres = nombresDelAcomodo(
      { version: 1, tarjetas: [{ ...tarjeta('a', []), titulo: 'Mía' }, tarjeta('principal', [])] },
      MODELO,
    )
    expect([nombres.tarjeta('a'), nombres.tarjeta('principal'), nombres.tarjeta('x')]).toEqual([
      '«Mía»',
      '«Lo principal»',
      '«x»',
    ])
    expect(nombres.campo('marca')).toBe('«MARCA»')
  })
})
