import { describe, expect, it } from 'vitest'
import { catalogoDe, datosReales } from './datos-de-prueba.soporte'
import { textoBaseInicial } from './texto-base-inicial'
import { montosDelEnvio, ocultarMontos, textoDelEnvio } from './texto-del-envio'
import { valoresDelArte } from './valores-del-arte'

const subasta = catalogoDe('subasta')
const manual = catalogoDe('manual')

const valores = (datos = datosReales(), catalogo = subasta) =>
  valoresDelArte(datos, { sinMoneda: false, catalogo })

describe('el texto del envío con el texto base del origen', () => {
  it('un origen de subasta: el lote, la subasta y la hora del patio, con la moneda', () => {
    const texto = textoDelEnvio(textoBaseInicial('subasta'), valores(), null, subasta)
    expect(texto).toContain('Nissan Frontier 2019')
    expect(texto).toContain('Lote: 5678')
    expect(texto).toMatch(/Subasta: .+\(hora de La Paz\)/)
    expect(texto).toMatch(/Hora del patio: .+\(hora del patio\)/)
    expect(texto).toContain('Total: USD 21.300,00')
    expect(texto).toContain('Asesor: Teo Vargas')
  })

  it('un origen manual: sin las líneas de subasta', () => {
    const texto = textoDelEnvio(
      textoBaseInicial('manual'),
      valores(datosReales(), manual),
      null,
      manual,
    )
    expect(texto).not.toMatch(/Lote|Subasta|Hora del patio/)
    expect(texto).toContain('Total: USD 21.300,00')
  })

  it('la línea con un dato vacío se quita y las líneas en blanco que ya estaban se quedan', () => {
    const datos = datosReales()
    const sinVin = datosReales({
      vehiculo: datos.vehiculo ? { ...datos.vehiculo, vin: null } : null,
    })
    const texto = textoDelEnvio(
      '{vehiculo}\nVIN: {vin}\n\nGracias, {asesor}',
      valores(sinVin),
      null,
      subasta,
    )
    expect(texto).toBe('Nissan Frontier 2019\n\nGracias, Teo Vargas')
  })

  it('sin vehículo ni cotización quedan sólo las líneas que se llenan', () => {
    const datos = datosReales({ vehiculo: null, cotizacion: null })
    const texto = textoDelEnvio(textoBaseInicial('subasta'), valores(datos), null, subasta)
    expect(texto).toBe('Asesor: Teo Vargas\nCargo: Asesor comercial\nWhatsApp: +591 71111111')
  })

  it('un vehículo sin cotización: queda lo del vehículo y se quitan las líneas del total', () => {
    const datos = datosReales({ cotizacion: null })
    const texto = textoDelEnvio(textoBaseInicial('subasta'), valores(datos), null, subasta)
    expect(texto).toContain('Nissan Frontier 2019')
    expect(texto).toContain('Lote: 5678')
    expect(texto).toContain('Asesor: Teo Vargas')
    expect(texto).not.toMatch(/total/i)
    expect(texto).not.toContain('USD')
  })

  it('con las cotizaciones hermanas, cada línea con {total} se repite por versión con su etiqueta', () => {
    const versiones = [
      { etiqueta: 'Opción A', total: { conMoneda: 'USD 10,00', sinMoneda: '10,00' } },
      { etiqueta: 'Opción B', total: { conMoneda: 'USD 12,00', sinMoneda: '12,00' } },
    ]
    const texto = textoDelEnvio('{vehiculo}\nTotal: {total}\nFin', valores(), versiones, subasta)
    expect(texto).toBe(
      'Nissan Frontier 2019\nOpción A: Total: USD 10,00\nOpción B: Total: USD 12,00\nFin',
    )
  })

  it('una versión sin total no deja su línea', () => {
    const versiones = [
      { etiqueta: 'Opción A', total: null },
      { etiqueta: 'Opción B', total: { conMoneda: 'USD 12,00', sinMoneda: '12,00' } },
    ]
    expect(textoDelEnvio('Total: {total}', valores(), versiones, subasta)).toBe(
      'Opción B: Total: USD 12,00',
    )
  })
})

describe('ocultar los montos con el Modo Live', () => {
  it('cambia cada monto con su moneda por el mismo sin ella, también los de las versiones', () => {
    const versiones = [{ etiqueta: 'A', total: { conMoneda: 'Bs 70,00', sinMoneda: '70,00' } }]
    const montos = montosDelEnvio(datosReales(), versiones)
    const texto = 'Total: USD 21.300,00\nFlete: USD 1.800,00\nA: Bs 70,00'
    expect(ocultarMontos(texto, montos)).toBe('Total: 21.300,00\nFlete: 1.800,00\nA: 70,00')
  })

  it('los más largos primero: uno no pisa una parte de otro', () => {
    const montos = [
      { conMoneda: 'USD 1', sinMoneda: '1' },
      { conMoneda: 'USD 1.500', sinMoneda: '1.500' },
    ]
    expect(ocultarMontos('USD 1.500 y USD 1', montos)).toBe('1.500 y 1')
  })

  it('la moneda pegada a una cifra escrita de otro modo también se oculta (lo que reescribe el asistente)', () => {
    const montos = [
      { conMoneda: 'USD 21.300,00', sinMoneda: '21.300,00' },
      { conMoneda: '1.800,00 Bs', sinMoneda: '1.800,00' },
    ]
    expect(ocultarMontos('Total USD 21,300 y flete 1800 Bs. Modelo USDM 2019.', montos)).toBe(
      'Total 21,300 y flete 1800. Modelo USDM 2019.',
    )
  })

  it('una moneda con caracteres de patrón se busca tal cual', () => {
    const montos = [{ conMoneda: 'US$ 5,00', sinMoneda: '5,00' }]
    expect(ocultarMontos('Son US$7 o US 7', montos)).toBe('Son 7 o US 7')
  })

  it('sin cotización no hay montos que ocultar', () => {
    expect(montosDelEnvio(datosReales({ cotizacion: null }))).toEqual([])
  })
})
