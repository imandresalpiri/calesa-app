import { describe, expect, it } from 'vitest'
import {
  clavesEliminadas,
  esClaseConBorradoOculto,
  esDatoDeAgenda,
  etiquetaDeAgenda,
  filasDeAgenda,
  nombreAccesibleDeAgenda,
  pedidoDeEliminadas,
} from './referencias-de-agenda'

const A = 'AAAAAAAA-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
const a = A.toLowerCase()

describe('filasDeAgenda', () => {
  it('un recordatorio dice si está completado', () => {
    expect(
      filasDeAgenda('recordatorio', [
        { id: A, titulo: 'Llamar', recordar_en: '2026-12-01T10:00:00Z', completado_en: null },
      ]),
    ).toEqual([
      {
        id: a,
        datos: {
          clase: 'recordatorio',
          titulo: 'Llamar',
          recordarEn: '2026-12-01T10:00:00Z',
          completado: false,
        },
      },
    ])
  })

  it('un evento y una tarea traen título, fecha y estado', () => {
    expect(
      filasDeAgenda('evento', [
        { id: A, titulo: 'Visita', inicia_en: '2026-12-01T10:00:00Z', estado: 'pendiente' },
      ])?.[0]?.datos,
    ).toEqual({
      clase: 'evento',
      titulo: 'Visita',
      iniciaEn: '2026-12-01T10:00:00Z',
      estado: 'pendiente',
    })
    expect(
      filasDeAgenda('tarea', [
        { id: A, titulo: 'Revisar', vence_en: null, estado: 'completado' },
      ])?.[0]?.datos,
    ).toEqual({ clase: 'tarea', titulo: 'Revisar', venceEn: null, estado: 'completado' })
  })

  it('un proyecto usa el título del vehículo si se ve y si no la etiqueta; nunca el teléfono', () => {
    const [conVehiculo] =
      filasDeAgenda('proyecto_repuestos', [
        {
          id: A,
          numero: 12,
          vehiculo_etiqueta: null,
          cliente_nombre: 'Teodora',
          vehiculo: { titulo: 'Toyota Hilux' },
          cliente_telefono: '+591 70000000',
        },
      ]) ?? []
    expect(conVehiculo?.datos).toEqual({
      clase: 'proyecto_repuestos',
      numero: 12,
      vehiculo: 'Toyota Hilux',
      cliente: 'Teodora',
    })
    expect(JSON.stringify(conVehiculo)).not.toContain('591')
    const [sinVehiculo] =
      filasDeAgenda('proyecto_repuestos', [
        {
          id: A,
          numero: 13,
          vehiculo_etiqueta: 'Hilux gris',
          cliente_nombre: null,
          vehiculo: null,
        },
      ]) ?? []
    expect(sinVehiculo?.datos).toMatchObject({ vehiculo: 'Hilux gris', cliente: null })
  })

  it('una fila que no cumple el esquema da nulo', () => {
    expect(filasDeAgenda('evento', [{ id: A, titulo: 'Sin fecha' }])).toBeNull()
  })
})

describe('esClaseConBorradoOculto', () => {
  it('sólo las cuatro clases nuevas', () => {
    expect(
      ['recordatorio', 'evento', 'tarea', 'proyecto_repuestos'].every(esClaseConBorradoOculto),
    ).toBe(true)
    expect(['lead', 'vehiculo', 'cotizacion', 'usuario'].some(esClaseConBorradoOculto)).toBe(false)
  })
})

describe('chat_menciones_eliminadas', () => {
  it('el pedido lleva tipo e id', () => {
    expect(pedidoDeEliminadas([{ clase: 'tarea', id: a }])).toEqual([{ tipo: 'tarea', id: a }])
  })

  it('la respuesta pasa a claves en minúscula', () => {
    expect(clavesEliminadas([{ tipo: 'evento', referencia_id: A }])).toEqual(
      new Set([`evento:${a}`]),
    )
    expect(clavesEliminadas([])).toEqual(new Set())
  })

  it('una clase de las de siempre o una fila mal formada da nulo', () => {
    expect(clavesEliminadas([{ tipo: 'lead', referencia_id: A }])).toBeNull()
    expect(clavesEliminadas([{ tipo: 'evento' }])).toBeNull()
    expect(clavesEliminadas(null)).toBeNull()
  })
})

describe('el chip de la agenda y de repuestos', () => {
  const recordatorio = {
    clase: 'recordatorio' as const,
    titulo: 'Llamar',
    recordarEn: '2026-12-01T10:00:00Z',
    completado: false,
  }
  const proyecto = {
    clase: 'proyecto_repuestos' as const,
    numero: 12,
    vehiculo: 'Toyota Hilux',
    cliente: 'Teodora',
  }

  it('la etiqueta es el título, y el número con el vehículo o el cliente', () => {
    expect(etiquetaDeAgenda(recordatorio)).toBe('#Llamar')
    expect(etiquetaDeAgenda(proyecto)).toBe('#12 Toyota Hilux')
    expect(etiquetaDeAgenda({ ...proyecto, vehiculo: null })).toBe('#12 Teodora')
    expect(etiquetaDeAgenda({ ...proyecto, vehiculo: null, cliente: null })).toBe('#12')
  })

  it('el nombre accesible dice qué abre', () => {
    expect(nombreAccesibleDeAgenda(recordatorio)).toBe('Abrir recordatorio Llamar')
    expect(
      nombreAccesibleDeAgenda({ clase: 'tarea', titulo: 'Revisar', venceEn: null, estado: 'x' }),
    ).toBe('Abrir tarea Revisar')
    expect(nombreAccesibleDeAgenda(proyecto)).toBe('Abrir proyecto de repuestos 12')
  })

  it('esDatoDeAgenda separa las clases nuevas', () => {
    expect(esDatoDeAgenda(proyecto)).toBe(true)
    expect(esDatoDeAgenda({ clase: 'lead' })).toBe(false)
  })
})
