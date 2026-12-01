import { describe, expect, it } from 'vitest'
import { ayudaDeLaHoja } from './ayuda-de-la-hoja'

const ID = '7d0c1b8e-4c1f-4d34-9a51-2f1f7f3b8e10'

describe('ayudaDeLaHoja: lo que manda la base, con nulo donde no vino una clave', () => {
  it('sin ayuda, nulo', () => {
    expect(ayudaDeLaHoja(undefined, false)).toBeNull()
    expect(ayudaDeLaHoja(undefined, true)).toBeNull()
  })

  it('los bloques de título, texto y enlaces pasan tal cual, en su orden', () => {
    const crudo = [
      { tipo: 'titulo' as const, texto: 'Cómo se calcula' },
      { tipo: 'texto' as const, texto: 'Mira **esto**' },
      { tipo: 'enlaces' as const, enlaces: [{ titulo: 'Aduana', url: 'https://aduana.gob.bo' }] },
    ]
    expect(ayudaDeLaHoja(crudo, false)).toEqual(crudo)
  })

  it('una tabla sin columnas, sin resaltar, sin casa ni id: todo nulo o falso', () => {
    expect(ayudaDeLaHoja([{ tipo: 'tabla', tabla: 'fletes', indice: 0 }], false)).toEqual([
      {
        tipo: 'tabla',
        tabla: 'fletes',
        columnas: null,
        resaltar: false,
        casa: null,
        id: null,
        indiceEnElLive: null,
      },
    ])
  })

  it('una tabla con todo: la columna que no llena queda con `llena` nulo', () => {
    expect(
      ayudaDeLaHoja(
        [
          {
            tipo: 'tabla',
            tabla: 'fletes',
            indice: 2,
            columnas: [{ columna: 'zona' }, { columna: 'monto', llena: 'flete' }],
            resaltar: true,
            casa: [
              { columna: 'zona', nodo: 'zona' },
              { columna: 'anio', campo: 'anio' },
            ],
            id: ID,
          },
        ],
        false,
      ),
    ).toEqual([
      {
        tipo: 'tabla',
        tabla: 'fletes',
        columnas: [
          { columna: 'zona', llena: null },
          { columna: 'monto', llena: 'flete' },
        ],
        resaltar: true,
        casa: [
          { columna: 'zona', nodo: 'zona' },
          { columna: 'anio', campo: 'anio' },
        ],
        id: ID,
        indiceEnElLive: null,
      },
    ])
  })
})

// Lo que el diseño esconde en el Modo Live (docs/GLOSARIO.md › «Ayuda en el Live»).
const CRUDO = [
  { tipo: 'titulo' as const, texto: 'Tarifas' },
  { tipo: 'texto' as const, texto: 'Lo de oficina es interno.', oculto_en_live: true as const },
  {
    tipo: 'enlaces' as const,
    enlaces: [{ titulo: 'Intranet', url: 'https://intranet.ejemplo.com' }],
    oculto_en_live: true as const,
  },
  {
    tipo: 'tabla' as const,
    tabla: 'fletes',
    indice: 3,
    columnas: [
      { columna: 'destino' },
      { columna: 'cliente', llena: 'flete' },
      { columna: 'oficina' },
    ],
    columnas_ocultas_en_live: ['oficina'],
    resaltar: true as const,
    casa: [{ columna: 'destino', campo: 'destino' }],
    id: ID,
  },
]

describe('ayudaDeLaHoja fuera del Live: todo se ve, sin las claves del Live', () => {
  it('los bloques ocultos y las columnas ocultas siguen, y la tabla con su id', () => {
    expect(ayudaDeLaHoja(CRUDO, false)).toEqual([
      { tipo: 'titulo', texto: 'Tarifas' },
      { tipo: 'texto', texto: 'Lo de oficina es interno.' },
      { tipo: 'enlaces', enlaces: [{ titulo: 'Intranet', url: 'https://intranet.ejemplo.com' }] },
      {
        tipo: 'tabla',
        tabla: 'fletes',
        columnas: [
          { columna: 'destino', llena: null },
          { columna: 'cliente', llena: 'flete' },
          { columna: 'oficina', llena: null },
        ],
        resaltar: true,
        casa: [{ columna: 'destino', campo: 'destino' }],
        id: ID,
        indiceEnElLive: null,
      },
    ])
  })
})

describe('ayudaDeLaHoja en el Live: sin lo que el diseño esconde', () => {
  it('sin los bloques ocultos; la tabla sin sus columnas ocultas, sin id y con su lugar en el diseño', () => {
    expect(ayudaDeLaHoja(CRUDO, true)).toEqual([
      { tipo: 'titulo', texto: 'Tarifas' },
      {
        tipo: 'tabla',
        tabla: 'fletes',
        columnas: [
          { columna: 'destino', llena: null },
          { columna: 'cliente', llena: 'flete' },
        ],
        resaltar: true,
        casa: [{ columna: 'destino', campo: 'destino' }],
        id: null,
        indiceEnElLive: 3,
      },
    ])
  })

  it('una tabla sin lista de columnas va con nulo (las recorta la base) y su lugar', () => {
    const t = ayudaDeLaHoja(
      [{ tipo: 'tabla', tabla: 'fletes', indice: 0, columnas_ocultas_en_live: ['oficina'] }],
      true,
    )
    expect(t).toEqual([
      {
        tipo: 'tabla',
        tabla: 'fletes',
        columnas: null,
        resaltar: false,
        casa: null,
        id: null,
        indiceEnElLive: 0,
      },
    ])
  })

  it('una tabla que casa por una columna oculta no casa (ni nombra esa columna)', () => {
    const [t] = ayudaDeLaHoja(
      [
        {
          tipo: 'tabla',
          tabla: 'fletes',
          indice: 0,
          resaltar: true,
          casa: [{ columna: 'oficina', nodo: 'oficina' }],
          columnas_ocultas_en_live: ['oficina'],
        },
      ],
      true,
    ) ?? [undefined]
    expect(t).toMatchObject({ tipo: 'tabla', resaltar: true, casa: null })
  })
})

describe('ayudaDeLaHoja en el Live: lo que no va y lo de antes', () => {
  it('una tabla con todas sus columnas nombradas ocultas no va; una sin su lugar (una base que no lo manda), tampoco', () => {
    expect(
      ayudaDeLaHoja(
        [
          { tipo: 'titulo', texto: 'Tarifas' },
          {
            tipo: 'tabla',
            tabla: 'fletes',
            indice: 1,
            columnas: [{ columna: 'oficina' }],
            columnas_ocultas_en_live: ['oficina'],
          },
          { tipo: 'tabla', tabla: 'otras' },
        ],
        true,
      ),
    ).toEqual([{ tipo: 'titulo', texto: 'Tarifas' }])
  })

  it('si no queda ningún bloque, la celda va sin ayuda', () => {
    expect(
      ayudaDeLaHoja(
        [
          { tipo: 'titulo', texto: 'Interno', oculto_en_live: true },
          { tipo: 'texto', texto: 'Costos', oculto_en_live: true },
        ],
        true,
      ),
    ).toBeNull()
  })

  it('un diseño de antes del Live (sin nada oculto): todo se ve, también en el Live', () => {
    const viejo = [
      { tipo: 'titulo' as const, texto: 'Tarifas' },
      { tipo: 'tabla' as const, tabla: 'fletes', indice: 1, columnas: [{ columna: 'oficina' }] },
    ]
    expect(ayudaDeLaHoja(viejo, true)).toEqual([
      { tipo: 'titulo', texto: 'Tarifas' },
      {
        tipo: 'tabla',
        tabla: 'fletes',
        columnas: [{ columna: 'oficina', llena: null }],
        resaltar: false,
        casa: null,
        id: null,
        indiceEnElLive: 1,
      },
    ])
  })
})
