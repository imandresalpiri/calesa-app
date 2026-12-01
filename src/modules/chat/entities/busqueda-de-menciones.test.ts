import { describe, expect, it } from 'vitest'
import {
  esquemaDeMencionesDeAgenda,
  gruposDeAgenda,
  POR_CLASE_DE_MENCION,
  type FilaDeMencionDeAgenda,
} from './busqueda-de-menciones'

function uuid(n: number): string {
  return `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
}

const fecha = (iso: string) => `[${iso.slice(0, 10)}]`

function fila(n: number, parcial: Partial<FilaDeMencionDeAgenda>): FilaDeMencionDeAgenda {
  return {
    clase: 'evento',
    id: uuid(n),
    titulo: null,
    fecha: null,
    estado: null,
    numero: null,
    detalle: null,
    ...parcial,
  }
}

describe('gruposDeAgenda', () => {
  it('agrupa en el orden fijo, con etiqueta y detalle por clase', () => {
    const grupos = gruposDeAgenda(
      [
        fila(1, { clase: 'proyecto_repuestos', numero: 7, titulo: 'Hilux', detalle: 'Teodora' }),
        fila(2, { clase: 'tarea', titulo: 'Revisar papeles' }),
        fila(3, { clase: 'evento', titulo: 'Visita', fecha: '2026-12-01T10:00:00Z' }),
        fila(4, {
          clase: 'recordatorio',
          titulo: 'Llamar',
          fecha: '2026-12-02T10:00:00Z',
          detalle: 'Zoila',
        }),
      ],
      fecha,
    )
    expect(grupos.map((g) => g.titulo)).toEqual([
      'Recordatorios',
      'Eventos',
      'Tareas',
      'Proyectos de repuestos',
    ])
    expect(grupos.map((g) => g.opciones[0])).toEqual([
      { clase: 'recordatorio', id: uuid(4), etiqueta: '#Llamar', detalle: 'Zoila · [2026-12-02]' },
      { clase: 'evento', id: uuid(3), etiqueta: '#Visita', detalle: '[2026-12-01]' },
      { clase: 'tarea', id: uuid(2), etiqueta: '#Revisar papeles', detalle: 'Sin fecha' },
      { clase: 'proyecto_repuestos', id: uuid(1), etiqueta: '#7 Hilux', detalle: 'Teodora' },
    ])
  })

  it('sin título usa el nombre de la clase y un recordatorio sin lead dice sólo la fecha', () => {
    const [recordatorio, proyecto] = gruposDeAgenda(
      [
        fila(1, { clase: 'recordatorio', fecha: '2026-12-02T10:00:00Z' }),
        fila(2, { clase: 'proyecto_repuestos', numero: 9 }),
      ],
      fecha,
    )
    expect(recordatorio?.opciones[0]).toMatchObject({
      etiqueta: '#Recordatorio',
      detalle: '[2026-12-02]',
    })
    expect(proyecto?.opciones[0]).toMatchObject({ etiqueta: '#9' })
  })

  it('un grupo vacío no sale y cada uno tiene a lo sumo 5', () => {
    const grupos = gruposDeAgenda(
      Array.from({ length: 8 }, (_, i) => fila(i, { clase: 'tarea', titulo: `T${String(i)}` })),
      fecha,
    )
    expect(grupos).toHaveLength(1)
    expect(grupos[0]?.opciones).toHaveLength(POR_CLASE_DE_MENCION)
    expect(gruposDeAgenda([], fecha)).toEqual([])
  })
})

describe('esquemaDeMencionesDeAgenda', () => {
  it('acepta nulos donde la base puede darlos y rechaza una clase de hoy', () => {
    expect(esquemaDeMencionesDeAgenda.safeParse([fila(1, {})]).success).toBe(true)
    expect(esquemaDeMencionesDeAgenda.safeParse([{ ...fila(1, {}), clase: 'lead' }]).success).toBe(
      false,
    )
  })
})
