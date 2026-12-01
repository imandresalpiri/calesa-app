import { describe, expect, it } from 'vitest'
import casos from '../casos-de-diseno.json'
import {
  esquemaDiseno,
  MAXIMO_DE_FILAS_OCULTAS_EN_EL_LIVE,
  MAXIMO_DEL_TITULO_EN_EL_LIVE,
  type BloqueDeAyuda,
  type Diseno,
} from '../diseno'
import { esquemaDefinicion } from '../formula'
import { validarDiseno } from '../validar-diseno'
import {
  ponerColumnaEnElLive,
  ponerFilasEnElLive,
  ponerTituloEnElLive,
  ponerVisibleEnElLive,
  quitarFilasQueFaltan,
} from './edicion-de-la-ayuda-en-el-live'

const juego = casos as unknown as {
  contexto: { niveles: string[]; retirados: string[]; tonos: string[] }
  formulas: Record<string, { definicion: unknown }>
  casos: { nombre: string; diseno: unknown }[]
}
const definicion = esquemaDefinicion.parse(juego.formulas['capturas']?.definicion)
const capturas = esquemaDiseno.parse(
  juego.casos.find((c) => c.nombre.startsWith('capturas'))?.diseno,
)

function congelar<T>(valor: T): T {
  if (typeof valor === 'object' && valor !== null) {
    Object.values(valor).forEach(congelar)
    Object.freeze(valor)
  }
  return valor
}
const EN = { seccion: 'compra', nodo: 'remate' }
// El diseño de las capturas con esos bloques en la ayuda de `remate`.
const con = (bloques: BloqueDeAyuda[]): Diseno =>
  congelar({
    ...capturas,
    secciones: capturas.secciones.map((s) =>
      s.id !== EN.seccion
        ? s
        : {
            ...s,
            items: s.items.map((it) =>
              it.tipo === 'celda' && it.nodo === EN.nodo ? { ...it, ayuda: bloques } : it,
            ),
          },
    ),
  })
const bloques = (d: Diseno) => {
  const it = d.secciones
    .find((s) => s.id === EN.seccion)
    ?.items.find((i) => i.tipo === 'celda' && i.nodo === EN.nodo)
  return it?.tipo === 'celda' && Array.isArray(it.ayuda) ? it.ayuda : []
}
const valida = (d: Diseno) => validarDiseno(definicion, d, juego.contexto).ok
const TEXTO: BloqueDeAyuda = { tipo: 'texto', texto: 'Costo interno.' }
const TABLA: BloqueDeAyuda = { tipo: 'tabla', tabla: 'depreciacion' }
const en = (bloque: number) => ({ ...EN, bloque })

describe('ponerVisibleEnElLive', () => {
  it('esconder un texto pone la clave en true; volver a mostrarlo la quita; una tabla no se esconde entera', () => {
    const d = ponerVisibleEnElLive(con([TEXTO, TABLA]), en(0), false)
    expect(bloques(d)[0]).toEqual({ ...TEXTO, oculto_en_live: true })
    expect(valida(d)).toBe(true)
    expect(bloques(ponerVisibleEnElLive(d, en(0), true))[0]).toEqual(TEXTO)
    expect(bloques(ponerVisibleEnElLive(d, en(1), false))[1]).toEqual(TABLA)
  })
})

describe('ponerColumnaEnElLive', () => {
  it('esconde y vuelve a mostrar sin repetir; sin ninguna escondida la clave se va', () => {
    const d = ponerColumnaEnElLive(con([TABLA]), { ...en(0), columna: 'factor' }, false)
    const dos = ponerColumnaEnElLive(d, { ...en(0), columna: 'anio' }, false)
    expect(bloques(dos)[0]).toMatchObject({ columnas_ocultas_en_live: ['factor', 'anio'] })
    expect(ponerColumnaEnElLive(dos, { ...en(0), columna: 'anio' }, false)).toEqual(dos)
    expect(valida(dos)).toBe(true)
    const vuelta = ponerColumnaEnElLive(
      ponerColumnaEnElLive(dos, { ...en(0), columna: 'factor' }, true),
      { ...en(0), columna: 'anio' },
      true,
    )
    expect(bloques(vuelta)[0]).toEqual(TABLA)
  })
})

describe('ponerFilasEnElLive y quitarFilasQueFaltan', () => {
  const lpz = { destino: 'lpz', cliente: 110 }
  const scz = { cliente: 95, destino: 'scz' }

  it('esconde de a varias sin repetir (sin importar el orden de las claves); mostrarlas las saca; sin ninguna, la clave se va', () => {
    const d = ponerFilasEnElLive(con([TABLA]), en(0), [lpz, scz, lpz], false)
    expect(bloques(d)[0]).toMatchObject({ filas_ocultas_en_live: [lpz, scz] })
    const otraVez = ponerFilasEnElLive(d, en(0), [{ cliente: 110, destino: 'lpz' }], false)
    expect(bloques(otraVez)[0]).toMatchObject({ filas_ocultas_en_live: [lpz, scz] })
    expect(valida(d)).toBe(true)
    const sinLpz = ponerFilasEnElLive(d, en(0), [{ cliente: 110, destino: 'lpz' }], true)
    expect(bloques(sinLpz)[0]).toMatchObject({ filas_ocultas_en_live: [scz] })
    expect(bloques(ponerFilasEnElLive(sinLpz, en(0), [scz], true))[0]).toEqual(TABLA)
  })

  it('no pasa del tope: las que no entran siguen viéndose', () => {
    const muchas = Array.from({ length: MAXIMO_DE_FILAS_OCULTAS_EN_EL_LIVE + 3 }, (_, n) => ({ n }))
    const d = ponerFilasEnElLive(con([TABLA]), en(0), muchas, false)
    const b = bloques(d)[0]
    expect(b?.tipo === 'tabla' ? b.filas_ocultas_en_live?.length : null).toBe(
      MAXIMO_DE_FILAS_OCULTAS_EN_EL_LIVE,
    )
    expect(valida(d)).toBe(true)
  })

  it('«Quitarlas de la lista» deja sólo las que la tabla todavía tiene', () => {
    const d = ponerFilasEnElLive(con([TABLA]), en(0), [lpz, scz], false)
    const leidas = [
      { destino: 'scz', cliente: 95 },
      { destino: 'cbba', cliente: 80 },
    ]
    expect(bloques(quitarFilasQueFaltan(d, en(0), leidas))[0]).toMatchObject({
      filas_ocultas_en_live: [scz],
    })
    expect(bloques(quitarFilasQueFaltan(d, en(0), []))[0]).toEqual(TABLA)
  })
})

describe('ponerTituloEnElLive', () => {
  it('vacío o sólo espacios quita la clave; uno largo se corta al tope, en caracteres', () => {
    const d = ponerTituloEnElLive(con([TABLA]), en(0), 'Tarifas')
    expect(bloques(d)[0]).toEqual({ ...TABLA, titulo_en_live: 'Tarifas' })
    expect(valida(d)).toBe(true)
    expect(bloques(ponerTituloEnElLive(d, en(0), '   '))[0]).toEqual(TABLA)
    const largo = ponerTituloEnElLive(d, en(0), 'ñ'.repeat(MAXIMO_DEL_TITULO_EN_EL_LIVE + 5))
    expect(bloques(largo)[0]).toMatchObject({
      titulo_en_live: 'ñ'.repeat(MAXIMO_DEL_TITULO_EN_EL_LIVE),
    })
    expect(bloques(ponerTituloEnElLive(con([TEXTO]), en(0), 'x'))[0]).toEqual(TEXTO)
  })
})
