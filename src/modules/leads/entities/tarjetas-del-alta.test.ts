import { describe, expect, it } from 'vitest'
import type { CampoDeLead } from './campo'
import {
  NOTA_DE_CONTACTO,
  NOTA_DE_OPCIONALES,
  camposEnOrdenDeTarjetas,
  tarjetasDelAlta,
} from './tarjetas-del-alta'

function campoDePrueba(cambios: Partial<CampoDeLead> & Pick<CampoDeLead, 'clave'>): CampoDeLead {
  return {
    id: `id-${cambios.clave}`,
    etiqueta: cambios.clave,
    tipo: 'texto',
    opciones: [],
    requerido: false,
    valorDefecto: null,
    minimo: null,
    maximo: null,
    valorDefectoEmpresa: null,
    grupoId: null,
    grupo: null,
    ordenDelGrupo: null,
    orden: 0,
    enTabla: false,
    filtrable: false,
    soloCartera: false,
    privacidadPendiente: null,
    esSistema: false,
    activo: true,
    actualizadoEn: '2026-12-01T10:00:00Z',
    ...cambios,
  }
}

const enGrupo = (grupo: string, ordenDelGrupo: number) => ({
  grupo,
  grupoId: `g-${grupo}`,
  ordenDelGrupo,
})

// El de fábrica: «Datos personales» (edad, género), «Ubicación» (ciudad, país, dirección) y «Notas» (el campo de sistema).
const DE_FABRICA: CampoDeLead[] = [
  campoDePrueba({ clave: 'edad', etiqueta: 'Edad', ...enGrupo('Datos personales', 1) }),
  campoDePrueba({ clave: 'genero', etiqueta: 'Género', ...enGrupo('Datos personales', 1) }),
  campoDePrueba({ clave: 'ciudad', etiqueta: 'Ciudad', ...enGrupo('Ubicación', 2) }),
  campoDePrueba({ clave: 'pais', etiqueta: 'País', ...enGrupo('Ubicación', 2) }),
  campoDePrueba({ clave: 'direccion', etiqueta: 'Dirección', ...enGrupo('Ubicación', 2) }),
  campoDePrueba({
    clave: 'notas',
    etiqueta: 'Notas',
    tipo: 'texto_largo',
    esSistema: true,
    ...enGrupo('Notas', 3),
  }),
]

const resumen = (layout: CampoDeLead[]) =>
  tarjetasDelAlta(layout).map((t) => ({
    titulo: t.titulo,
    columna: t.columna,
    campos: t.campos.map((c) => c.clave),
  }))

describe('tarjetasDelAlta', () => {
  it('Contacto y Notas a la izquierda; cada grupo y Clasificación a la derecha, en el orden del catálogo', () => {
    expect(resumen(DE_FABRICA)).toEqual([
      { titulo: 'Contacto', columna: 'izquierda', campos: [] },
      { titulo: 'Notas', columna: 'izquierda', campos: ['notas'] },
      { titulo: 'Datos personales', columna: 'derecha', campos: ['edad', 'genero'] },
      { titulo: 'Ubicación', columna: 'derecha', campos: ['ciudad', 'pais', 'direccion'] },
      { titulo: 'Clasificación', columna: 'derecha', campos: [] },
    ])
  })

  it('las notas salen de su grupo: un grupo que sólo las tenía no sale', () => {
    expect(resumen(DE_FABRICA).filter((t) => t.titulo === 'Notas')).toHaveLength(1)
  })

  it('los campos sin grupo van en «Otros datos», después de los grupos', () => {
    const titulos = tarjetasDelAlta([...DE_FABRICA, campoDePrueba({ clave: 'rubro' })]).map(
      (t) => t.titulo,
    )
    expect(titulos.slice(-2)).toEqual(['Otros datos', 'Clasificación'])
  })

  it('un grupo sin campos activos no sale, y sin un campo de notas activo no hay tarjeta de notas', () => {
    const apagados = DE_FABRICA.map((c) =>
      c.grupo === 'Ubicación' || c.clave === 'notas' ? { ...c, activo: false } : c,
    )
    expect(resumen(apagados).map((t) => t.titulo)).toEqual([
      'Contacto',
      'Datos personales',
      'Clasificación',
    ])
  })

  it('un «Notas» de una línea no es la tarjeta de notas: queda en su grupo', () => {
    const deUnaLinea = DE_FABRICA.map((c) =>
      c.clave === 'notas' ? { ...c, tipo: 'texto' as const } : c,
    )
    expect(resumen(deUnaLinea).find((t) => t.titulo === 'Notas')).toMatchObject({
      columna: 'derecha',
      campos: ['notas'],
    })
  })

  it('la nota: obligatorios en Contacto, «Opcionales.» en una tarjeta sin requeridos y nada si tiene alguno', () => {
    const conRequerido = DE_FABRICA.map((c) => (c.clave === 'edad' ? { ...c, requerido: true } : c))
    const notas = Object.fromEntries(tarjetasDelAlta(conRequerido).map((t) => [t.titulo, t.nota]))
    expect(notas).toEqual({
      Contacto: NOTA_DE_CONTACTO,
      Notas: NOTA_DE_OPCIONALES,
      'Datos personales': null,
      Ubicación: NOTA_DE_OPCIONALES,
      Clasificación: null,
    })
  })

  it('sin campos, sólo Contacto y Clasificación; las claves no se repiten', () => {
    expect(resumen([]).map((t) => t.titulo)).toEqual(['Contacto', 'Clasificación'])
    const claves = tarjetasDelAlta(DE_FABRICA).map((t) => t.clave)
    expect(new Set(claves).size).toBe(claves.length)
  })
})

describe('camposEnOrdenDeTarjetas', () => {
  it('las notas primero, después cada grupo en su orden', () => {
    expect(camposEnOrdenDeTarjetas(DE_FABRICA).map((c) => c.clave)).toEqual([
      'notas',
      'edad',
      'genero',
      'ciudad',
      'pais',
      'direccion',
    ])
  })
})
