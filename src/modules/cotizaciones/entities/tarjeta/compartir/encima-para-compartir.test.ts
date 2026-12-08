import { describe, expect, it } from 'vitest'
import { CON_CAMBIOS } from '../../resultado-de-encima'
import {
  conReintentar,
  encimaParaCompartir,
  esquemaDeLaEncima,
  estadoDelMas,
  MOTIVO_ENCIMA_OCULTA,
  MOTIVO_SIN_PERMISO_DE_ENCIMA,
  NOMBRE_DEL_MAS,
  textoDelMas,
  tituloDelMas,
  type EncimaParaCompartir,
} from './encima-para-compartir'
import { MOTIVO_SIN_RED } from './motivos-del-boton'

const ESTA = '00000000-0000-4000-8000-0000000000a1'
const HERMANA = '00000000-0000-4000-8000-0000000000a2'
const NUEVA = '00000000-0000-4000-8000-0000000000b1'
const PAR = {
  nodo: 'v',
  etiqueta: 'Variante',
  opciones: [
    { clave: 'a', etiqueta: 'A' },
    { clave: 'b', etiqueta: 'B' },
  ],
} as const

const hoja = (
  cadena: Partial<{
    encima: { id: string; numero: number; version: number } | { oculta: true } | null
    puedeCotizarEncima: boolean
    puedeCotizarEncimaEnPar: boolean
  }> = {},
  conHermana = false,
) => ({
  cotizacion: { id: ESTA },
  cadena: { encima: null, puedeCotizarEncima: true, ...cadena },
  ...(conHermana
    ? {
        hermana: { id: HERMANA, disponible: true as const, actualizadoEn: 'x', puedeGuardar: true },
        opcionDelPar: 'b',
        diseno: { par: PAR },
      }
    : { diseno: {} }),
})

describe('encimaParaCompartir (el «+» de «Compartir»)', () => {
  it('con una versión nueva visible la abre, aunque quien mira no pueda cotizar; oculta, lo dice', () => {
    const encima = { id: NUEVA, numero: 8, version: 2 }
    expect(encimaParaCompartir(hoja({ encima, puedeCotizarEncima: false }))).toEqual({
      tipo: 'abrir',
      id: NUEVA,
    })
    expect(encimaParaCompartir(hoja({ encima: { oculta: true } }))).toEqual({ tipo: 'oculta' })
  })

  it('sin una nueva: crear si la base dice que puede (sola o en par, del lado de ésta); si no, sin permiso', () => {
    expect(encimaParaCompartir(hoja())).toEqual({ tipo: 'crear', enPar: null })
    expect(encimaParaCompartir(hoja({ puedeCotizarEncimaEnPar: true }, true))).toEqual({
      tipo: 'crear',
      enPar: { anteriores: [HERMANA, ESTA], cual: 1 },
    })
    // Sin la publicada de hoy en par, ésta sola.
    expect(encimaParaCompartir(hoja({ puedeCotizarEncimaEnPar: false }, true))).toEqual({
      tipo: 'crear',
      enPar: null,
    })
    expect(encimaParaCompartir(hoja({ puedeCotizarEncima: false }))).toEqual({
      tipo: 'sin_permiso',
    })
  })

  it('el esquema acepta los cuatro y rechaza un id que no es guid o un lado que no es 0 ni 1', () => {
    for (const encima of [
      { tipo: 'crear', enPar: null },
      { tipo: 'crear', enPar: { anteriores: [ESTA, HERMANA], cual: 0 } },
      { tipo: 'abrir', id: NUEVA },
      { tipo: 'oculta' },
      { tipo: 'sin_permiso' },
    ]) {
      expect(esquemaDeLaEncima.safeParse(encima).success).toBe(true)
    }
    expect(esquemaDeLaEncima.safeParse({ tipo: 'abrir', id: 'x' }).success).toBe(false)
    expect(
      esquemaDeLaEncima.safeParse({
        tipo: 'crear',
        enPar: { anteriores: [ESTA, HERMANA], cual: 2 },
      }).success,
    ).toBe(false)
  })
})

describe('estadoDelMas', () => {
  const CREAR: EncimaParaCompartir = { tipo: 'crear', enPar: null }
  const base = { encima: CREAR, live: false, enLinea: true, hayCambios: false }

  it('no se dibuja con el Modo Live ni sin cotización (o sin los datos)', () => {
    expect(estadoDelMas({ ...base, live: true }).dibujar).toBe(false)
    expect(estadoDelMas({ ...base, encima: null }).dibujar).toBe(false)
    expect(estadoDelMas({ ...base, encima: undefined }).dibujar).toBe(false)
  })

  it('encendido sin motivo; apagado: la versión oculta y el permiso antes que la red y los cambios', () => {
    expect(estadoDelMas(base)).toEqual({ dibujar: true, motivo: null })
    const todo = { enLinea: false, hayCambios: true }
    expect(estadoDelMas({ ...base, ...todo, encima: { tipo: 'oculta' } }).motivo).toBe(
      MOTIVO_ENCIMA_OCULTA,
    )
    expect(estadoDelMas({ ...base, ...todo, encima: { tipo: 'sin_permiso' } }).motivo).toBe(
      MOTIVO_SIN_PERMISO_DE_ENCIMA,
    )
    expect(estadoDelMas({ ...base, ...todo }).motivo).toBe(MOTIVO_SIN_RED)
    expect(estadoDelMas({ ...base, hayCambios: true }).motivo).toBe(CON_CAMBIOS)
    // Los cambios sin guardar también esperan para abrir la que ya hay.
    expect(
      estadoDelMas({ ...base, hayCambios: true, encima: { tipo: 'abrir', id: NUEVA } }),
    ).toEqual({ dibujar: true, motivo: CON_CAMBIOS })
  })

  it('el título es el nombre y, apagado, el nombre con su motivo', () => {
    expect(tituloDelMas(null)).toBe(NOMBRE_DEL_MAS)
    expect(tituloDelMas(MOTIVO_SIN_RED)).toBe(
      'Crear nueva cotización encima de esta. No hay conexión.',
    )
  })
})

describe('textoDelMas y conReintentar', () => {
  it('la que ya no se ve o se fue a la papelera dice que no está disponible; lo demás, como el aviso de la versión', () => {
    expect(textoDelMas({ tipo: 'sin_acceso' })).toBe('Esta cotización ya no está disponible.')
    expect(textoDelMas({ tipo: 'ya_tiene', id: null })).toBe(MOTIVO_ENCIMA_OCULTA)
    expect(textoDelMas({ tipo: 'reintentar' })).toBe(
      'La fórmula cambió mientras cotizabas. Vuelve a intentar.',
    )
  })

  it('reintentar sólo lo que puede salir al volver a tocar', () => {
    expect(conReintentar({ tipo: 'reintentar' })).toBe(true)
    expect(conReintentar({ tipo: 'perdida' })).toBe(true)
    expect(conReintentar({ tipo: 'otro' })).toBe(true)
    for (const tipo of ['sin_formula', 'sin_total', 'recargar', 'sin_acceso'] as const) {
      expect(conReintentar({ tipo })).toBe(false)
    }
  })
})
