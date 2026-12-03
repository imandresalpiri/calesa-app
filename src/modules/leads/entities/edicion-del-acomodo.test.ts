import { describe, expect, it } from 'vitest'
import { acomodoDeFabrica } from './acomodo-de-fabrica'
import type { AcomodoDelAlta } from './acomodo-del-alta'
import { DE_FABRICA } from './acomodo.soporte'
import {
  cambiarAnchoDeCampo,
  cambiarAnchoDeCampoUnPaso,
  moverCampo,
  moverCampoConTeclas,
} from '@/shared/lib/acomodo/edicion-de-los-campos'
import {
  HASTA_20_TARJETAS,
  MUEVE_SUS_CAMPOS,
  agregarTarjeta,
  cambiarTamanoDeTarjeta,
  cambiarTexto,
  devolverTarjeta,
  moverTarjetaA,
  moverTarjetaConTeclas,
  ocupantesDelAcomodo,
  quitarTarjeta,
  tamanoQueEntraLaTarjeta,
} from '@/shared/lib/acomodo/edicion'
import { nombresDelAcomodo } from './nombres-del-acomodo'

// De fábrica: Contacto (1,1,6×1), Notas (1,2,6×2); a la derecha «Datos personales» (7,1), «Ubicación» (7,2) y Clasificación (7,3).
const FABRICA = acomodoDeFabrica(DE_FABRICA)
const NOMBRES = nombresDelAcomodo(FABRICA, DE_FABRICA)
const DATOS = 'grupo-g-datos-personales'
const UBICACION = 'grupo-g-ubicacion'

const lugarDe = (a: AcomodoDelAlta | null, id: string) => {
  const t = a?.tarjetas.find((x) => x.id === id)
  return t === undefined ? null : [t.columna, t.fila, t.ancho, t.alto]
}
const clavesDe = (a: AcomodoDelAlta | null, id: string) =>
  a?.tarjetas.find((x) => x.id === id)?.campos.map((c) => c.clave) ?? null

describe('mover una tarjeta', () => {
  it('a un lugar libre: se mueve sola y lo anuncia', () => {
    const r = moverTarjetaA(FABRICA, 'notas', { columna: 1, fila: 5 }, NOMBRES)
    expect(lugarDe(r.acomodo, 'notas')).toEqual([1, 5, 6, 2])
    expect(lugarDe(r.acomodo, 'contacto')).toEqual([1, 1, 6, 1])
    expect(r.anuncio).toBe('Moviste «Notas» a la columna 1, fila 5.')
  })

  it('sobre otra no empuja: no se mueve y dice quién está', () => {
    const r = moverTarjetaA(FABRICA, 'notas', { columna: 7, fila: 1 }, NOMBRES)
    expect(r.acomodo).toBeNull()
    expect(r.anuncio).toBe('No se movió: ahí está «Datos personales».')
  })

  it('lo que se sale de las 12 columnas no entra', () => {
    const r = moverTarjetaA(FABRICA, 'notas', { columna: 9, fila: 6 }, NOMBRES)
    expect(r.acomodo).toBeNull()
    expect(r.anuncio).toBe('No entra: «Notas» mide 6 columnas y desde la 9 quedan 4.')
  })

  it('a su mismo lugar no cambia nada ni anuncia', () => {
    expect(moverTarjetaA(FABRICA, 'notas', { columna: 1, fila: 2 }, NOMBRES)).toEqual({
      acomodo: null,
      anuncio: null,
    })
  })

  it('con Alt+flechas un paso; contra la primera columna lo dice', () => {
    expect(moverTarjetaConTeclas(FABRICA, 'contacto', 'izquierda', NOMBRES).anuncio).toBe(
      'Ya está en la primera columna.',
    )
    const abajo = moverTarjetaConTeclas(FABRICA, 'clasificacion', 'abajo', NOMBRES)
    expect(lugarDe(abajo.acomodo, 'clasificacion')).toEqual([7, 4, 6, 1])
  })
})

describe('el tamaño de una tarjeta', () => {
  it('crece hasta donde entra sin achicar a la vecina', () => {
    const r = cambiarTamanoDeTarjeta(FABRICA, 'contacto', { ancho: 12 }, NOMBRES)
    expect(r.acomodo).toBeNull()
    expect(r.anuncio).toBe('No crece: «Datos personales» está al lado.')
  })

  it('con lugar, crece y dice lo que mide', () => {
    const libre = moverTarjetaA(FABRICA, DATOS, { columna: 7, fila: 8 }, NOMBRES).acomodo
    expect(libre).not.toBeNull()
    const r = cambiarTamanoDeTarjeta(libre as AcomodoDelAlta, 'contacto', { ancho: 12 }, NOMBRES)
    expect(lugarDe(r.acomodo, 'contacto')).toEqual([1, 1, 12, 1])
    expect(r.anuncio).toBe('«Contacto» mide 12 columnas y 1 fila.')
  })

  it('lo que mostraría el borde: lo que entra de lo pedido', () => {
    expect(tamanoQueEntraLaTarjeta(FABRICA, 'contacto', { ancho: 12 })).toEqual({
      ancho: 6,
      alto: 1,
    })
    expect(tamanoQueEntraLaTarjeta(FABRICA, 'notas', { alto: 9 })).toEqual({ ancho: 6, alto: 6 })
    expect(tamanoQueEntraLaTarjeta(FABRICA, 'no-esta', { alto: 2 })).toBeNull()
    expect(ocupantesDelAcomodo(FABRICA).map((o) => o.id)).toEqual(FABRICA.tarjetas.map((t) => t.id))
  })

  it('el alto, hasta 6 filas', () => {
    const r = cambiarTamanoDeTarjeta(FABRICA, 'notas', { alto: 9 }, NOMBRES)
    expect(lugarDe(r.acomodo, 'notas')).toEqual([1, 2, 6, 6])
    expect(
      cambiarTamanoDeTarjeta(r.acomodo as AcomodoDelAlta, 'notas', { alto: 7 }, NOMBRES).anuncio,
    ).toBe('Ya mide 6 filas.')
  })
})

describe('agregar y quitar tarjetas', () => {
  it('la nueva va al primer lugar libre, vacía, con su título', () => {
    const r = agregarTarjeta(FABRICA)
    expect(r.id).toBe('t-1')
    // La primera fila libre de media rejilla: la 4 a la izquierda (Notas ocupa la 2 y la 3).
    expect(lugarDe(r.acomodo, 't-1')).toEqual([1, 4, 6, 1])
    expect(r.acomodo?.tarjetas.at(-1)).toMatchObject({ titulo: 'Tarjeta nueva', campos: [] })
  })

  it('hasta 20', () => {
    let a: AcomodoDelAlta = FABRICA
    while (a.tarjetas.length < 20) a = agregarTarjeta(a).acomodo ?? a
    expect(agregarTarjeta(a)).toEqual({ acomodo: null, anuncio: HASTA_20_TARJETAS, id: null })
  })

  it('sólo se quita una vacía', () => {
    expect(quitarTarjeta(FABRICA, 'notas', NOMBRES)).toEqual({
      acomodo: null,
      anuncio: MUEVE_SUS_CAMPOS,
    })
    const conNueva = agregarTarjeta(FABRICA).acomodo as AcomodoDelAlta
    const r = quitarTarjeta(conNueva, 't-1', nombresDelAcomodo(conNueva, DE_FABRICA))
    expect(r.acomodo?.tarjetas.map((t) => t.id)).toEqual(FABRICA.tarjetas.map((t) => t.id))
    expect(r.anuncio).toBe('Quitaste «Tarjeta nueva».')
  })

  it('«Deshacer» la devuelve a su lugar o, si lo ocuparon, al primer lugar libre', () => {
    const conNueva = agregarTarjeta(FABRICA).acomodo as AcomodoDelAlta
    const nueva = conNueva.tarjetas.at(-1)
    if (nueva === undefined) throw new Error('falta la nueva')
    const sin = quitarTarjeta(conNueva, 't-1', nombresDelAcomodo(conNueva, DE_FABRICA))
      .acomodo as AcomodoDelAlta
    expect(lugarDe(devolverTarjeta(sin, nueva), 't-1')).toEqual([1, 4, 6, 1])
    const ocupado = moverTarjetaA(sin, 'clasificacion', { columna: 1, fila: 4 }, NOMBRES)
      .acomodo as AcomodoDelAlta
    expect(lugarDe(devolverTarjeta(ocupado, nueva), 't-1')).toEqual([7, 3, 6, 1])
    expect(devolverTarjeta(conNueva, nueva)).toBeNull()
  })

  it('un título vacío vuelve al automático; la descripción vacía es «sin descripción»', () => {
    const a = cambiarTexto(FABRICA, 'notas', { titulo: '  ', nota: '' })
    expect(a.tarjetas.find((t) => t.id === 'notas')).toMatchObject({ titulo: null, nota: '' })
    expect(cambiarTexto(a, 'notas', { titulo: 'Comentarios' }).tarjetas[1]?.titulo).toBe(
      'Comentarios',
    )
  })
})

describe('los controles de una tarjeta', () => {
  it('se mueven dentro de su tarjeta sin perder a nadie', () => {
    const r = moverCampoConTeclas(FABRICA, 'nombre', 'arriba', NOMBRES)
    expect(clavesDe(r.acomodo, 'contacto')).toEqual([
      'nombre',
      'telefono_principal',
      'telefonos_extra',
    ])
    expect(r.anuncio).toBe('Moviste «Nombre» a «Contacto», en el lugar 1 de 3.')
    expect(moverCampoConTeclas(FABRICA, 'telefono_principal', 'izquierda', NOMBRES).anuncio).toBe(
      '«Teléfono principal» ya es el primero de «Contacto».',
    )
  })

  it('a otra tarjeta, en el lugar pedido (de más: al final)', () => {
    const r = moverCampo(FABRICA, 'ciudad', { tarjeta: DATOS, indice: 0 }, NOMBRES)
    expect(clavesDe(r.acomodo, DATOS)).toEqual(['ciudad', 'edad', 'genero'])
    expect(clavesDe(r.acomodo, UBICACION)).toEqual(['pais', 'direccion'])
    const alFinal = moverCampo(FABRICA, 'tipo', { tarjeta: 'contacto', indice: 99 }, NOMBRES)
    expect(clavesDe(alFinal.acomodo, 'contacto')).toEqual([
      'telefono_principal',
      'nombre',
      'telefonos_extra',
      'tipo',
    ])
  })
})

describe('los controles de una tarjeta con campos arriba y abajo', () => {
  it('se mueven entre los de su lado, y el borde lo dice', () => {
    // Teléfono y nombre arriba, los números extra abajo: entre los dos de arriba está el de abajo.
    const lados: AcomodoDelAlta = {
      version: 1,
      tarjetas: FABRICA.tarjetas.map((t) =>
        t.id === 'contacto'
          ? {
              ...t,
              campos: [
                { clave: 'telefono_principal', ancho: 'entera' },
                { clave: 'telefonos_extra', ancho: 'entera', alineacion: 'abajo' },
                { clave: 'nombre', ancho: 'entera' },
              ],
            }
          : t,
      ),
    }
    const r = moverCampoConTeclas(lados, 'telefono_principal', 'abajo', NOMBRES)
    expect(clavesDe(r.acomodo, 'contacto')).toEqual([
      'telefonos_extra',
      'nombre',
      'telefono_principal',
    ])
    expect(r.anuncio).toBe('Moviste «Teléfono principal» a «Contacto», en el lugar 2 de 3.')
    const deVuelta = moverCampoConTeclas(
      r.acomodo ?? lados,
      'telefono_principal',
      'arriba',
      NOMBRES,
    )
    expect(deVuelta.anuncio).toBe('Moviste «Teléfono principal» a «Contacto», en el lugar 1 de 3.')
    expect(moverCampoConTeclas(lados, 'nombre', 'abajo', NOMBRES)).toEqual({
      acomodo: null,
      anuncio: '«Nombre» ya es el último de los que van arriba en «Contacto».',
    })
    expect(moverCampoConTeclas(lados, 'telefonos_extra', 'arriba', NOMBRES).anuncio).toBe(
      '«Teléfonos extra» ya es el primero de los que van abajo en «Contacto».',
    )
    // Pasar sobre los del otro lado no cambia lo que se lee: no es un cambio.
    expect(moverCampo(lados, 'nombre', { tarjeta: 'contacto', indice: 1 }, NOMBRES)).toEqual({
      acomodo: null,
      anuncio: null,
    })
  })
})

describe('el ancho de un control', () => {
  it('1/3, 1/2 o entera, y el paso de Alt+Shift+flechas', () => {
    const r = cambiarAnchoDeCampo(FABRICA, 'edad', 'mitad', NOMBRES)
    expect(r.acomodo?.tarjetas.find((t) => t.id === DATOS)?.campos[0]).toEqual({
      clave: 'edad',
      ancho: 'mitad',
    })
    expect(r.anuncio).toBe('«Edad» ocupa 1/2 de «Datos personales».')
    const tope = cambiarAnchoDeCampoUnPaso(FABRICA, 'edad', 1, NOMBRES)
    expect(tope).toEqual({
      acomodo: null,
      anuncio: '«Edad» ocupa todo el ancho de «Datos personales».',
    })
  })
})
