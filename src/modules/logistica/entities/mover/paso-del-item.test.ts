import { describe, expect, it } from 'vitest'
import {
  botonDelPaso,
  destinoQueSigue,
  pasoSinAcciones,
  textoDeLoQueSigue,
  PASO_CON_PROYECTO_CERRADO,
  ULTIMO_PASO,
} from './paso-del-item'
import { renglonDeDestino } from './renglon-de-destino'

const destinos = [
  { orden: 10, nombre: 'Por cotizar' },
  { orden: 40, nombre: 'Recibido' },
  { orden: 50, nombre: 'Perdido' },
]

const renglon = (faltan: number, puedeMover = true, impedido = false) => {
  const nombres = Array.from({ length: faltan }, (_, i) => `Dato ${String(i + 1)}`)
  return renglonDeDestino({ vista: { faltan: nombres, impedido }, puedeMover })
}

describe('destinoQueSigue', () => {
  it('es la salida hacia adelante más cercana, aunque otra vaya hacia atrás y esté primero', () => {
    expect(destinoQueSigue(destinos, 30)?.nombre).toBe('Recibido')
  })

  it('sin ninguna hacia adelante, o sin fase, es la primera; sin destinos, nada', () => {
    expect(destinoQueSigue(destinos, 60)?.nombre).toBe('Por cotizar')
    expect(destinoQueSigue(destinos, null)?.nombre).toBe('Por cotizar')
    expect(destinoQueSigue([], 30)).toBeNull()
  })
})

describe('pasoSinAcciones', () => {
  it('el proyecto cerrado manda sobre la fase final', () => {
    expect(pasoSinAcciones({ cerrado: true, esFinal: true })).toBe(PASO_CON_PROYECTO_CERRADO)
    expect(pasoSinAcciones({ cerrado: false, esFinal: true })).toBe(ULTIMO_PASO)
    expect(pasoSinAcciones({ cerrado: false, esFinal: false })).toBeNull()
  })
})

describe('el renglón del paso', () => {
  it('listo: «Listo:» con «Pasar a …»', () => {
    expect(textoDeLoQueSigue('En tránsito', renglon(0))).toBe('Listo:')
    expect(botonDelPaso(renglon(0))).toBe('pasar')
  })

  it('con algo que falta nombra el destino y cuánto, y deja verlo (también sin permiso)', () => {
    expect(textoDeLoQueSigue('En tránsito', renglon(1))).toBe('Sigue: En tránsito · falta 1')
    expect(textoDeLoQueSigue('En tránsito', renglon(2))).toBe('Sigue: En tránsito · faltan 2')
    expect(botonDelPaso(renglon(1))).toBe('ver')
    expect(botonDelPaso(renglon(1, false))).toBe('ver')
  })

  it('sin permiso y sin nada que falte, ningún botón', () => {
    expect(textoDeLoQueSigue('Recibido', renglon(0, false))).toBe('Sigue: Recibido · no falta nada')
    expect(botonDelPaso(renglon(0, false))).toBeNull()
  })

  it('impedido o sin leer', () => {
    expect(botonDelPaso(renglon(0, true, true))).toBe('ver')
    const sinVista = renglonDeDestino({ vista: null, puedeMover: true })
    expect(botonDelPaso(sinVista)).toBe('reintentar')
    expect(textoDeLoQueSigue('Recibido', sinVista)).toBe('Sigue: Recibido · no se pudo revisar')
  })
})
