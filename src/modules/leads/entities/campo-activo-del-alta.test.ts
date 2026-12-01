import { describe, expect, it } from 'vitest'
import type { CampoDeLead } from './campo'
import {
  campoActivoDelPerfil,
  campoQueAbreActivo,
  estaEnElAlta,
  etiquetaDelCampoActivo,
  idDelControl,
  opcionesDelCampoActivo,
} from './campo-activo-del-alta'

function campo(cambios: Partial<CampoDeLead> & Pick<CampoDeLead, 'clave'>): CampoDeLead {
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

const LAYOUT: CampoDeLead[] = [
  campo({
    clave: 'edad',
    etiqueta: 'Edad',
    grupo: 'Datos personales',
    grupoId: 'g1',
    ordenDelGrupo: 1,
  }),
  campo({
    clave: 'ciudad',
    etiqueta: 'Ciudad',
    grupo: 'Ubicación',
    grupoId: 'g2',
    ordenDelGrupo: 2,
  }),
  campo({
    clave: 'notas',
    etiqueta: 'Notas',
    tipo: 'texto_largo',
    grupo: 'Notas',
    grupoId: 'g3',
    ordenDelGrupo: 3,
  }),
  campo({ clave: 'rubro', etiqueta: 'Rubro', activo: false }),
]

describe('campoQueAbreActivo', () => {
  it('lo de la persona gana a lo de la empresa', () => {
    expect(campoQueAbreActivo({ propio: 'notas', deLaEmpresa: 'nombre', layout: LAYOUT })).toBe(
      'notas',
    )
  })

  it('sin elección de la persona, lo de la empresa', () => {
    expect(campoQueAbreActivo({ propio: null, deLaEmpresa: 'edad', layout: LAYOUT })).toBe('edad')
  })

  it('lo de la persona apagado o borrado cae a lo de la empresa', () => {
    expect(campoQueAbreActivo({ propio: 'rubro', deLaEmpresa: 'nombre', layout: LAYOUT })).toBe(
      'nombre',
    )
    expect(campoQueAbreActivo({ propio: 'ya_no', deLaEmpresa: 'nombre', layout: LAYOUT })).toBe(
      'nombre',
    )
  })

  it('si tampoco está lo de la empresa, o no hay nada, el teléfono principal', () => {
    expect(campoQueAbreActivo({ propio: 'rubro', deLaEmpresa: 'ya_no', layout: LAYOUT })).toBe(
      'telefono_principal',
    )
    expect(campoQueAbreActivo({ propio: null, deLaEmpresa: null, layout: [] })).toBe(
      'telefono_principal',
    )
  })

  it('tipo y origen no son un campo que abre activo', () => {
    expect(estaEnElAlta('origen_lead_id', LAYOUT)).toBe(false)
    expect(estaEnElAlta('tipo_lead_id', LAYOUT)).toBe(false)
  })
})

describe('opcionesDelCampoActivo', () => {
  it('los fijos y los activos en el orden de lectura del acomodo de fábrica: el primer grupo, las notas y el resto', () => {
    expect(opcionesDelCampoActivo(LAYOUT)).toEqual([
      { valor: 'telefono_principal', etiqueta: 'Teléfono principal' },
      { valor: 'nombre', etiqueta: 'Nombre' },
      { valor: 'edad', etiqueta: 'Edad' },
      { valor: 'notas', etiqueta: 'Notas' },
      { valor: 'ciudad', etiqueta: 'Ciudad' },
    ])
  })

  it('la etiqueta de una clave, o nula si ya no está en el alta', () => {
    expect(etiquetaDelCampoActivo('telefono_principal', LAYOUT)).toBe('Teléfono principal')
    expect(etiquetaDelCampoActivo('edad', LAYOUT)).toBe('Edad')
    expect(etiquetaDelCampoActivo('rubro', LAYOUT)).toBeNull()
  })
})

describe('idDelControl', () => {
  it('el id que pone el formulario: lead-<clave> para los fijos, atributos.<clave> para el layout', () => {
    expect(idDelControl('telefono_principal')).toBe('lead-telefono_principal')
    expect(idDelControl('nombre')).toBe('lead-nombre')
    expect(idDelControl('notas')).toBe('atributos.notas')
  })
})

describe('campoActivoDelPerfil', () => {
  it('lo propio y lo de la empresa, con sus etiquetas', () => {
    expect(campoActivoDelPerfil({ propio: 'notas', deLaEmpresa: 'edad', layout: LAYOUT })).toEqual({
      elegido: { valor: 'notas', etiqueta: 'Notas' },
      deLaEmpresa: { valor: 'edad', etiqueta: 'Edad' },
    })
  })

  it('sin elección propia, o con una que ya no está, manda lo de la empresa', () => {
    expect(
      campoActivoDelPerfil({ propio: null, deLaEmpresa: 'nombre', layout: LAYOUT }).elegido,
    ).toBeNull()
    expect(
      campoActivoDelPerfil({ propio: 'rubro', deLaEmpresa: 'nombre', layout: LAYOUT }).elegido,
    ).toBeNull()
  })

  it('lo de la empresa que ya no está se dice como abre: en el teléfono principal', () => {
    expect(
      campoActivoDelPerfil({ propio: null, deLaEmpresa: 'rubro', layout: LAYOUT }).deLaEmpresa,
    ).toEqual({
      valor: 'telefono_principal',
      etiqueta: 'Teléfono principal',
    })
  })
})
