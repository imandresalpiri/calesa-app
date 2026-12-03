// `validarElAcomodo()` es espejo de `_alta_acomodo_motivo()`: cada caso se pasa por los dos (la función vigente entre las migraciones, en PGlite) y tienen
// que decir lo mismo, palabra por palabra.
import { PGlite } from '@electric-sql/pglite'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { definicionSql } from '../../../../scripts/lib/definicion-sql'
import type { AcomodoDelAlta, TarjetaDelAcomodo } from './acomodo-del-alta'
import { acomodoDelContexto, acomodoDesde, validarElAcomodo } from './validar-el-acomodo'

const tarjeta = (cambios: Partial<TarjetaDelAcomodo> & Pick<TarjetaDelAcomodo, 'id'>) => ({
  titulo: null,
  nota: null,
  columna: 1,
  fila: 1,
  ancho: 6,
  alto: 1,
  campos: [],
  ...cambios,
})

const BUENO: AcomodoDelAlta = {
  version: 1,
  tarjetas: [
    tarjeta({
      id: 'contacto',
      campos: [
        { clave: 'telefono_principal', ancho: 'entera' },
        { clave: 'nombre', ancho: 'mitad' },
      ],
    }),
    tarjeta({
      id: 'clasificacion',
      titulo: 'Cómo llegó',
      nota: '',
      columna: 7,
      alto: 2,
      campos: [
        { clave: 'tipo', ancho: 'entera' },
        { clave: 'origen', ancho: 'tercio' },
      ],
    }),
  ],
}

// El bueno con la segunda tarjeta cambiada.
const conLaSegunda = (cambios: Partial<TarjetaDelAcomodo>): AcomodoDelAlta => ({
  version: 1,
  tarjetas: [
    BUENO.tarjetas[0] as TarjetaDelAcomodo,
    { ...(BUENO.tarjetas[1] as TarjetaDelAcomodo), ...cambios },
  ],
})

const CASOS: [string, AcomodoDelAlta, string | null][] = [
  ['el bueno', BUENO, null],
  ['sin tarjetas', { version: 1, tarjetas: [] }, 'El formulario necesita al menos una tarjeta.'],
  [
    '21 tarjetas',
    {
      version: 1,
      tarjetas: Array.from({ length: 21 }, (_, i) =>
        tarjeta({ id: `t-${String(i)}`, fila: i + 1 }),
      ),
    },
    'Hasta 20 tarjetas.',
  ],
  [
    'un id con mayúsculas',
    conLaSegunda({ id: 'Clasificacion' }),
    'Una tarjeta no tiene un id válido.',
  ],
  [
    'un id repetido',
    conLaSegunda({ id: 'contacto' }),
    'Dos tarjetas tienen el mismo id: «contacto».',
  ],
  [
    'un título con un espacio al borde',
    conLaSegunda({ titulo: ' Cómo' }),
    'El título de «clasificacion» tiene de 1 a 60 letras, sin espacios en los bordes.',
  ],
  [
    'un título vacío',
    conLaSegunda({ titulo: '' }),
    'El título de «clasificacion» tiene de 1 a 60 letras, sin espacios en los bordes.',
  ],
  ['un título de 60 letras con tildes y emojis', conLaSegunda({ titulo: 'ñ😀'.repeat(30) }), null],
  [
    'un título de 61 letras',
    conLaSegunda({ titulo: `${'ñ😀'.repeat(30)}a` }),
    'El título de «clasificacion» tiene de 1 a 60 letras, sin espacios en los bordes.',
  ],
  [
    'una descripción de 121 letras (se nombra por el título)',
    conLaSegunda({ nota: 'a'.repeat(121) }),
    'La descripción de «Cómo llegó» tiene hasta 120 letras.',
  ],
  [
    'una columna negativa (sin título: se nombra por el id)',
    conLaSegunda({ titulo: null, columna: -1 }),
    'El lugar de «clasificacion» no se puede leer.',
  ],
  [
    'la columna 0',
    conLaSegunda({ columna: 0 }),
    'El lugar de «Cómo llegó» va de la columna 1 a la 12, de la fila 1 a la 200, con hasta 6 filas de alto.',
  ],
  [
    'la fila 201',
    conLaSegunda({ fila: 201 }),
    'El lugar de «Cómo llegó» va de la columna 1 a la 12, de la fila 1 a la 200, con hasta 6 filas de alto.',
  ],
  [
    '7 filas de alto',
    conLaSegunda({ alto: 7 }),
    'El lugar de «Cómo llegó» va de la columna 1 a la 12, de la fila 1 a la 200, con hasta 6 filas de alto.',
  ],
  [
    'de la columna 8, 6 de ancho',
    conLaSegunda({ columna: 8 }),
    '«Cómo llegó» se sale de las 12 columnas.',
  ],
  [
    'una clave que empieza con un número',
    conLaSegunda({ campos: [{ clave: '1tipo', ancho: 'entera' }] }),
    'Un campo de «Cómo llegó» no tiene una clave o un ancho válidos.',
  ],
  [
    'una clave dos veces',
    conLaSegunda({ campos: [{ clave: 'nombre', ancho: 'entera' }] }),
    'El campo «nombre» está dos veces en el formulario.',
  ],
  [
    '201 campos',
    conLaSegunda({
      campos: Array.from({ length: 199 }, (_, i) => ({
        clave: `c_${String(i)}`,
        ancho: 'entera' as const,
      })),
    }),
    'Hasta 200 campos en el formulario.',
  ],
  [
    'sin el nombre',
    {
      version: 1,
      tarjetas: [
        tarjeta({ id: 'contacto', campos: [{ clave: 'telefono_principal', ancho: 'entera' }] }),
      ],
    },
    'Nombre y teléfono tienen que estar en el formulario.',
  ],
  [
    'dos que se pisan',
    conLaSegunda({ columna: 6, ancho: 7 }),
    'Dos tarjetas se pisan: «contacto» y «Cómo llegó».',
  ],
  ['una debajo de la otra no se pisan', conLaSegunda({ columna: 1, fila: 2 }), null],
  [
    'con su lado en la tarjeta, en sus campos y en uno',
    conLaSegunda({
      alineacion: 'abajo',
      alineacion_campos: 'abajo',
      campos: [
        { clave: 'tipo', ancho: 'entera', alineacion: 'arriba' },
        { clave: 'origen', ancho: 'tercio' },
      ],
    }),
    null,
  ],
  [
    'una tarjeta que no va arriba ni abajo',
    conLaSegunda({ alineacion: 'medio' }),
    '«Cómo llegó» va arriba o abajo: elige una de las dos.',
  ],
  [
    'los campos de una tarjeta que no van arriba ni abajo',
    conLaSegunda({ alineacion_campos: 'medio' }),
    'Los campos de «Cómo llegó» van arriba o abajo: elige una de las dos.',
  ],
  [
    'un campo que no va arriba ni abajo (se dice antes que repetido)',
    conLaSegunda({ campos: [{ clave: 'nombre', ancho: 'entera', alineacion: 'medio' }] }),
    'El campo «nombre» va arriba o abajo: elige una de las dos.',
  ],
]

let db: PGlite

beforeAll(async () => {
  db = new PGlite()
  await db.exec(definicionSql('_acomodo_del_alta_motivo').texto)
  await db.exec(definicionSql('_alta_acomodo_motivo').texto)
})

afterAll(async () => {
  await db.close()
})

const enLaBase = async (valor: unknown): Promise<string | null> => {
  const { rows } = await db.query<{ motivo: string | null }>(
    'select public._alta_acomodo_motivo($1::jsonb) as motivo',
    [JSON.stringify(valor)],
  )
  return rows[0]?.motivo ?? null
}

describe('validarElAcomodo, espejo de _alta_acomodo_motivo()', () => {
  it.each(CASOS)('%s', async (_, acomodo, motivo) => {
    const aqui = validarElAcomodo(acomodo)
    expect(aqui.ok ? null : aqui.motivo).toBe(motivo)
    expect(await enLaBase(acomodo)).toBe(motivo)
  })

  it('más de 32 KB, con una clave de más que la base guarda tal cual', async () => {
    const pesado = { ...BUENO, relleno: 'a'.repeat(33_000) } as AcomodoDelAlta
    const motivo = 'El acomodo pasa de 32 KB: quita tarjetas o acorta sus textos.'
    expect(validarElAcomodo(pesado)).toEqual({ ok: false, motivo })
    expect(await enLaBase(pesado)).toBe(motivo)
  })

  // El tipo no admite un nulo: se arma como lo traería un JSON de afuera.
  it('un lado nulo es ilegible y la base lo rechaza', async () => {
    const [primera, segunda] = BUENO.tarjetas
    const nulo: unknown = { version: 1, tarjetas: [{ ...primera, alineacion: null }, segunda] }
    expect(acomodoDesde(nulo)).toEqual({ estado: 'ilegible' })
    expect(await enLaBase(nulo)).toBe('«contacto» va arriba o abajo: elige una de las dos.')
  })
})

describe('acomodoDesde', () => {
  it('nulo es el de fábrica; uno que sirve, propio; uno que no tiene la forma o no sirve, ilegible', () => {
    expect(acomodoDesde(null)).toEqual({ estado: 'fabrica' })
    expect(acomodoDesde(undefined)).toEqual({ estado: 'fabrica' })
    expect(acomodoDesde(BUENO)).toEqual({ estado: 'propio', acomodo: BUENO })
    expect(acomodoDesde({ version: 2, tarjetas: [] })).toEqual({ estado: 'ilegible' })
    expect(acomodoDesde('{}')).toEqual({ estado: 'ilegible' })
    expect(acomodoDesde(conLaSegunda({ columna: 6, ancho: 7 }))).toEqual({ estado: 'ilegible' })
    expect(acomodoDesde(conLaSegunda({ alineacion: 'medio' }))).toEqual({ estado: 'ilegible' })
  })

  it('del contexto del alta: sin la clave o con otra forma, el de fábrica', () => {
    expect(acomodoDelContexto({ origenes: [], acomodo: BUENO })).toEqual({
      estado: 'propio',
      acomodo: BUENO,
    })
    expect(acomodoDelContexto({ origenes: [] })).toEqual({ estado: 'fabrica' })
    expect(acomodoDelContexto(null)).toEqual({ estado: 'fabrica' })
  })
})
