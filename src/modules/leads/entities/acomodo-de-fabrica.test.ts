import { describe, expect, it } from 'vitest'
import {
  TITULO_DE_TARJETA_NUEVA,
  TITULO_SIN_GRUPO,
  acomodoDeFabrica,
  tituloAutomatico,
} from './acomodo-de-fabrica'
import { campoDePrueba, DE_FABRICA } from './acomodo.soporte'
import { validarElAcomodo } from './validar-el-acomodo'

const resumen = (layout = DE_FABRICA) =>
  acomodoDeFabrica(layout).tarjetas.map((t) => ({
    id: t.id,
    lugar: [t.columna, t.fila, t.ancho, t.alto],
    campos: t.campos.map((c) => c.clave),
  }))

describe('acomodoDeFabrica', () => {
  it('Contacto y Notas a la izquierda; un grupo por fila y Clasificación a la derecha; Notas llega hasta la última fila de la derecha', () => {
    expect(resumen()).toEqual([
      {
        id: 'contacto',
        lugar: [1, 1, 6, 1],
        campos: ['telefono_principal', 'nombre', 'telefonos_extra'],
      },
      { id: 'notas', lugar: [1, 2, 6, 2], campos: ['notas'] },
      { id: 'grupo-g-datos-personales', lugar: [7, 1, 6, 1], campos: ['edad', 'genero'] },
      { id: 'grupo-g-ubicacion', lugar: [7, 2, 6, 1], campos: ['ciudad', 'pais', 'direccion'] },
      { id: 'clasificacion', lugar: [7, 3, 6, 1], campos: ['tipo', 'origen'] },
    ])
  })

  it('títulos y notas automáticos, todo control a lo ancho, y la base lo acepta', () => {
    const acomodo = acomodoDeFabrica(DE_FABRICA)
    expect(acomodo.tarjetas.every((t) => t.titulo === null && t.nota === null)).toBe(true)
    expect(acomodo.tarjetas.flatMap((t) => t.campos).every((c) => c.ancho === 'entera')).toBe(true)
    expect(validarElAcomodo(acomodo)).toEqual({ ok: true })
  })

  it('los sin grupo van en «Otros datos», antes de Clasificación; un grupo apagado y las notas apagadas no salen', () => {
    const layout = [
      ...DE_FABRICA.map((c) =>
        c.grupo === 'Ubicación' || c.clave === 'notas' ? { ...c, activo: false } : c,
      ),
      campoDePrueba({ clave: 'rubro' }),
    ]
    expect(resumen(layout).map((t) => [t.id, t.lugar])).toEqual([
      ['contacto', [1, 1, 6, 1]],
      ['grupo-g-datos-personales', [7, 1, 6, 1]],
      ['otros', [7, 2, 6, 1]],
      ['clasificacion', [7, 3, 6, 1]],
    ])
  })

  it('un «Notas» de una línea queda en su grupo; Notas mide de 1 a 6 filas', () => {
    const deUnaLinea = DE_FABRICA.map((c) =>
      c.clave === 'notas' ? { ...c, tipo: 'texto' as const } : c,
    )
    expect(resumen(deUnaLinea).find((t) => t.id === 'grupo-g-notas')?.campos).toEqual(['notas'])
    const soloNotas = DE_FABRICA.filter((c) => c.clave === 'notas')
    expect(resumen(soloNotas).find((t) => t.id === 'notas')?.lugar).toEqual([1, 2, 6, 1])
    const muchos = Array.from({ length: 9 }, (_, i) =>
      campoDePrueba({
        clave: `c_${String(i)}`,
        grupo: `G${String(i)}`,
        grupoId: `g${String(i)}`,
        ordenDelGrupo: i,
      }),
    )
    expect(resumen([...soloNotas, ...muchos]).find((t) => t.id === 'notas')?.lugar).toEqual([
      1, 2, 6, 6,
    ])
  })
})

describe('tituloAutomatico', () => {
  it('el de fábrica, el nombre del grupo, «Otros datos» si el grupo ya no está, y el de una tarjeta nueva', () => {
    expect(tituloAutomatico('contacto', DE_FABRICA)).toBe('Contacto')
    expect(tituloAutomatico('notas', DE_FABRICA)).toBe('Notas')
    expect(tituloAutomatico('clasificacion', DE_FABRICA)).toBe('Clasificación')
    expect(tituloAutomatico('otros', DE_FABRICA)).toBe(TITULO_SIN_GRUPO)
    expect(tituloAutomatico('grupo-g-ubicacion', DE_FABRICA)).toBe('Ubicación')
    expect(tituloAutomatico('grupo-borrado', DE_FABRICA)).toBe(TITULO_SIN_GRUPO)
    expect(tituloAutomatico('t-1', DE_FABRICA)).toBe(TITULO_DE_TARJETA_NUEVA)
  })
})
