import { describe, expect, it } from 'vitest'
import {
  etiquetaDeLaEleccion,
  imagenAlAbrir,
  imagenALaVista,
  opcionesDeImagen,
  opcionesDePdf,
  pdfAlAbrir,
  pdfALaVista,
  plantillaElegida,
  plantillasDelSelector,
  type PlantillasOfrecidas,
} from './lo-que-se-muestra'

const A = { id: 'a', nombre: 'Promo', ancho: 1080, alto: 1080 }
const B = { id: 'b', nombre: 'Historia', ancho: 1080, alto: 1920 }
const SIN: PlantillasOfrecidas = { filas: [], hayMas: false, porDefecto: null }

describe('al abrir', () => {
  it('abre con la por defecto del origen', () => {
    const plantillas = { filas: [A, B], hayMas: false, porDefecto: B }
    expect(imagenAlAbrir(plantillas)).toEqual({ tipo: 'plantilla', id: 'b' })
    expect(pdfAlAbrir(plantillas)).toEqual({ tipo: 'plantilla', id: 'b' })
  })

  it('sin por defecto (se borró o ya no se ve), la tarjeta o el PDF de la cotización', () => {
    expect(imagenAlAbrir({ ...SIN, filas: [A] })).toEqual({ tipo: 'tarjeta' })
    expect(pdfAlAbrir(SIN)).toEqual({ tipo: 'de_hoy' })
  })
})

describe('el selector', () => {
  it('suma la por defecto que no está en la página, primero', () => {
    expect(plantillasDelSelector({ filas: [A], hayMas: true, porDefecto: B })).toEqual([B, A])
    expect(plantillasDelSelector({ filas: [A, B], hayMas: false, porDefecto: B })).toEqual([A, B])
  })

  it('ofrece las fotos sólo con un vehículo con fotos', () => {
    const plantillas = { filas: [A], hayMas: false, porDefecto: null }
    expect(opcionesDeImagen({ plantillas, conFotos: false }).map((o) => o.etiqueta)).toEqual([
      'Promo',
      'Tarjeta de la cotización',
    ])
    expect(opcionesDeImagen({ plantillas, conFotos: true }).map((o) => o.clave)).toEqual([
      'plantilla:a',
      'tarjeta',
      'fotos',
    ])
  })

  it('el PDF termina con el de la cotización', () => {
    expect(opcionesDePdf(SIN).map((o) => o.etiqueta)).toEqual(['PDF de la cotización'])
  })

  it('una plantilla que ya no se ofrece no se elige', () => {
    const plantillas = { filas: [A], hayMas: false, porDefecto: null }
    expect(plantillaElegida({ tipo: 'plantilla', id: 'a' }, plantillas)).toEqual(A)
    expect(plantillaElegida({ tipo: 'plantilla', id: 'z' }, plantillas)).toBeNull()
    expect(plantillaElegida({ tipo: 'tarjeta' }, plantillas)).toBeNull()
    expect(etiquetaDeLaEleccion({ tipo: 'plantilla', id: 'a' }, plantillas)).toBe('Promo')
    expect(etiquetaDeLaEleccion({ tipo: 'de_hoy' }, plantillas)).toBe('PDF de la cotización')
  })
})

describe('lo que se ve', () => {
  const CON_A: PlantillasOfrecidas = { filas: [A, B], hayMas: false, porDefecto: A }

  it('sin elegir, lo del abrir; sin la lectura de artes, la tarjeta y el PDF de la cotización', () => {
    expect(imagenALaVista(null, { plantillas: CON_A, conFotos: false })).toEqual({
      tipo: 'plantilla',
      id: 'a',
    })
    expect(imagenALaVista(null, { plantillas: null, conFotos: false })).toEqual({ tipo: 'tarjeta' })
    expect(pdfALaVista(null, null)).toEqual({ tipo: 'de_hoy' })
    expect(pdfALaVista(null, CON_A)).toEqual({ tipo: 'plantilla', id: 'a' })
  })

  it('lo elegido que ya no se ofrece cae a la tarjeta o al PDF de la cotización', () => {
    const otra = { tipo: 'plantilla', id: 'z' } as const
    expect(imagenALaVista(otra, { plantillas: CON_A, conFotos: true })).toEqual({ tipo: 'tarjeta' })
    expect(pdfALaVista(otra, CON_A)).toEqual({ tipo: 'de_hoy' })
    expect(imagenALaVista({ tipo: 'fotos' }, { plantillas: CON_A, conFotos: false })).toEqual({
      tipo: 'tarjeta',
    })
    expect(imagenALaVista({ tipo: 'fotos' }, { plantillas: CON_A, conFotos: true })).toEqual({
      tipo: 'fotos',
    })
  })
})
