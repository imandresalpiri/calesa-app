import { describe, expect, it } from 'vitest'
import {
  diasHasta,
  LLEGADA_SIN_FECHA,
  SIN_VENCIMIENTO_AP,
  textoDeLaLlegada,
  vencimientoApDicho,
} from './fechas-de-la-cabecera'

describe('textoDeLaLlegada', () => {
  it('lo que llegó dice «Llegó el»; lo estimado, «Llega ~»; sin fecha, lo dice', () => {
    expect(textoDeLaLlegada({ fecha: '2026-04-08', estimada: false }).texto).toBe(
      'Llegó el 8 abr 2026',
    )
    expect(textoDeLaLlegada({ fecha: '2026-06-10', estimada: true }).texto).toBe(
      'Llega ~10 jun 2026',
    )
    expect(textoDeLaLlegada(null)).toEqual({ texto: LLEGADA_SIN_FECHA, completo: null })
  })

  it('la fecha entera va aparte, para el `title`', () => {
    expect(textoDeLaLlegada({ fecha: '2026-06-10', estimada: true }).completo).toBe(
      'Llegada estimada: miércoles 10 de junio de 2026',
    )
  })
})

describe('diasHasta', () => {
  it('cuenta días de calendario, sin depender de la zona ni del horario de verano', () => {
    expect(diasHasta('2026-12-31', '2026-12-11')).toBe(20)
    expect(diasHasta('2026-12-10', '2026-12-11')).toBe(-1)
    expect(diasHasta('2027-03-30', '2027-03-20')).toBe(10)
  })
})

describe('vencimientoApDicho', () => {
  const hoy = '2026-12-11'

  it('sin fecha: «Sin vencimiento AP»', () => {
    expect(vencimientoApDicho(null, hoy)).toEqual({
      tono: 'sin_fecha',
      texto: SIN_VENCIMIENTO_AP,
      completo: null,
    })
  })

  it('a más de 30 días, vigente y sin aviso', () => {
    expect(vencimientoApDicho('2026-12-16', '2026-10-01')).toMatchObject({
      tono: 'vigente',
      texto: 'AP vence el 16 dic 2026',
      completo: 'miércoles 16 de diciembre de 2026',
    })
    expect(vencimientoApDicho('2027-01-11', hoy).tono).toBe('vigente')
  })

  it('a 30 días o menos, ámbar y con los días escritos', () => {
    expect(vencimientoApDicho('2027-01-10', hoy)).toMatchObject({
      tono: 'por_vencer',
      texto: 'AP vence en 30 días',
    })
    expect(vencimientoApDicho('2026-12-31', hoy).texto).toBe('AP vence en 20 días')
  })

  it('hoy y mañana se dicen con su palabra', () => {
    expect(vencimientoApDicho(hoy, hoy)).toMatchObject({
      tono: 'por_vencer',
      texto: 'AP vence hoy',
    })
    expect(vencimientoApDicho('2026-12-12', hoy).texto).toBe('AP vence mañana')
  })

  it('pasado, rojo y «vencido»', () => {
    expect(vencimientoApDicho('2026-12-10', hoy)).toMatchObject({
      tono: 'vencido',
      texto: 'AP vencido · 10 dic 2026',
    })
  })
})
