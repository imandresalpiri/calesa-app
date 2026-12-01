import { describe, expect, it } from 'vitest'
import { acomodoDeFabrica } from './acomodo-de-fabrica'
import type { AcomodoDelAlta, TarjetaDelAcomodo } from './acomodo-del-alta'
import { campoDePrueba, DE_FABRICA, enGrupo } from './acomodo.soporte'
import { completarElAcomodo, limpiarParaGuardar } from './completar-el-acomodo'

const tarjeta = (
  id: string,
  [columna, fila, ancho, alto]: [number, number, number, number],
  claves: string[],
): TarjetaDelAcomodo => ({
  id,
  titulo: null,
  nota: null,
  columna,
  fila,
  ancho,
  alto,
  campos: claves.map((clave) => ({ clave, ancho: 'mitad' })),
})

const FIJOS = ['telefono_principal', 'nombre', 'telefonos_extra', 'tipo', 'origen']

const propio = (...tarjetas: TarjetaDelAcomodo[]) => ({
  estado: 'propio' as const,
  acomodo: { version: 1 as const, tarjetas },
})

const resumen = (a: AcomodoDelAlta) =>
  Object.fromEntries(
    a.tarjetas.map((t) => [
      t.id,
      { lugar: [t.columna, t.fila, t.ancho, t.alto], campos: t.campos.map((c) => c.clave) },
    ]),
  )

// Todo en una tarjeta ancha: lo que esté fuera de ella es lo que se agregó.
const TODO = [...FIJOS, 'edad', 'genero', 'ciudad', 'pais', 'direccion', 'notas']

describe('completarElAcomodo', () => {
  it('sin uno propio (o ilegible), el de fábrica de hoy', () => {
    expect(completarElAcomodo({ estado: 'fabrica' }, DE_FABRICA)).toEqual(
      acomodoDeFabrica(DE_FABRICA),
    )
    expect(completarElAcomodo({ estado: 'ilegible' }, DE_FABRICA)).toEqual(
      acomodoDeFabrica(DE_FABRICA),
    )
  })

  it('uno completo queda como estaba (lugares, anchos y orden)', () => {
    const lectura = propio(tarjeta('todo', [3, 2, 8, 3], [...TODO].reverse()))
    expect(completarElAcomodo(lectura, DE_FABRICA)).toEqual(lectura.acomodo)
  })

  it('se salta un campo borrado, uno apagado y uno repetido', () => {
    const layout = DE_FABRICA.map((c) => (c.clave === 'pais' ? { ...c, activo: false } : c))
    const lectura = propio(
      tarjeta('a', [1, 1, 6, 1], [...TODO, 'borrado']),
      tarjeta('b', [7, 1, 6, 1], ['edad', 'nombre']),
    )
    expect(resumen(completarElAcomodo(lectura, layout))).toEqual({
      a: { lugar: [1, 1, 6, 1], campos: TODO.filter((c) => c !== 'pais') },
      b: { lugar: [7, 1, 6, 1], campos: [] },
    })
  })

  it('un campo nuevo cae al final de la última tarjeta (en orden de lectura) con otro de su grupo', () => {
    const layout = [...DE_FABRICA, campoDePrueba({ clave: 'barrio', ...enGrupo('Ubicación', 2) })]
    const lectura = propio(
      tarjeta('a', [7, 1, 6, 1], [...FIJOS, 'ciudad', 'edad', 'genero', 'notas']),
      tarjeta('b', [1, 2, 6, 1], ['pais']),
      tarjeta('c', [7, 2, 6, 1], ['direccion']),
    )
    expect(resumen(completarElAcomodo(lectura, layout))['c']?.campos).toEqual([
      'direccion',
      'barrio',
    ])
  })

  it('sin otro de su grupo, a su tarjeta de fábrica; sin ella, a una nueva en la columna 7 debajo de todo', () => {
    const layout = [...DE_FABRICA, campoDePrueba({ clave: 'rubro' })]
    const lectura = propio(
      tarjeta('a', [1, 1, 6, 3], [...FIJOS, 'edad', 'genero', 'notas']),
      tarjeta('grupo-g-ubicacion', [7, 1, 6, 1], []),
    )
    expect(resumen(completarElAcomodo(lectura, layout))).toEqual({
      a: { lugar: [1, 1, 6, 3], campos: [...FIJOS, 'edad', 'genero', 'notas'] },
      'grupo-g-ubicacion': { lugar: [7, 1, 6, 1], campos: ['ciudad', 'pais', 'direccion'] },
      otros: { lugar: [7, 4, 6, 1], campos: ['rubro'] },
    })
  })

  it('lo agregado va a lo ancho; un control fijo que falta, a su tarjeta de fábrica o a la primera', () => {
    const lectura = propio(
      tarjeta('t-1', [7, 1, 6, 1], ['nombre']),
      tarjeta('contacto', [1, 2, 6, 1], ['telefono_principal', ...TODO.slice(5)]),
    )
    const completo = completarElAcomodo(lectura, DE_FABRICA)
    expect(resumen(completo)).toEqual({
      't-1': { lugar: [7, 1, 6, 1], campos: ['nombre', 'tipo', 'origen'] },
      contacto: {
        lugar: [1, 2, 6, 1],
        campos: ['telefono_principal', ...TODO.slice(5), 'telefonos_extra'],
      },
    })
    expect(completo.tarjetas[0]?.campos.at(-1)).toEqual({ clave: 'origen', ancho: 'entera' })
  })

  it('con 20 tarjetas, lo que no tiene dónde ir cae en la última en orden de lectura', () => {
    const veinte = Array.from({ length: 20 }, (_, i) =>
      tarjeta(`t-${String(i)}`, [1, i + 1, 6, 1], i === 0 ? FIJOS : []),
    )
    const completo = completarElAcomodo(propio(...veinte), DE_FABRICA)
    expect(completo.tarjetas).toHaveLength(20)
    expect(completo.tarjetas[19]?.campos.map((c) => c.clave)).toEqual([
      'notas',
      'edad',
      'genero',
      'ciudad',
      'pais',
      'direccion',
    ])
  })
})

describe('limpiarParaGuardar', () => {
  it('quita lo que no es del layout ni fijo y lo repetido; deja un apagado; recorta los textos', () => {
    const layout = DE_FABRICA.map((c) => (c.clave === 'pais' ? { ...c, activo: false } : c))
    const a: AcomodoDelAlta = {
      version: 1,
      tarjetas: [
        { ...tarjeta('a', [1, 1, 6, 1], [...FIJOS, 'pais', 'borrado']), titulo: '  Hola ' },
        { ...tarjeta('b', [7, 1, 6, 1], ['nombre', 'edad']), titulo: '   ', nota: ' Para ti ' },
      ],
    }
    const limpio = limpiarParaGuardar(a, layout)
    expect(limpio.tarjetas.map((t) => [t.titulo, t.nota, t.campos.map((c) => c.clave)])).toEqual([
      ['Hola', null, [...FIJOS, 'pais']],
      [null, 'Para ti', ['edad']],
    ])
  })
})
