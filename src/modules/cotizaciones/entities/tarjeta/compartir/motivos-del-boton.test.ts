import { describe, expect, it } from 'vitest'
import {
  MOTIVO_SIN_PORTAPAPELES,
  MOTIVO_SIN_PORTAPAPELES_DE_IMAGENES,
  type Capacidades,
} from '@/shared/lib/compartir'
import {
  MOTIVO_ASISTENTE_REDACTANDO,
  MOTIVO_COLLAGE_CORTO,
  MOTIVO_PDF_PREPARANDO,
  MOTIVO_PREPARANDO,
  MOTIVO_SIN_COTIZACION,
  motivosDelBoton,
  type EstadoDelBoton,
  MOTIVO_FOTOS_BAJANDO,
  MOTIVO_IMAGEN_FALLIDA,
  MOTIVO_SIN_FOTOS,
  MOTIVO_SIN_IMAGEN,
  MOTIVO_SIN_RED,
  MOTIVO_SIN_TEXTO,
  MOTIVO_UNA_SOLA_FOTO,
} from './motivos-del-boton'

const ESCRITORIO: Capacidades = {
  portapapeles: true,
  portapapelesDeImagenes: true,
  compartirDelSistema: false,
  compartirArchivos: false,
}
const CELULAR: Capacidades = { ...ESCRITORIO, compartirDelSistema: true, compartirArchivos: true }

const LISTO: EstadoDelBoton = {
  imagen: { de: 'arte', estado: 'listo', fotos: { marcadas: 0, listas: 0, collage: false } },
  texto: { vacio: false, redactando: false },
  pdf: { preparando: false },
  capacidades: ESCRITORIO,
  enLinea: true,
}

const fotos = (marcadas: number, listas: number, collage: boolean, e = LISTO): EstadoDelBoton => ({
  ...e,
  imagen: { ...e.imagen, de: 'fotos', fotos: { marcadas, listas, collage } },
})

describe('motivosDelBoton: imagen', () => {
  it('lista, se puede todo; «Compartir con…» sólo con el menú del sistema', () => {
    expect(motivosDelBoton('imagen', LISTO)).toEqual({
      boton: null,
      copiar: null,
      descargar: null,
      compartirCon: null,
      conCompartirCon: false,
    })
    expect(motivosDelBoton('imagen', { ...LISTO, capacidades: CELULAR }).conCompartirCon).toBe(true)
  })

  it('preparando o fallida apaga el botón', () => {
    const leyendo = { ...LISTO, imagen: { ...LISTO.imagen, estado: 'leyendo' as const } }
    expect(motivosDelBoton('imagen', leyendo).boton).toBe(MOTIVO_SIN_IMAGEN)
    expect(motivosDelBoton('imagen', { ...leyendo, enLinea: false }).boton).toBe(MOTIVO_SIN_RED)
    const fallida = { ...LISTO, imagen: { ...LISTO.imagen, estado: 'error' as const } }
    expect(motivosDelBoton('imagen', fallida).boton).toBe(MOTIVO_IMAGEN_FALLIDA)
  })

  it('sin portapapeles de imágenes apaga sólo «Copiar imagen»', () => {
    const m = motivosDelBoton('imagen', {
      ...LISTO,
      capacidades: { ...ESCRITORIO, portapapelesDeImagenes: false },
    })
    expect(m.boton).toBeNull()
    expect(m.copiar).toBe(MOTIVO_SIN_PORTAPAPELES_DE_IMAGENES)
    expect(m.descargar).toBeNull()
  })

  it('las fotos sueltas: ninguna, bajando y varias para copiar', () => {
    expect(motivosDelBoton('imagen', fotos(0, 0, false)).boton).toBe(MOTIVO_SIN_FOTOS)
    expect(motivosDelBoton('imagen', fotos(2, 1, false)).boton).toBe(MOTIVO_FOTOS_BAJANDO)
    expect(motivosDelBoton('imagen', fotos(2, 1, false, { ...LISTO, enLinea: false })).boton).toBe(
      MOTIVO_SIN_RED,
    )
    const varias = motivosDelBoton('imagen', fotos(2, 2, false))
    expect(varias.boton).toBeNull()
    expect(varias.copiar).toBe(MOTIVO_UNA_SOLA_FOTO)
  })

  it('el collage pide 2 fotos y espera a armarse', () => {
    expect(motivosDelBoton('imagen', fotos(1, 1, true)).boton).toBe(MOTIVO_COLLAGE_CORTO)
    const armando = fotos(3, 3, true, { ...LISTO, imagen: { ...LISTO.imagen, estado: 'leyendo' } })
    expect(motivosDelBoton('imagen', armando).boton).toBe(MOTIVO_SIN_IMAGEN)
    const listo = motivosDelBoton('imagen', fotos(3, 3, true))
    expect(listo.boton).toBeNull()
    expect(listo.copiar).toBeNull()
  })
})

describe('motivosDelBoton: texto y PDF', () => {
  it('el texto: vacío, redactando y sin portapapeles', () => {
    expect(motivosDelBoton('texto', LISTO).boton).toBeNull()
    expect(
      motivosDelBoton('texto', { ...LISTO, texto: { vacio: true, redactando: false } }).boton,
    ).toBe(MOTIVO_SIN_TEXTO)
    expect(
      motivosDelBoton('texto', { ...LISTO, texto: { vacio: false, redactando: true } }).boton,
    ).toBe(MOTIVO_ASISTENTE_REDACTANDO)
    expect(
      motivosDelBoton('texto', { ...LISTO, capacidades: { ...ESCRITORIO, portapapeles: false } })
        .boton,
    ).toBe(MOTIVO_SIN_PORTAPAPELES)
  })

  it('el texto en memoria se copia sin red', () => {
    expect(motivosDelBoton('texto', { ...LISTO, enLinea: false }).boton).toBeNull()
  })

  it('el PDF: sin red o preparando', () => {
    expect(motivosDelBoton('pdf', LISTO).boton).toBeNull()
    expect(motivosDelBoton('pdf', { ...LISTO, enLinea: false }).boton).toBe(MOTIVO_SIN_RED)
    expect(motivosDelBoton('pdf', { ...LISTO, pdf: { preparando: true } }).boton).toBe(
      MOTIVO_PDF_PREPARANDO,
    )
  })

  it('el PDF de un vehículo sin cotización está apagado, con o sin red', () => {
    expect(motivosDelBoton('pdf', { ...LISTO, sinCotizacion: true }).boton).toBe(
      MOTIVO_SIN_COTIZACION,
    )
    expect(motivosDelBoton('pdf', { ...LISTO, sinCotizacion: true, enLinea: false }).boton).toBe(
      MOTIVO_SIN_COTIZACION,
    )
  })
})

describe('motivosDelBoton: sin saber todavía en qué vista abre', () => {
  it('todo dice «Preparando…»', () => {
    expect(motivosDelBoton(null, { ...LISTO, capacidades: CELULAR })).toEqual({
      boton: MOTIVO_PREPARANDO,
      copiar: MOTIVO_PREPARANDO,
      descargar: MOTIVO_PREPARANDO,
      compartirCon: MOTIVO_PREPARANDO,
      conCompartirCon: false,
    })
  })
})
