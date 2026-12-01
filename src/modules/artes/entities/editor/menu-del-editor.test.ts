import { describe, expect, it } from 'vitest'
import { lineasDelMenuDelEditor, MOTIVO_SIN_CONEXION_PARA_ELIMINAR } from './menu-del-editor'
import { MOTIVO_DE_OTRA_PERSONA, MOTIVO_SIN_GESTIONAR } from '../permisos-de-artes'

const YO = 'yo'
const propia = { formato: 'vertical', autorId: YO, visibilidad: 'privada' } as const
const quien = { yo: YO, gestiona: false }

const lineas = (
  plantilla: Parameters<typeof lineasDelMenuDelEditor>[0]['plantilla'] = propia,
  resto: Partial<Parameters<typeof lineasDelMenuDelEditor>[0]> = {},
) => lineasDelMenuDelEditor({ plantilla, quien, enLinea: true, ...resto })
const claves = (l: ReturnType<typeof lineas>) => l.map((x) => x.clave)
const de = (l: ReturnType<typeof lineas>, clave: string) =>
  l.find((x) => x.clave === clave && x.tipo === 'accion')

describe('el «⋯» del editor de artes', () => {
  it('lo de hoy primero y, separado, empezar otra, vaciar y eliminar; los atajos al final', () => {
    expect(claves(lineas())).toEqual([
      'exportar-png',
      'otro-formato',
      'separador-de-la-plantilla',
      'nueva-plantilla',
      'reemplazar',
      'vaciar',
      'eliminar',
      'separador-de-la-ayuda',
      'atajos',
    ])
    expect(lineas().every((l) => l.tipo !== 'accion' || !l.deshabilitada)).toBe(true)
    expect(de(lineas(), 'eliminar')).toMatchObject({
      etiqueta: 'Eliminar la plantilla…',
      destructiva: true,
    })
  })

  it('en un formato de imagen exporta el PNG; en Carta o A4, la página que se ve', () => {
    expect(de(lineas(), 'exportar-png')).toMatchObject({ etiqueta: 'Exportar PNG' })
    expect(de(lineas({ ...propia, formato: 'carta' }), 'exportar-png')).toMatchObject({
      etiqueta: 'Exportar esta página en PNG',
    })
  })

  it('la de otra persona: vaciar, reemplazar y eliminar apagadas con su motivo; nueva plantilla no', () => {
    const l = lineas({ ...propia, autorId: 'otra' })
    for (const clave of ['vaciar', 'reemplazar', 'eliminar']) {
      expect(de(l, clave)).toMatchObject({ deshabilitada: true })
    }
    expect(de(l, 'nueva-plantilla')).toMatchObject({ deshabilitada: false })
    expect(de(l, 'otro-formato')).toMatchObject({ deshabilitada: false })
    expect(l.filter((x) => x.tipo === 'nota')).toEqual([
      expect.objectContaining({ texto: MOTIVO_DE_OTRA_PERSONA }),
    ])
  })

  it('la de la empresa sin gestionar dice por qué; con gestionar, todo a la mano', () => {
    const empresa = { ...propia, autorId: 'otra', visibilidad: 'empresa' } as const
    const sin = lineas(empresa)
    expect(de(sin, 'eliminar')).toMatchObject({ deshabilitada: true })
    expect(sin.filter((x) => x.tipo === 'nota')).toEqual([
      expect.objectContaining({ texto: MOTIVO_SIN_GESTIONAR }),
    ])
    const con = lineas(empresa, { quien: { yo: YO, gestiona: true } })
    expect(con.every((l) => l.tipo !== 'accion' || !l.deshabilitada)).toBe(true)
  })

  it('sin conexión apaga eliminar y reemplazar, no vaciar', () => {
    const l = lineas(propia, { enLinea: false })
    expect(de(l, 'eliminar')).toMatchObject({ deshabilitada: true })
    expect(de(l, 'reemplazar')).toMatchObject({ deshabilitada: true })
    expect(de(l, 'vaciar')).toMatchObject({ deshabilitada: false })
    expect(l.filter((x) => x.tipo === 'nota')).toEqual([
      expect.objectContaining({ texto: MOTIVO_SIN_CONEXION_PARA_ELIMINAR }),
    ])
  })
})
