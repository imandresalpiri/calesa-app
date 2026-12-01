import { describe, expect, it } from 'vitest'
import type { AcomodoDelAlta, TarjetaDelAcomodo } from './acomodo-del-alta'
import { campoDePrueba, DE_FABRICA } from './acomodo.soporte'
import {
  NOTA_DE_CONTACTO,
  NOTA_DE_OPCIONALES,
  NOTA_DEL_NOMBRE,
  NOTA_DEL_TELEFONO,
  aplicarElAcomodo,
  camposEnOrdenDeTarjetas,
  type colocarLasTarjetas,
} from './aplicar-el-acomodo'

const tarjeta = (
  id: string,
  [columna, fila, ancho, alto]: [number, number, number, number],
  claves: string[],
  textos: Partial<Pick<TarjetaDelAcomodo, 'titulo' | 'nota'>> = {},
): TarjetaDelAcomodo => ({
  id,
  titulo: textos.titulo ?? null,
  nota: textos.nota ?? null,
  columna,
  fila,
  ancho,
  alto,
  campos: claves.map((clave) => ({ clave, ancho: 'entera' })),
})

const acomodo = (...tarjetas: TarjetaDelAcomodo[]): AcomodoDelAlta => ({ version: 1, tarjetas })

const resumen = (tarjetas: ReturnType<typeof colocarLasTarjetas>) =>
  tarjetas.map((t) => ({ titulo: t.titulo, controles: t.controles.map((c) => c.clave) }))

describe('aplicarElAcomodo', () => {
  it('el de fábrica en orden de lectura: fila por fila, de izquierda a derecha', () => {
    expect(
      resumen(aplicarElAcomodo({ estado: 'fabrica' }, DE_FABRICA, { telefonosExtra: true })),
    ).toEqual([
      { titulo: 'Contacto', controles: ['telefono_principal', 'nombre', 'telefonos_extra'] },
      { titulo: 'Datos personales', controles: ['edad', 'genero'] },
      { titulo: 'Notas', controles: ['notas'] },
      { titulo: 'Ubicación', controles: ['ciudad', 'pais', 'direccion'] },
      { titulo: 'Clasificación', controles: ['tipo', 'origen'] },
    ])
  })

  it('ilegible dibuja el de fábrica', () => {
    expect(aplicarElAcomodo({ estado: 'ilegible' }, DE_FABRICA, { telefonosExtra: true })).toEqual(
      aplicarElAcomodo({ estado: 'fabrica' }, DE_FABRICA, { telefonosExtra: true }),
    )
  })

  it('un campo configurable trae su campo; un control fijo no', () => {
    const [contacto, datos] = aplicarElAcomodo({ estado: 'fabrica' }, DE_FABRICA, {
      telefonosExtra: true,
    })
    expect(contacto?.controles.every((c) => c.campo === null)).toBe(true)
    expect(datos?.controles.map((c) => c.campo?.etiqueta)).toEqual(['Edad', 'Género'])
  })

  it('sin teléfonos extra no está el control, y una tarjeta que sólo los tenía no se dibuja (en el editor sí, vacía)', () => {
    const propio = acomodo(
      tarjeta('contacto', [1, 1, 6, 1], ['telefono_principal', 'nombre']),
      tarjeta('t-1', [7, 1, 6, 1], ['telefonos_extra']),
      tarjeta('t-2', [1, 2, 6, 1], []),
    )
    const lectura = { estado: 'propio' as const, acomodo: propio }
    const ids = (t: { id: string }[]) => t.map((x) => x.id)
    expect(ids(aplicarElAcomodo(lectura, [], { telefonosExtra: false }))).not.toContain('t-1')
    expect(ids(aplicarElAcomodo(lectura, [], { telefonosExtra: true }))).toContain('t-1')
    expect(ids(aplicarElAcomodo(lectura, [], { telefonosExtra: true }))).not.toContain('t-2')
    expect(
      ids(aplicarElAcomodo(lectura, [], { telefonosExtra: false, conVacias: true })),
    ).toContain('t-2')
  })

  it('el título propio manda; la nota nula es la automática y la vacía, ninguna', () => {
    const propio = acomodo(
      tarjeta('contacto', [1, 1, 12, 1], ['telefono_principal', 'nombre'], {
        titulo: 'Quién es',
        nota: '',
      }),
      tarjeta('t-1', [1, 2, 6, 1], ['edad'], { nota: 'Para el asesor.' }),
      tarjeta('t-2', [7, 2, 6, 1], ['genero']),
    )
    const tarjetas = aplicarElAcomodo({ estado: 'propio', acomodo: propio }, DE_FABRICA, {
      telefonosExtra: false,
    })
    expect(tarjetas.map((t) => [t.titulo, t.nota])).toEqual([
      ['Quién es', null],
      ['Tarjeta nueva', 'Para el asesor.'],
      ['Tarjeta nueva', NOTA_DE_OPCIONALES],
      // Lo que faltaba cae en tarjetas de fábrica nuevas, debajo de todo, a la derecha; tipo y origen, sin la suya, en la primera.
      ['Notas', NOTA_DE_OPCIONALES],
      ['Ubicación', NOTA_DE_OPCIONALES],
    ])
  })
})

describe('la nota automática', () => {
  const notas = (layout = DE_FABRICA) =>
    Object.fromEntries(
      aplicarElAcomodo({ estado: 'fabrica' }, layout, { telefonosExtra: true }).map((t) => [
        t.titulo,
        t.nota,
      ]),
    )

  it('los obligatorios en Contacto, «Opcionales.» sin requeridos, nada con uno y nada en Clasificación', () => {
    const conRequerido = DE_FABRICA.map((c) => (c.clave === 'edad' ? { ...c, requerido: true } : c))
    expect(notas(conRequerido)).toEqual({
      Contacto: NOTA_DE_CONTACTO,
      Notas: NOTA_DE_OPCIONALES,
      'Datos personales': null,
      Ubicación: NOTA_DE_OPCIONALES,
      Clasificación: null,
    })
  })

  it('con el teléfono o el nombre solos, el que está', () => {
    const propio = acomodo(
      tarjeta('contacto', [1, 1, 6, 1], ['telefono_principal']),
      tarjeta('t-1', [7, 1, 6, 1], ['nombre', 'edad']),
    )
    const tarjetas = aplicarElAcomodo({ estado: 'propio', acomodo: propio }, DE_FABRICA, {
      telefonosExtra: true,
    })
    expect(tarjetas.slice(0, 2).map((t) => t.nota)).toEqual([NOTA_DEL_TELEFONO, NOTA_DEL_NOMBRE])
  })
})

describe('camposEnOrdenDeTarjetas', () => {
  it('los campos del de fábrica en orden de lectura; los apagados no', () => {
    const layout = [...DE_FABRICA, campoDePrueba({ clave: 'rubro', activo: false })]
    expect(camposEnOrdenDeTarjetas(layout).map((c) => c.clave)).toEqual([
      'edad',
      'genero',
      'notas',
      'ciudad',
      'pais',
      'direccion',
    ])
  })
})
