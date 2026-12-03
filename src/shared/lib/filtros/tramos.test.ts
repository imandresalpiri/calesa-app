import { describe, expect, it } from 'vitest'
import { fallo, ok, type Resultado } from '../errores'
import { armarPagina, codificarCursor, leerCursor, type Cursor } from '../paginacion'
import { cursorDelModo, leerPorTramos, type LectorDeTramo, type PaginaPorTramos } from './tramos'

type Fila = { id: string; creadoEn: string; cumple: boolean }
type Recorrido = { seguir: string }

// La fila n: cuanto mayor, más vieja. Los microsegundos y el id distinguen a las del mismo segundo.
const fila = (n: number, cumple: boolean): Fila => ({
  id: `00000000-0000-4000-8000-${String(1000 - n).padStart(12, '0')}`,
  creadoEn: `2026-10-13T12:00:00.${String(999_999 - n)}+00:00`,
  cumple,
})

const clave = (una: { creadoEn: string; id: string }) => `${una.creadoEn}|${una.id}`

// Un tramo de mentira: lee como la base (desde el cursor, en su orden, con una fila de más).
function lector(filas: readonly Fila[]): LectorDeTramo<Fila, Recorrido> {
  return ({ cursor, tamano }) => {
    const borde = cursor ? clave({ creadoEn: cursor.instante, id: cursor.id }) : null
    const haciaAtras = cursor?.sentido === 'anterior'
    const ordenadas = [...filas].sort((a, b) => (clave(a) < clave(b) ? 1 : -1))
    const despues = (haciaAtras ? ordenadas.reverse() : ordenadas).filter(
      (una) => borde === null || (haciaAtras ? clave(una) > borde : clave(una) < borde),
    )
    const pagina = armarPagina(despues.slice(0, tamano + 1), tamano, cursor)
    return Promise.resolve(ok({ ...pagina, recorrido: null }))
  }
}

const CLAVES = { instanteDe: (una: Fila) => una.creadoEn, idDe: (una: Fila) => una.id }

function listaDe(cumplen: number, resto: number) {
  // Intercaladas por fecha: el grupo manda sobre ella.
  const todas = [
    ...Array.from({ length: cumplen }, (_, n) => fila(n * 2, true)),
    ...Array.from({ length: resto }, (_, n) => fila(n * 2 + 1, false)),
  ]
  const deUnTramo = (cumple: boolean) => todas.filter((una) => una.cumple === cumple)
  const leer = { cumplen: lector(deUnTramo(true)), resto: lector(deUnTramo(false)) }
  return {
    esperadas: [...deUnTramo(true), ...deUnTramo(false)].map((una) => una.id),
    pagina: async (texto: string | null, tamano: number) => {
      const leida = await leerPorTramos({ cursor: leerCursor(texto), tamano, leer, claves: CLAVES })
      if (!leida.ok) {
        throw new Error(leida.error.mensaje)
      }
      return leida.data
    },
  }
}

type Pagina = PaginaPorTramos<Fila, Recorrido>

async function recorrer(cumplen: number, resto: number, tamano: number) {
  const lista = listaDe(cumplen, resto)
  const adelante: Pagina[] = [await lista.pagina(null, tamano)]
  while (adelante.at(-1)?.siguiente) {
    adelante.push(await lista.pagina(adelante.at(-1)?.siguiente ?? null, tamano))
  }
  const atras: Pagina[] = []
  let anterior = adelante.at(-1)?.anterior ?? null
  while (anterior !== null) {
    const pagina = await lista.pagina(anterior, tamano)
    atras.unshift(pagina)
    anterior = pagina.anterior
  }
  return { lista, adelante, atras }
}

const ids = (paginas: readonly Pagina[]) => paginas.flatMap((una) => una.filas.map((f) => f.id))

describe('leerPorTramos', () => {
  it.each([
    [0, 0],
    [0, 12],
    [1, 12],
    [4, 12],
    [5, 12],
    [5, 5],
    [5, 1],
    [6, 12],
    [13, 4],
    [10, 0],
    [12, 0],
    [3, 2],
  ])(
    'con %i que cumplen y %i que no, adelante y atrás no repite ni salta',
    async (cumplen, resto) => {
      const { lista, adelante, atras } = await recorrer(cumplen, resto, 5)
      expect(ids(adelante)).toEqual(lista.esperadas)
      // Volviendo se ven las mismas páginas, menos la última (de la que se vino).
      expect(ids(atras)).toEqual(ids(adelante.slice(0, -1)))
      expect(adelante[0]?.anterior ?? null).toBeNull()
      for (const pagina of [...adelante, ...atras]) {
        expect(pagina.filas.slice(0, pagina.cumplen).every((una) => una.cumple)).toBe(true)
        expect(pagina.filas.slice(pagina.cumplen).some((una) => una.cumple)).toBe(false)
        expect(pagina.filas.length).toBeLessThanOrEqual(5)
      }
      // Ninguna página ofrecida sale vacía.
      expect(adelante.slice(1).every((una) => una.filas.length > 0)).toBe(true)
    },
  )

  it('cada cursor lleva el grupo de su fila', async () => {
    const pagina = await listaDe(2, 12).pagina(null, 5)
    expect(leerCursor(pagina.siguiente)?.cumple).toBe(false)
    const segunda = await listaDe(8, 12).pagina((await listaDe(8, 12).pagina(null, 5)).siguiente, 5)
    expect(leerCursor(segunda.anterior)?.cumple).toBe(true)
    expect(segunda.cumplen).toBe(3)
  })
})

describe('leerPorTramos: cuando un tramo no llega al final', () => {
  it('el tope del recorrido corta ahí: no se completa con el resto, y «Seguir buscando» vuelve a su tramo', async () => {
    const seguir: Cursor = {
      instante: fila(9, true).creadoEn,
      id: fila(9, true).id,
      sentido: 'siguiente',
    }
    const leida = await leerPorTramos<Fila, Recorrido>({
      cursor: null,
      tamano: 5,
      claves: CLAVES,
      leer: {
        cumplen: () =>
          Promise.resolve(
            ok({
              filas: [fila(0, true)],
              siguiente: null,
              anterior: null,
              recorrido: { seguir: codificarCursor(seguir) },
            }),
          ),
        resto: () => Promise.reject(new Error('no se lee')),
      },
    })
    expect(leida.ok && leida.data.filas).toHaveLength(1)
    expect(leida.ok && leida.data.siguiente).toBeNull()
    expect(leida.ok && leerCursor(leida.data.recorrido?.seguir)).toEqual({
      ...seguir,
      cumple: true,
    })
  })

  it('si uno de los tramos falla, falla la página entera', async () => {
    const falla = () => Promise.resolve(fallo('inesperado', 'No se pudo.') as Resultado<never>)
    const bien = lector([fila(0, true)])
    for (const leer of [
      { cumplen: bien, resto: falla },
      { cumplen: falla, resto: bien },
    ]) {
      const leida = await leerPorTramos<Fila, Recorrido>({
        cursor: null,
        tamano: 5,
        claves: CLAVES,
        leer,
      })
      expect(leida.ok).toBe(false)
    }
  })
})

describe('cursorDelModo', () => {
  const cursor: Cursor = {
    instante: fila(1, true).creadoEn,
    id: fila(1, true).id,
    sentido: 'siguiente',
  }

  it('un cursor de otro modo es la primera página', () => {
    expect(cursorDelModo(cursor, false)).toEqual(cursor)
    expect(cursorDelModo(cursor, true)).toBeNull()
    expect(cursorDelModo({ ...cursor, cumple: false }, true)).toEqual({ ...cursor, cumple: false })
    expect(cursorDelModo({ ...cursor, cumple: true }, false)).toBeNull()
    expect(cursorDelModo(null, true)).toBeNull()
  })

  it('el que vale conserva lo que su lista le suma', () => {
    const delCierre = { ...cursor, cumple: true, tramo: 1 }
    expect(cursorDelModo(delCierre, true)?.tramo).toBe(1)
  })
})
