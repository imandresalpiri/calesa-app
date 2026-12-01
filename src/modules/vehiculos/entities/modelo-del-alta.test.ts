import { describe, expect, it } from 'vitest'
import { validarElAcomodo } from '@/shared/lib/acomodo/validar'
import { aplicarElAcomodo, nombreDelControl } from '@/shared/lib/acomodo/modelo'
import { OBLIGATORIOS_DEL_ALTA_DE_VEHICULO } from './alta-por-origen'
import {
  NOTA_DE_SUBASTA,
  columnaDeComun,
  controlesFijos,
  modeloDelAlta,
  type CampoDelAlta,
} from './modelo-del-alta'

const campo = (
  clave: string,
  grupo: { id: string; nombre: string; orden: number } | null,
  activo = true,
): CampoDelAlta => ({
  clave,
  etiqueta: clave.toUpperCase(),
  tipo: 'texto',
  opciones: [],
  requerido: false,
  grupo: grupo?.nombre ?? null,
  grupoId: grupo?.id ?? null,
  ordenDelGrupo: grupo?.orden ?? null,
  enTarjeta: false,
  filtrable: false,
  activo,
  valorDefecto: null,
})

const MOTOR = { id: 'b6f5d1c2-0000-4000-8000-000000000001', nombre: 'Motor', orden: 2 }
const ESTADO = { id: 'b6f5d1c2-0000-4000-8000-000000000002', nombre: 'Estado', orden: 1 }
const CAMPOS = [
  campo('cilindrada', MOTOR),
  campo('danio', ESTADO),
  campo('color', null),
  campo('viejo', null, false),
]

const lugares = (tipo: 'manual' | 'subasta') =>
  modeloDelAlta({ tipo, apibara: true, campos: CAMPOS }).fabrica.tarjetas.map((t) => [
    t.id,
    t.columna,
    t.fila,
    t.ancho,
    t.alto,
    t.campos.map((c) => c.clave),
  ])

describe('columnaDeComun', () => {
  it('es la columna de la base', () => {
    expect(columnaDeComun('categoriaId')).toBe('categoria_id')
    expect(columnaDeComun('urlOrigen')).toBe('url_origen')
    expect(columnaDeComun('precioNegociable')).toBe('precio_negociable')
    expect(columnaDeComun('titulo')).toBe('titulo')
  })
})

describe('el acomodo de fábrica', () => {
  it('manual: los principales a la izquierda; el precio, cada grupo en su orden y «Otros datos» a la derecha', () => {
    expect(lugares('manual')).toEqual([
      [
        'principales',
        1,
        1,
        6,
        4,
        ['titulo', 'marca', 'modelo', 'anio', 'vin', 'categoria_id', 'kilometraje', 'placado'],
      ],
      ['precio', 7, 1, 6, 1, ['precio', 'precio_negociable', 'acepta_permuta']],
      [`grupo-${ESTADO.id}`, 7, 2, 6, 1, ['danio']],
      [`grupo-${MOTOR.id}`, 7, 3, 6, 1, ['cilindrada']],
      ['otros', 7, 4, 6, 1, ['color']],
    ])
  })

  it('subasta: «Traer de la subasta» arriba a lo ancho y los datos de la subasta entre los principales', () => {
    const [subasta, principales] = lugares('subasta')
    expect(subasta).toEqual(['subasta', 1, 1, 12, 1, ['traer_de_la_subasta']])
    expect(principales?.slice(0, 5)).toEqual(['principales', 1, 2, 6, 4])
    expect(principales?.[5]).toEqual([
      'titulo',
      'marca',
      'modelo',
      'anio',
      'vin',
      'categoria_id',
      'kilometraje',
      'placado',
      'lote',
      'plataforma',
      'url_origen',
    ])
  })

  it('pasa la validación de la base, con el título adentro', () => {
    for (const tipo of ['manual', 'subasta'] as const) {
      const { fabrica } = modeloDelAlta({ tipo, apibara: false, campos: CAMPOS })
      expect(validarElAcomodo(fabrica, OBLIGATORIOS_DEL_ALTA_DE_VEHICULO)).toEqual({ ok: true })
    }
  })
})

describe('modeloDelAlta', () => {
  it('los fijos son los comunes del tipo y, en subasta, el bloque de la subasta', () => {
    expect(controlesFijos('manual')).not.toContain('traer_de_la_subasta')
    expect(controlesFijos('manual')).not.toContain('lote')
    expect(controlesFijos('subasta').slice(0, 2)).toEqual(['traer_de_la_subasta', 'titulo'])
  })

  it('títulos, nombres y la nota del bloque de la subasta (sólo con la consulta encendida)', () => {
    const encendida = modeloDelAlta({ tipo: 'subasta', apibara: true, campos: CAMPOS })
    const tarjetas = aplicarElAcomodo({ estado: 'fabrica' }, encendida)
    expect(tarjetas.map((t) => t.titulo)).toEqual([
      'Traer de la subasta',
      'Datos principales',
      'Precio',
      'Estado',
      'Motor',
      'Otros datos',
    ])
    expect(tarjetas[0]?.nota).toBe(NOTA_DE_SUBASTA)
    expect(tarjetas[1]?.nota).toBeNull()
    const apagada = modeloDelAlta({ tipo: 'subasta', apibara: false, campos: CAMPOS })
    expect(aplicarElAcomodo({ estado: 'fabrica' }, apagada)[0]?.nota).toBeNull()
    expect(nombreDelControl('categoria_id', encendida)).toBe('Categoría')
    expect(nombreDelControl('traer_de_la_subasta', encendida)).toBe('Traer de la subasta')
    expect(nombreDelControl('color', encendida)).toBe('COLOR')
  })

  it('un campo apagado no se dibuja; uno nuevo cae en la tarjeta de su grupo', () => {
    const modelo = modeloDelAlta({
      tipo: 'manual',
      apibara: false,
      campos: [...CAMPOS, campo('turbo', MOTOR)],
    })
    const propio = {
      version: 1 as const,
      tarjetas: [
        {
          id: 'principales',
          titulo: null,
          nota: null,
          columna: 1,
          fila: 1,
          ancho: 6,
          alto: 1,
          campos: [
            { clave: 'titulo', ancho: 'entera' as const },
            { clave: 'viejo', ancho: 'entera' as const },
          ],
        },
        {
          id: `grupo-${MOTOR.id}`,
          titulo: 'Mecánica',
          nota: null,
          columna: 7,
          fila: 1,
          ancho: 6,
          alto: 1,
          campos: [{ clave: 'cilindrada', ancho: 'mitad' as const }],
        },
      ],
    }
    const tarjetas = aplicarElAcomodo({ estado: 'propio', acomodo: propio }, modelo)
    expect(tarjetas.find((t) => t.titulo === 'Mecánica')?.controles.map((c) => c.clave)).toEqual([
      'cilindrada',
      'turbo',
    ])
    expect(tarjetas.flatMap((t) => t.controles.map((c) => c.clave))).not.toContain('viejo')
  })
})
