import { describe, expect, it } from 'vitest'
import { AJUSTES_POR_DEFECTO, ajustesDesde, registroDisponible } from './ajustes'

const fila = {
  nombre: 'Importadora Andina',
  logo_ruta: 'logo.png',
  logo_oscuro_ruta: null,
  color_acento: '#0b7285',
  iconos: null,
  locale: 'es-BO',
  zona_horaria: 'America/La_Paz',
  moneda_base: 'USD',
  registro_abierto: false,
  primer_registro: true,
  menu_logo_ruta: null,
  menu_mostrar: 'logo_y_nombre',
}

describe('ajustesDesde', () => {
  it('convierte la fila de la RPC', () => {
    expect(ajustesDesde(fila)).toEqual({
      nombre: 'Importadora Andina',
      logoRuta: 'logo.png',
      logoOscuroRuta: null,
      colorAcento: '#0b7285',
      iconos: null,
      locale: 'es-BO',
      zonaHoraria: 'America/La_Paz',
      monedaBase: 'USD',
      registroAbierto: false,
      primerRegistro: true,
      menuLogoRuta: null,
      menuMostrar: 'logo_y_nombre',
    })
  })

  it('trae el logo y lo que muestra el menú lateral', () => {
    const ajustes = ajustesDesde({
      ...fila,
      menu_logo_ruta: 'logos/m.png',
      menu_mostrar: 'solo_logo',
    })
    expect(ajustes?.menuLogoRuta).toBe('logos/m.png')
    expect(ajustes?.menuMostrar).toBe('solo_logo')
  })

  it('un menú lateral raro o ausente no tumba la identidad: vale lo de fábrica', () => {
    const sinMenu: Partial<typeof fila> = { ...fila }
    delete sinMenu.menu_logo_ruta
    delete sinMenu.menu_mostrar
    expect(ajustesDesde(sinMenu)).toMatchObject({
      nombre: 'Importadora Andina',
      menuLogoRuta: null,
      menuMostrar: 'logo_y_nombre',
    })
    expect(ajustesDesde({ ...fila, menu_logo_ruta: 7, menu_mostrar: 'solo_icono' })).toMatchObject({
      menuLogoRuta: null,
      menuMostrar: 'logo_y_nombre',
    })
  })

  it('acepta una empresa sin logo ni color', () => {
    const ajustes = ajustesDesde({ ...fila, logo_ruta: null, color_acento: null })
    expect(ajustes?.logoRuta).toBeNull()
    expect(ajustes?.colorAcento).toBeNull()
  })

  it('trae el logo para el tema oscuro', () => {
    expect(ajustesDesde({ ...fila, logo_oscuro_ruta: 'logos/o.png' })?.logoOscuroRuta).toBe(
      'logos/o.png',
    )
  })

  it('unos íconos con otra forma no tumban los ajustes: valen los neutros', () => {
    expect(ajustesDesde({ ...fila, iconos: { '192': 'cualquiera' } })?.iconos).toBeNull()
    const hash = 'b'.repeat(64)
    const iconos = Object.fromEntries(
      ['32', '180', '192', '512', '512m'].map((clave) => [clave, `iconos/${hash}.png`]),
    )
    expect(ajustesDesde({ ...fila, iconos })?.iconos).toEqual(iconos)
  })

  it('devuelve null si la respuesta no tiene la forma esperada', () => {
    expect(ajustesDesde(null)).toBeNull()
    expect(ajustesDesde({ ...fila, registro_abierto: 'si' })).toBeNull()
    expect(ajustesDesde({ ...fila, moneda_base: 'DOLAR' })).toBeNull()
  })
})

describe('registroDisponible', () => {
  it('con el registro abierto, sí', () => {
    expect(registroDisponible({ registroAbierto: true, primerRegistro: false })).toBe(true)
  })

  it('cerrado pero sin nadie en el equipo, sí: es la primera cuenta', () => {
    expect(registroDisponible({ registroAbierto: false, primerRegistro: true })).toBe(true)
  })

  it('cerrado y con equipo, no', () => {
    expect(registroDisponible({ registroAbierto: false, primerRegistro: false })).toBe(false)
  })

  it('los ajustes por defecto dejan el registro cerrado', () => {
    expect(registroDisponible(AJUSTES_POR_DEFECTO)).toBe(false)
  })
})
