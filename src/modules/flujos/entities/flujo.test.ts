import { describe, expect, it } from 'vitest'
import type { Permisos } from '@/shared/lib/permisos'
import {
  flujoParaConfigurarDesde,
  flujosDesde,
  flujosConfigurables,
  flujosVisibles,
  puedeConfigurarAlgunFlujo,
  type FilasDeFlujo,
  type FlujoConfigurable,
} from './flujo'

const guid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const ORIGEN_A = guid(901)
const ORIGEN_B = guid(902)

function faseFila(n: number, extra: Record<string, unknown> = {}) {
  return {
    id: guid(n),
    nombre: `Fase ${String(n)}`,
    descripcion: null,
    color: '#465fff',
    icono: null,
    orden: n * 10,
    activa: true,
    es_inicial: false,
    es_final: false,
    es_logistica: true,
    demora_dias: null,
    alerta_cada_horas: 12,
    nota_obligatoria: false,
    permite_contenedor: false,
    permite_aduana: false,
    cuenta_llegada_repuestos: false,
    publica_web: false,
    visible_portal: true,
    alias_portal: 'En camino',
    descripcion_portal: null,
    es_subasta: false,
    posicion_x: null,
    posicion_y: null,
    ...extra,
  }
}

function filas(extra: Partial<FilasDeFlujo> = {}): FilasDeFlujo {
  return {
    encabezado: {
      id: guid(1),
      ambito: 'vehiculos',
      origen_id: ORIGEN_A,
      origen_repuestos_id: null,
      nombre: 'Subasta USA',
      activo: true,
      actualizado_en: '2026-11-10T14:03:22.123456+00:00',
      origen: { tipo: 'subasta' },
    },
    reglas: [{ regla: 'logistica', activa: true }],
    fases: [faseFila(3), faseFila(1, { es_inicial: true }), faseFila(2)],
    transiciones: [
      {
        id: guid(51),
        de_fase_id: guid(1),
        a_fase_id: guid(2),
        accion: null,
        nota_obligatoria: true,
      },
    ],
    requisitos: [],
    rolesPorFase: [{ fase_id: guid(1), rol_id: guid(71) }],
    rolesPorTransicion: [{ transicion_id: guid(51), rol_id: guid(71) }],
    truncado: { fases: false, transiciones: false, requisitos: false, roles: false },
    ...extra,
  }
}

describe('flujoParaConfigurarDesde', () => {
  it('deja la versión como texto, las fases en orden y con todos sus atributos', () => {
    const flujo = flujoParaConfigurarDesde(filas())
    expect(flujo.version).toBe('2026-11-10T14:03:22.123456+00:00')
    expect(flujo.fases.map((f) => f.nombre)).toEqual(['Fase 1', 'Fase 2', 'Fase 3'])
    expect(flujo.fases[0]).toMatchObject({
      esInicial: true,
      esLogistica: true,
      alertaCadaHoras: 12,
      visiblePortal: true,
      aliasPortal: 'En camino',
      demoraDias: null,
    })
    expect(flujo.transiciones[0]).toEqual({
      id: guid(51),
      deFaseId: guid(1),
      aFaseId: guid(2),
      accion: null,
      notaObligatoria: true,
    })
    expect(flujo.rolesPorFase).toEqual([{ faseId: guid(1), rolId: guid(71) }])
  })

  it('lee la posición de la fase: las dos coordenadas o ninguna', () => {
    const flujo = flujoParaConfigurarDesde(
      filas({
        fases: [faseFila(1, { es_inicial: true, posicion_x: 12.5, posicion_y: -3 }), faseFila(2)],
      }),
    )
    expect(flujo.fases.map((f) => f.posicion)).toEqual([{ x: 12.5, y: -3 }, null])
  })

  it('dice si el flujo es el de un origen de subasta y lee es_subasta de cada fase', () => {
    const subasta = flujoParaConfigurarDesde(
      filas({ fases: [faseFila(1, { es_inicial: true, es_subasta: true })] }),
    )
    expect(subasta.origenEsSubasta).toBe(true)
    expect(subasta.fases[0]?.esSubasta).toBe(true)
    const manual = flujoParaConfigurarDesde(
      filas({ encabezado: { ...(filas().encabezado as object), origen: { tipo: 'manual' } } }),
    )
    expect(manual.origenEsSubasta).toBe(false)
    const repuestos = flujoParaConfigurarDesde(
      filas({
        encabezado: {
          ...(filas().encabezado as object),
          ambito: 'repuestos',
          origen_id: null,
          origen_repuestos_id: ORIGEN_A,
          origen: null,
        },
      }),
    )
    expect(repuestos.origenEsSubasta).toBe(false)
    expect([subasta.origenId, repuestos.origenId]).toEqual([ORIGEN_A, ORIGEN_A])
  })

  it('lleva la bandera de truncado tal como la leyó la consulta', () => {
    const truncado = { fases: true, transiciones: false, requisitos: false, roles: true }
    expect(flujoParaConfigurarDesde(filas({ truncado })).truncado).toEqual(truncado)
  })

  it('rechaza una fila con un id que no es guid o un ámbito desconocido', () => {
    expect(() =>
      flujoParaConfigurarDesde(filas({ fases: [faseFila(1, { id: 'no-es-guid' })] })),
    ).toThrow()
    expect(() =>
      flujoParaConfigurarDesde(
        filas({ encabezado: { ...(filas().encabezado as object), ambito: 'otro' } }),
      ),
    ).toThrow()
  })
})

describe('flujosDesde', () => {
  it('el origen es el de logística o el de repuestos; el de los proyectos sin vehículo no tiene', () => {
    const fila = { id: guid(1), nombre: 'X', activo: true }
    const leidos = flujosDesde([
      { ...fila, ambito: 'vehiculos', origen_id: ORIGEN_A, origen_repuestos_id: null },
      { ...fila, ambito: 'repuestos', origen_id: null, origen_repuestos_id: ORIGEN_A },
      { ...fila, ambito: 'repuestos', origen_id: null, origen_repuestos_id: null },
    ])
    expect(leidos.map((f) => [f.ambito, f.origenId])).toEqual([
      ['vehiculos', ORIGEN_A],
      ['repuestos', ORIGEN_A],
      ['repuestos', null],
    ])
  })
})

describe('puedeConfigurarAlgunFlujo', () => {
  const con = (clave: string, origenId: string | null): Permisos =>
    [{ clave, origenId, alcance: 'todos' }] as Permisos

  it('en repuestos vale cualquiera de las dos claves; en logística sólo flujos.configurar', () => {
    expect(puedeConfigurarAlgunFlujo(con('flujos.configurar', ORIGEN_A), 'repuestos')).toBe(true)
    expect(puedeConfigurarAlgunFlujo(con('repuestos.configurar', null), 'repuestos')).toBe(true)
    expect(puedeConfigurarAlgunFlujo(con('flujos.configurar', ORIGEN_A), 'vehiculos')).toBe(true)
    expect(puedeConfigurarAlgunFlujo(con('repuestos.configurar', null), 'vehiculos')).toBe(false)
    expect(puedeConfigurarAlgunFlujo([], 'repuestos')).toBe(false)
  })
})

describe('flujosConfigurables', () => {
  const de = (
    n: number,
    ambito: 'vehiculos' | 'repuestos',
    origenId: string | null,
    activo = true,
  ): FlujoConfigurable => ({
    id: guid(n),
    ambito,
    origenId,
    nombre: `Flujo ${String(n)}`,
    activo,
  })
  const flujos = [
    de(1, 'vehiculos', ORIGEN_A),
    de(2, 'vehiculos', ORIGEN_B, false),
    de(3, 'repuestos', null),
    de(4, 'repuestos', ORIGEN_A),
  ]
  const concesion = (
    clave: 'flujos.configurar' | 'repuestos.configurar',
    origenId: string | null,
  ) => ({ clave, origenId, alcance: 'todos' }) as const

  const ids = (permisos: Permisos) => flujosConfigurables(flujos, permisos).map((f) => f.id)

  it('un asesor sin permisos no ve ninguno', () => {
    expect(ids([])).toEqual([])
  })

  it('flujos.configurar en un origen muestra los dos suyos, nunca el de los proyectos sin vehículo', () => {
    expect(ids([concesion('flujos.configurar', ORIGEN_A)])).toEqual([guid(1), guid(4)])
  })

  it('flujos.configurar de otro origen no muestra los de éste', () => {
    expect(ids([concesion('flujos.configurar', ORIGEN_B)])).toEqual([guid(2)])
  })

  it('repuestos.configurar muestra sólo el de los proyectos sin vehículo', () => {
    expect(ids([concesion('repuestos.configurar', null)])).toEqual([guid(3)])
  })

  it('una concesión sin origen vale para todos los orígenes, también los inactivos', () => {
    expect(ids([concesion('flujos.configurar', null)])).toEqual([guid(1), guid(2), guid(4)])
  })

  it('con las dos claves ve todos', () => {
    expect(
      ids([concesion('flujos.configurar', null), concesion('repuestos.configurar', null)]),
    ).toEqual([guid(1), guid(2), guid(3), guid(4)])
  })
})

describe('flujosVisibles', () => {
  const de = (
    n: number,
    ambito: 'vehiculos' | 'repuestos',
    origenId: string | null,
  ): FlujoConfigurable => ({
    id: guid(n),
    ambito,
    origenId,
    nombre: `Flujo ${String(n)}`,
    activo: true,
  })
  const flujos = [
    de(1, 'vehiculos', ORIGEN_A),
    de(2, 'vehiculos', ORIGEN_B),
    de(3, 'repuestos', null),
    de(4, 'repuestos', ORIGEN_A),
  ]
  const con = (clave: string, origenId: string | null): Permisos =>
    [{ clave, origenId, alcance: 'todos' }] as Permisos
  const vistos = (permisos: Permisos) =>
    flujosVisibles(flujos, permisos).map((f) => [f.id, f.soloLectura])

  it('el que configura va editable', () => {
    expect(vistos(con('flujos.configurar', ORIGEN_A))).toEqual([
      [guid(1), false],
      [guid(4), false],
    ])
  })

  it('con sólo los catálogos de logística del origen, va en lectura; el de otro origen no', () => {
    expect(vistos(con('logistica.catalogos.gestionar', ORIGEN_A))).toEqual([
      [guid(1), true],
      [guid(4), true],
    ])
  })

  it('con las dos claves en el origen, editable', () => {
    expect(
      vistos([
        ...con('flujos.configurar', ORIGEN_A),
        ...con('logistica.catalogos.gestionar', ORIGEN_A),
      ]),
    ).toEqual([
      [guid(1), false],
      [guid(4), false],
    ])
  })

  it('el de los proyectos sin vehículo nunca va en lectura: sólo con repuestos.configurar', () => {
    expect(vistos(con('logistica.catalogos.gestionar', null))).toEqual([
      [guid(1), true],
      [guid(2), true],
      [guid(4), true],
    ])
    expect(vistos(con('repuestos.configurar', null))).toEqual([[guid(3), false]])
  })
})
