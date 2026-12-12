import { describe, expect, it } from 'vitest'
import { fallo, ok } from '@/shared/lib/errores'
import { armarPaginaDeProyectos, type FilaDeProyecto, type PedidoDelListado } from './listado'
import { escribirCursorOrdenado, leerCursorOrdenado, leerLaPagina } from './pagina-ordenada'

// Nueve proyectos, del 9 al 1; los impares están abiertos.
const ABIERTOS = [9, 7, 5, 3, 1]
const CERRADOS = [8, 6, 4, 2]

// Lee como `repuestos_proyectos_listar()`: por número descendente desde el cursor, con una de más.
function leer(pedido: PedidoDelListado) {
  const numeros = (
    pedido.estado === null
      ? [...ABIERTOS, ...CERRADOS].sort((a, b) => b - a)
      : pedido.estado === 'abiertos'
        ? ABIERTOS
        : CERRADOS
  )
    .filter((n) => pedido.cursor === null || n < pedido.cursor.numero)
    .slice(0, pedido.tamano + 1)
  return Promise.resolve(
    ok(
      armarPaginaDeProyectos(
        numeros.map((numero) => ({ numero }) as FilaDeProyecto),
        pedido.tamano,
      ),
    ),
  )
}

const pedir = async (
  cursor: string | null,
  tamano: number,
  estado: PedidoDelListado['estado'] = 'abiertos',
  ordena = true,
) => {
  const leida = await leerLaPagina(leer, {
    cursor,
    tamano,
    estado,
    q: null,
    flujo: null,
    orden: null,
    ordena,
  })
  if (!leida.ok) throw new Error('no se leyó')
  return { ...leida.data, filas: leida.data.filas.map((fila) => fila.numero) }
}

describe('el cursor de una lista que ordena', () => {
  it('dice el tramo y vuelve igual', () => {
    for (const cursor of [
      { cumple: true, cursor: { numero: 40, apVenceEl: null } },
      { cumple: false, cursor: { numero: 7, apVenceEl: null } },
    ]) {
      expect(leerCursorOrdenado(escribirCursorOrdenado(cursor))).toEqual(cursor)
    }
  })

  it('en «AP más próximo» lleva el día del vencimiento delante del número', () => {
    const cursor = { cumple: true, cursor: { numero: 40, apVenceEl: '2027-01-15' } }
    expect(escribirCursorOrdenado(cursor)).toBe('c2027-01-15.40')
    expect(leerCursorOrdenado('c2027-01-15.40', 'ap')).toEqual(cursor)
    expect(leerCursorOrdenado('c2027-01-15.40')).toBeNull()
  })

  it('el de una lista que filtra, o cualquier otra cosa, es la primera página', () => {
    for (const malo of [null, '', '40', 'c', 'c0', 'x40', 'c4o', 'cc4', `r${'1'.repeat(19)}`]) {
      expect(leerCursorOrdenado(malo)).toBeNull()
    }
  })
})

describe('leerLaPagina', () => {
  it('si filtra, es la de siempre; un cursor del otro modo es la primera', async () => {
    const primera = { filas: [9, 7], siguiente: '7', orden: null }
    expect(await pedir(null, 2, 'abiertos', false)).toEqual(primera)
    expect(await pedir('c5', 2, 'abiertos', false)).toEqual(primera)
    expect(await pedir('7', 2, 'abiertos', false)).toMatchObject({ filas: [5, 3] })
  })

  it('«Todos» no separa a nadie', async () => {
    expect(await pedir(null, 3, null)).toEqual({ filas: [9, 8, 7], siguiente: '7', orden: null })
  })

  it('primero los del estado y después los del otro', async () => {
    expect(await pedir(null, 50)).toEqual({
      filas: [...ABIERTOS, ...CERRADOS],
      siguiente: null,
      orden: { cumplen: 5 },
    })
    expect(await pedir(null, 50, 'cerrados')).toMatchObject({
      filas: [...CERRADOS, ...ABIERTOS],
      orden: { cumplen: 4 },
    })
    expect(await pedir('7', 50)).toMatchObject({ filas: [...ABIERTOS, ...CERRADOS] })
  })

  // Con 5 la página de los que cumplen sale justa; con 9, justa la del resto.
  it.each([1, 2, 3, 4, 5, 6, 8, 9])('de a %i camina las dos partes sin repetir', async (tamano) => {
    const vistas: number[] = []
    let cursor: string | null = null
    let paginas = 0
    do {
      const pagina = await pedir(cursor, tamano)
      expect(pagina.filas.length).toBeGreaterThan(0)
      expect(pagina.orden?.cumplen).toBe(
        pagina.filas.filter((numero) => ABIERTOS.includes(numero)).length,
      )
      vistas.push(...pagina.filas)
      cursor = pagina.siguiente
      paginas += 1
    } while (cursor !== null)
    expect(vistas).toEqual([...ABIERTOS, ...CERRADOS])
    expect(paginas).toBe(Math.ceil(9 / tamano))
  })

  it('si una de las dos lecturas falla, falla la página', async () => {
    const sinCerrados = (pedido: PedidoDelListado) =>
      pedido.estado === 'cerrados'
        ? Promise.resolve(fallo('inesperado', 'No se pudo.'))
        : leer(pedido)
    const pedido = {
      cursor: null,
      tamano: 50,
      estado: 'abiertos',
      q: null,
      flujo: null,
      orden: null,
      ordena: true,
    } as const
    expect((await leerLaPagina(sinCerrados, pedido)).ok).toBe(false)
  })
})
