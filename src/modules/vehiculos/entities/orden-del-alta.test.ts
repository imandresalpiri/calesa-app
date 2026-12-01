import { describe, expect, it } from 'vitest'
import { modeloDelAlta, type CampoDelAlta } from './modelo-del-alta'
import { ordenDelAlta } from './orden-del-alta'

const campo = (clave: string, activo = true): CampoDelAlta => ({
  clave,
  etiqueta: clave,
  tipo: 'texto',
  opciones: [],
  requerido: false,
  grupo: null,
  grupoId: null,
  ordenDelGrupo: null,
  enTarjeta: false,
  filtrable: false,
  activo,
  valorDefecto: null,
})

describe('ordenDelAlta', () => {
  it('las tarjetas en el orden en que se leen, sin el bloque de la subasta', () => {
    const modelo = modeloDelAlta({ tipo: 'subasta', apibara: true, campos: [campo('color')] })
    const propio = {
      version: 1 as const,
      tarjetas: [
        {
          id: 'precio',
          titulo: null,
          nota: null,
          columna: 1,
          fila: 1,
          ancho: 6,
          alto: 1,
          campos: [{ clave: 'precio', ancho: 'entera' as const }],
        },
        {
          id: 'subasta',
          titulo: null,
          nota: null,
          columna: 7,
          fila: 1,
          ancho: 6,
          alto: 1,
          campos: [{ clave: 'traer_de_la_subasta', ancho: 'entera' as const }],
        },
        {
          id: 'principales',
          titulo: null,
          nota: null,
          columna: 1,
          fila: 2,
          ancho: 12,
          alto: 1,
          campos: [
            { clave: 'titulo', ancho: 'entera' as const },
            { clave: 'borrado', ancho: 'entera' as const },
          ],
        },
      ],
    }
    const tarjetas = ordenDelAlta({ estado: 'propio', acomodo: propio }, modelo)
    expect(tarjetas.map((t) => t.titulo)).toEqual(['Precio', 'Datos principales', 'Otros datos'])
    const claves = tarjetas.flatMap((t) => t.controles.map((c) => c.clave))
    expect(claves[0]).toBe('precio')
    expect(claves).not.toContain('traer_de_la_subasta')
    expect(claves).not.toContain('borrado')
    // Lo que el acomodo no tenía (un común, un campo nuevo) aparece igual.
    expect(claves).toContain('vin')
    expect(claves.at(-1)).toBe('color')
  })
})
