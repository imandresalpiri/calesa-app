import { describe, expect, it } from 'vitest'
import {
  MOSTRAR_DE_FABRICA,
  MOSTRAR_EN_EL_MENU,
  NOMBRE_DE_MOSTRAR,
  comoSeDibuja,
  esMostrarEnElMenu,
  inicialDelNombre,
} from './marca-del-menu'

describe('lo que se muestra en el menú lateral', () => {
  it('de fábrica, logo y nombre; cada uno con su nombre', () => {
    expect(MOSTRAR_DE_FABRICA).toBe('logo_y_nombre')
    expect(MOSTRAR_EN_EL_MENU.map((m) => NOMBRE_DE_MOSTRAR[m])).toEqual([
      'Logo y nombre',
      'Sólo el logo',
      'Sólo el nombre',
    ])
  })

  it('reconoce sólo los tres valores del check', () => {
    expect(esMostrarEnElMenu('solo_logo')).toBe(true)
    expect(esMostrarEnElMenu('solo_icono')).toBe(false)
    expect(esMostrarEnElMenu(null)).toBe(false)
  })
})

describe('inicialDelNombre', () => {
  it('el primer grafema en mayúscula, con su tilde o entero si es un emoji', () => {
    expect(inicialDelNombre('  mi importadora')).toBe('M')
    expect(inicialDelNombre('águila motors')).toBe('Á')
    expect(inicialDelNombre('ñandú')).toBe('Ñ')
    expect(inicialDelNombre('🚗 Autos')).toBe('🚗')
  })

  it('sin nombre, vacía', () => {
    expect(inicialDelNombre('   ')).toBe('')
  })
})

describe('comoSeDibuja', () => {
  it('logo y nombre: el archivo con el nombre; sin logo, el glifo', () => {
    expect(comoSeDibuja('logo_y_nombre', 'listo')).toEqual({
      logo: 'propio',
      nombre: 'visible',
      ancho: false,
    })
    expect(comoSeDibuja('logo_y_nombre', 'ninguno')).toEqual({
      logo: 'glifo',
      nombre: 'visible',
      ancho: false,
    })
  })

  it('sólo el logo: ancho y el nombre para el lector; sin ningún logo, como logo y nombre', () => {
    expect(comoSeDibuja('solo_logo', 'listo')).toEqual({
      logo: 'propio',
      nombre: 'lector',
      ancho: true,
    })
    expect(comoSeDibuja('solo_logo', 'ninguno')).toEqual(comoSeDibuja('logo_y_nombre', 'ninguno'))
  })

  it('sólo el nombre o un archivo que no cargó: el nombre, sin logo (plegado, la inicial)', () => {
    const soloElNombre = { logo: null, nombre: 'visible', ancho: false }
    expect(comoSeDibuja('solo_nombre', 'listo')).toEqual(soloElNombre)
    expect(comoSeDibuja('solo_nombre', 'ninguno')).toEqual(soloElNombre)
    expect(comoSeDibuja('solo_logo', 'caido')).toEqual(soloElNombre)
    expect(comoSeDibuja('logo_y_nombre', 'caido')).toEqual(soloElNombre)
  })
})
