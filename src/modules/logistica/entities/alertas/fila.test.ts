import { describe, expect, it } from 'vitest'
import { detalleDeLaFila } from './fila'
import type { FilaDeLaBandeja } from './grupo-leido'

const comun = {
  vehiculoId: 'v1',
  origenId: 'o1',
  titulo: 'Hilux',
  nombre: 'Hilux',
  portada: null,
}
const AHORA = new Date('2026-11-14T12:00:00Z')

const demorados: FilaDeLaBandeja = {
  ...comun,
  grupo: 'demorados',
  faseId: 'f1',
  fase: 'Tránsito',
  faseDesde: '2026-11-05T12:00:00Z',
  situacion: 'fase',
  dias: 5,
}
const trabados: FilaDeLaBandeja = {
  ...comun,
  grupo: 'trabados',
  fase: 'Tránsito',
  faseDesde: '2026-11-05T12:00:00Z',
  situacion: 'fase',
  faseSiguiente: 'Aduana',
  motivo: 'Documento: BL',
}
const porAprobar: FilaDeLaBandeja = {
  ...comun,
  grupo: 'por_aprobar',
  documentoId: 'd1',
  tipo: 'BL',
  creadoEn: '2026-11-10T12:00:00Z',
}
const porVencer: FilaDeLaBandeja = {
  ...comun,
  grupo: 'por_vencer',
  documentoId: 'd1',
  tipo: 'Seguro',
  venceEl: '2026-12-01',
  modo: 'renovar',
}
const llegadas: FilaDeLaBandeja = {
  ...comun,
  grupo: 'llegadas',
  fase: 'Tránsito',
  etaEl: '2026-11-10',
  contenedor: 'MSKU1',
}
const salidas: FilaDeLaBandeja = {
  ...comun,
  grupo: 'salidas',
  fase: null,
  zarpeEl: '2026-11-14',
  booking: 'BK1',
  contenedor: null,
}
const sinResolver: FilaDeLaBandeja = {
  ...comun,
  grupo: 'sin_resolver',
  creadoEn: '2026-11-10T12:00:00Z',
}

const texto = (fila: FilaDeLaBandeja) => detalleDeLaFila(fila, AHORA, 'UTC').texto
const completo = (fila: FilaDeLaBandeja) => detalleDeLaFila(fila, AHORA, 'UTC').completo

describe('detalleDeLaFila', () => {
  it('un demorado dice cuántos días lleva en su fase; un trabado, qué le falta', () => {
    expect(texto(demorados)).toBe('Demorado 9 días en Tránsito')
    expect(completo(demorados)).toMatch(/en «Tránsito» desde el .*2026/)
    expect(texto({ ...demorados, situacion: 'sin_resolver' })).toContain('Sin resolver')
    expect(texto({ ...demorados, faseDesde: '2026-11-13T12:00:00Z' })).toBe(
      'Demorado 1 día en Tránsito',
    )
    expect(texto({ ...demorados, faseDesde: null })).toBe('Demorado en Tránsito')
    expect(texto(trabados)).toBe('Falta para «Aduana»: Documento: BL')
  })

  it('un documento por aprobar dice hace cuánto se subió, con la fecha completa aparte', () => {
    const subido = (creadoEn: string) => texto({ ...porAprobar, creadoEn })
    expect(subido('2026-11-14T11:59:40Z')).toBe('BL · subido hace un momento')
    expect(subido('2026-11-14T11:40:00Z')).toBe('BL · subido hace 20 min')
    expect(subido('2026-11-14T10:00:00Z')).toBe('BL · subido hace 2 h')
    expect(subido('2026-11-13T09:00:00Z')).toBe('BL · subido ayer')
    expect(subido('2026-10-01T09:00:00Z')).toMatch(/^BL · subido el 1 /)
    expect(completo(porAprobar)).toMatch(/^BL · subido el 10 .*2026/)
  })

  it('un documento por vencer dice en cuántos días y cuál; qué hacer va en la frase completa', () => {
    const vence = (venceEl: string) => texto({ ...porVencer, venceEl })
    expect(vence('2026-11-14')).toBe('Vence hoy: Seguro')
    expect(vence('2026-11-15')).toBe('Vence mañana: Seguro')
    expect(vence('2026-11-17')).toBe('Vence en 3 días: Seguro')
    expect(vence('2026-11-13')).toBe('Venció: Seguro')
    expect(completo(porVencer)).toMatch(/^Seguro vence el .* · sube el nuevo para renovarlo$/)
    expect(completo({ ...porVencer, modo: 'solicitar' })).toContain('pide uno nuevo')
    expect(texto({ ...porVencer, modo: 'solicitar', venceEl: '2026-11-17' })).toBe(
      'Vence en 3 días: Seguro · pide uno nuevo',
    )
  })

  it('una llegada dice la ETA; una salida, que zarpa hoy; una subasta, desde cuándo', () => {
    expect(texto(llegadas)).toBe('ETA hace 4 días · en Tránsito · contenedor MSKU1')
    expect(completo(llegadas)).toMatch(/^ETA el 10 .*2026 · en Tránsito · contenedor MSKU1$/)
    expect(texto(salidas)).toBe('Zarpa hoy · sin fase · booking BK1')
    expect(completo(salidas)).toMatch(/^Zarpa el 14 .*2026 · sin fase · booking BK1$/)
    expect(texto(sinResolver)).toBe('Subasta sin resolver desde hace 4 días')
    expect(completo(sinResolver)).toMatch(/^Subasta sin resolver desde el 10 .*2026$/)
  })
})
