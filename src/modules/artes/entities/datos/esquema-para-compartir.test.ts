import { TAMANO_DE_VER_MAS } from '@/shared/lib/paginacion'
import { describe, expect, it } from 'vitest'
import { documentoVacio } from '../documento'
import { CAMPOS, datosReales } from './datos-de-prueba.soporte'
import {
  esquemaDelArteParaCompartir,
  plantillaParaCompartir,
  type ArteParaCompartir,
} from './esquema-para-compartir'

const PLANTILLA = '55555555-5555-4555-8555-555555555555'
const POST = {
  id: PLANTILLA,
  nombre: 'Post',
  formato: 'cuadrado',
  ancho: 1080,
  alto: 1080,
} as const

function arte(cambios: Partial<ArteParaCompartir> = {}): ArteParaCompartir {
  return {
    datos: { ...datosReales(), deEjemplo: false },
    origen: { tipo: 'subasta', campos: [...CAMPOS] },
    logos: [{ id: 'principal', nombre: 'Logo', ancho: 200, alto: 80 }],
    textoBase: '{vehiculo}\nTotal: {total}',
    plantillas: {
      imagen: {
        filas: [POST],
        hayMas: false,
        porDefecto: POST,
      },
      pdf: { filas: [], hayMas: false, porDefecto: null },
    },
    documentos: { [PLANTILLA]: documentoVacio() },
    ...cambios,
  }
}

describe('lo que lee «Compartir la cotización» de artes', () => {
  it('acepta los datos reales con sus plantillas y el documento de la por defecto', () => {
    expect(esquemaDelArteParaCompartir.safeParse(arte()).success).toBe(true)
  })

  it('no acepta datos de ejemplo: al compartir todo es real', () => {
    const conEjemplo = { ...arte(), datos: { ...datosReales(), deEjemplo: true } }
    expect(esquemaDelArteParaCompartir.safeParse(conEjemplo).success).toBe(false)
  })

  it('una página de plantillas tiene tope: más de `TAMANO_DE_VER_MAS` no pasa', () => {
    const fila = plantillaParaCompartir({
      id: PLANTILLA,
      nombre: 'Post',
      formato: 'cuadrado',
      ancho: 1080,
      alto: 1080,
    })
    const muchas = arte({
      plantillas: {
        imagen: {
          filas: Array.from({ length: TAMANO_DE_VER_MAS + 1 }, () => fila),
          hayMas: true,
          porDefecto: null,
        },
        pdf: { filas: [], hayMas: false, porDefecto: null },
      },
    })
    expect(esquemaDelArteParaCompartir.safeParse(muchas).success).toBe(false)
  })

  it('un documento por un id que no es un guid no pasa', () => {
    const malo = arte({ documentos: { 'de-hoy': documentoVacio() } })
    expect(esquemaDelArteParaCompartir.safeParse(malo).success).toBe(false)
  })

  it('la fila del selector lleva sólo lo que dibuja (sin miniatura ni autor)', () => {
    const fila = plantillaParaCompartir({
      id: PLANTILLA,
      nombre: 'Post',
      formato: 'vertical',
      ancho: 1080,
      alto: 1350,
      ...{ autorId: 'x' },
    } as Parameters<typeof plantillaParaCompartir>[0])
    expect(Object.keys(fila).sort()).toEqual(['alto', 'ancho', 'formato', 'id', 'nombre'])
  })
})
