import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { conSqlPaths, escribir, TOPE_DE_FILAS } from './semilla-cotizador/escribir.mjs'
import { analizar } from './semilla-cotizador/json.mjs'
import { bloqueDe, rearmar } from './semilla-cotizador/rearmar.mjs'

// El generador de la semilla del cotizador (`pnpm semilla:cotizador`, `scripts/semilla-cotizador/`): estable (el mismo doc da los mismos bytes en
// cualquier orden), sin perder dígitos, sin lo de Storage, con su comentario para lo que la demo no tiene, la tabla grande aparte, sin `$j$`, y que
// rearmar los archivos del repo y volver a escribirlos da los mismos bytes (nadie editó la semilla a mano). La ida y vuelta contra la base
// (sembrar en PGlite y exportar) la corre `pnpm db:probar` (`scripts/probar-schema.mjs`).

const RAIZ = process.cwd()
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`
const LOGO = '6f1c2b3a-0d4e-4f5a-8b6c-7d8e9f0a1b2c'

function origen(n: number, clave: string, conFormula: boolean) {
  return {
    id: id(n),
    clave,
    nombre: clave,
    sustantivo: 'unidad',
    genero: 'f',
    tipo: 'vehiculos',
    color: 'azul',
    icono: null,
    orden: n,
    apibara_plataformas: [],
    activo: true,
    formula_del_origen: conFormula ? { id: id(n + 100), nombre: 'Principal' } : null,
    formula: conFormula
      ? {
          id: id(n + 200),
          version: 7,
          nota: 'v7',
          definicion: { nodos: [] },
          params: {},
          diseno: { secciones: [] },
        }
      : null,
    tarjeta: conFormula
      ? {
          id: id(n + 300),
          version: 3,
          nota: null,
          definicion: {
            forma: 2,
            celdas: [
              { id: 'logo', contenido: { tipo: 'logo', variante: LOGO } },
              { id: 'logo_oscuro', contenido: { tipo: 'logo', variante: 'oscuro' } },
            ],
          },
        }
      : null,
    tablas: [] as unknown[],
  }
}

function tabla(n: number, clave: string, filas: number) {
  return {
    id: id(n),
    clave,
    nombre: clave,
    descripcion: null,
    columnas: [],
    activa: true,
    version: 1,
    nota: null,
    filas: Array.from({ length: filas }, (_, i) => ({
      id: id(n * 10_000 + i),
      valores: { i },
      orden: i,
      activa: true,
    })),
  }
}

function doc() {
  const subasta = origen(1, 'subasta_usa', true)
  subasta.tablas = [tabla(5, 'anios', 3), tabla(6, 'aranceles', 2)]
  return {
    origenes: [subasta, origen(2, 'oficina', false)],
    tonos: [
      { id: id(11), clave: 'azul', nombre: 'Azul', hex: '#1d4ed8' },
      { id: id(12), clave: 'amarillo', nombre: 'Amarillo', hex: '#ca8a04' },
    ],
    niveles: [{ id: id(21), clave: 'todos', nombre: 'Todos', retirado: false }],
    tipos_cambio: [
      { id: id(31), clave: 'oficial', valor: 6.96, orden: 1 },
      { id: id(32), clave: 'aduana', valor: 6.96, orden: 2 },
    ],
    monedas: [{ codigo: 'USD', orden: 1 }],
  }
}

// El mismo documento con todo al revés: los orígenes, sus tablas, sus filas y los catálogos.
function alReves(d: ReturnType<typeof doc>) {
  return {
    ...d,
    origenes: [...d.origenes].reverse().map((o) => ({
      ...o,
      tablas: [...(o.tablas as ReturnType<typeof tabla>[])]
        .reverse()
        .map((t) => ({ ...t, filas: [...t.filas].reverse() })),
    })),
    tonos: [...d.tonos].reverse(),
    tipos_cambio: [...d.tipos_cambio].reverse(),
  }
}

const delTexto = (d: unknown) => escribir(analizar(JSON.stringify(d)))

describe('escribir la semilla del cotizador', () => {
  it('dos corridas dan los mismos bytes, también con la entrada en otro orden', () => {
    const una = delTexto(doc())
    expect(delTexto(doc())).toEqual(una)
    expect(delTexto(alReves(doc()))).toEqual(una)
    expect([...una.archivos.keys()]).toEqual([
      'cotizador-comun.sql',
      'cotizador-subasta-usa.sql',
      'cotizador-oficina.sql',
    ])
  })

  it('los números quedan tal cual vienen de la base (11.680000, 0.1494, 0.14940000000000001)', () => {
    const d = doc()
    const texto = JSON.stringify(d)
      .replace('"valor":6.96', '"valor":11.680000')
      .replace('"params":{}', '"params":{"a":0.1494,"b":0.14940000000000001}')
    const { archivos } = escribir(analizar(texto))
    expect(archivos.get('cotizador-comun.sql')).toContain('"valor":11.680000')
    expect(archivos.get('cotizador-subasta-usa.sql')).toContain(
      '"a": 0.1494,\n    "b": 0.14940000000000001',
    )
  })

  it('quita la variante de un logo de Storage (un uuid), deja «oscuro» y lo dice en un comentario', () => {
    const sql = delTexto(doc()).archivos.get('cotizador-subasta-usa.sql') ?? ''
    expect(sql).not.toContain(LOGO)
    expect(sql).toContain('{"tipo":"logo","variante":"oscuro"}')
    expect(sql).toContain(
      '-- El logo de la empresa vive en Storage: la semilla no lo trae y la tarjeta dibuja el de fábrica.',
    )
  })

  it('un origen sin fórmula lleva su comentario y no siembra fórmula ni tarjeta', () => {
    const sql = delTexto(doc()).archivos.get('cotizador-oficina.sql') ?? ''
    expect(sql).toContain('-- oficina: la demo no tiene fórmula publicada; se siembra sin fórmula.')
    expect(sql).not.toContain('insert into public.formulas')
    expect(sql).not.toContain('insert into public.plantillas_tarjeta')
  })

  it(`una tabla de más de ${TOPE_DE_FILAS} filas va en su archivo, justo después del de su origen`, () => {
    const d = doc()
    d.origenes[0]!.tablas.push(tabla(7, 'precios', TOPE_DE_FILAS + 1))
    const { archivos, sqlPaths } = delTexto(d)
    expect(sqlPaths).toEqual([
      './semillas/cotizador-comun.sql',
      './semillas/cotizador-subasta-usa.sql',
      './semillas/cotizador-subasta-usa-tabla-precios.sql',
      './semillas/cotizador-oficina.sql',
    ])
    const delOrigen = bloqueDe(archivos.get('cotizador-subasta-usa.sql') ?? '', 'v_tablas') as {
      clave: string
      filas: unknown[]
    }[]
    expect(delOrigen.find((t) => t.clave === 'precios')?.filas).toEqual([])
    const aparte = archivos.get('cotizador-subasta-usa-tabla-precios.sql') ?? ''
    expect((bloqueDe(aparte, 'v_filas') as unknown[]).length).toBe(TOPE_DE_FILAS + 1)
  })

  it('rechaza un texto con «$j$», sin escribir nada, y dice dónde está', () => {
    const d = doc()
    d.origenes[0]!.nombre = 'Subasta $j$ USA'
    expect(() => delTexto(d)).toThrow('un texto de la demo trae «$j$» (en origenes[0].nombre)')
  })
})

describe('la semilla del repo', () => {
  const carpeta = path.join(RAIZ, 'supabase', 'semillas')
  const archivos = new Map(
    readdirSync(carpeta)
      .filter((n) => /^cotizador-[a-z0-9-]+\.sql$/.test(n))
      .map((n) => [n, readFileSync(path.join(carpeta, n), 'utf8')]),
  )

  it('rearmarla y volver a escribirla da los mismos bytes (nadie la editó a mano)', () => {
    const { archivos: otra } = escribir(rearmar(archivos))
    expect(new Map([...otra].sort())).toEqual(new Map([...archivos].sort()))
  })

  it('sus rutas son las de `[db.seed] sql_paths` de config.toml', () => {
    const toml = readFileSync(path.join(RAIZ, 'supabase', 'config.toml'), 'utf8')
    expect(conSqlPaths(toml, escribir(rearmar(archivos)).sqlPaths)).toBe(toml)
  })
})

describe('conSqlPaths', () => {
  const toml = [
    '[db.seed]',
    'enabled = true',
    'sql_paths = [',
    '  "./seed.sql",',
    '  "./semillas/cotizador-viejo.sql",',
    '  "./semillas/otra.sql",',
    ']',
    '# después',
    '',
  ].join('\n')

  it('pone las del cotizador justo después de ./seed.sql, quita las que ya no salen y deja las demás y lo de afuera', () => {
    expect(
      conSqlPaths(toml, ['./semillas/cotizador-comun.sql', './semillas/cotizador-oficina.sql']),
    ).toBe(
      [
        '[db.seed]',
        'enabled = true',
        'sql_paths = [',
        '  "./seed.sql",',
        '  "./semillas/cotizador-comun.sql",',
        '  "./semillas/cotizador-oficina.sql",',
        '  "./semillas/otra.sql",',
        ']',
        '# después',
        '',
      ].join('\n'),
    )
  })

  it('falla sin sql_paths o sin ./seed.sql', () => {
    expect(() => conSqlPaths('[db.seed]\n', [])).toThrow('no tiene [db.seed] sql_paths')
    expect(() => conSqlPaths('sql_paths = ["./otra.sql"]\n', [])).toThrow(
      'sql_paths no tiene ./seed.sql',
    )
  })
})
