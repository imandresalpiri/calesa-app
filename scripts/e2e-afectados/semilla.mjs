// Los specs de lo que cambia la semilla o un valor por defecto (`e2e-afectados.mjs`, clases «semilla» y «defecto»): `src/` no los deja ver.
// Una semilla (`supabase/seed.sql`, `supabase/semillas/`, `scripts/semilla-cotizador*`) cambia los datos bajo cualquier pantalla (la semilla
// nueva deja «1 origen» y un spec contaba otros), y un valor por defecto que una pantalla abre (la vista inicial de un editor, ahora
// «Laptop») rompe al spec que esperaba la de antes aunque ningún localizador cambie. Puro; se prueba en `e2e-afectados-semilla.test.ts`.
//
// Criterio. Semilla: de cada línea que el diff agrega o quita se toman (a) la tabla del `insert into` que la contiene y los specs que la
// nombran (`public.origenes`, `origen_id`) o dicen su singular como palabra («1 origen»), y (b) los literales entre comillas (`'Santa Cruz'`)
// que un spec escribe. Defecto: de las líneas de `src/` que el diff agrega o quita y fijan un valor inicial (`useState('…')`, `defaultValue`,
// `inicial`, `porDefecto`, `defecto`, `default…`) se toman los literales, y entran los specs de las pantallas de ese archivo que los escriben.
import { patronDelNombre } from './migraciones.mjs'

export const esSemilla = (a) =>
  /^supabase\/seed\.sql$/.test(a) ||
  /^supabase\/semillas\//.test(a) ||
  /^scripts\/semilla-cotizador/.test(a)

// Lo que fija un valor inicial en el código de una pantalla.
const VALOR_INICIAL =
  /useState(?:<[^>]*>)?\(\s*['"`]|defaultValue|default[A-Z]\w*|\b(?:inicial|iniciales|porDefecto|defecto)\w*\b|(?:vista|modo|tab|pestana)\w*\s*[:=]\s*['"`]/i

const LITERAL = /(['"`])((?:\\.|(?!\1)[^\\\n])*)\1/g

const singular = (t) =>
  /(?:ones|enes|ores)$/.test(t) ? t.slice(0, -2) : t.endsWith('s') ? t.slice(0, -1) : t

/** Los literales con letras de una línea (3 a 40 caracteres), sin los que parecen código (rutas, identificadores en snake_case, SQL). */
export function literalesDe(linea) {
  return [...linea.matchAll(LITERAL)]
    .map((m) => (m[2] ?? '').trim())
    .filter(
      (t) =>
        t.length >= 3 &&
        t.length <= 40 &&
        (t.match(/\p{L}/gu) ?? []).length >= 3 &&
        !/^[a-z0-9_]+$/.test(t) &&
        !/[/\\{}$]/.test(t),
    )
}

/** La tabla del `insert into` que contiene la línea (el más cercano antes de ella en el archivo de hoy), o null. */
export function tablaDeLaLinea(contenido, linea) {
  const lineas = contenido.split('\n')
  const i = lineas.findIndex((l) => l.trim() === linea.trim())
  for (let j = i; j >= 0; j--) {
    const m = /\binsert\s+into\s+(?:public\.)?"?([a-z_]\w*)"?/i.exec(lineas[j] ?? '')
    if (m) return (m[1] ?? '').toLowerCase()
  }
  return null
}

/**
 * @param {{ archivos: string[], cambios: Record<string, { agregadas: string[], quitadas: string[] }>, leer: (a: string) => string | null,
 *   specsQue: (patron: RegExp) => string[], specs: string[] }} o
 * @returns {{ archivo: string, tablas: string[], literales: string[], specs: string[] }[]}
 */
export function semillasDelDiff({ archivos, cambios, leer, specsQue, specs }) {
  const resultado = []
  for (const archivo of archivos.filter(esSemilla)) {
    const { agregadas = [], quitadas = [] } = cambios[archivo] ?? {}
    const contenido = leer(archivo) ?? ''
    const tablas = new Set()
    const literales = new Set()
    for (const linea of [...agregadas, ...quitadas]) {
      const t =
        tablaDeLaLinea(contenido, linea) ??
        /\binsert\s+into\s+(?:public\.)?"?([a-z_]\w*)/i.exec(linea)?.[1]
      if (t) tablas.add(t.toLowerCase())
      for (const l of literalesDe(linea)) literales.add(l)
    }
    const llegan = new Set()
    for (const t of tablas) {
      for (const s of specsQue(patronDelNombre(t))) llegan.add(s)
      const palabra = new RegExp(
        String.raw`\b${singular(t).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`,
        'i',
      )
      for (const s of specs) if (palabra.test(leer(s) ?? '')) llegan.add(s)
    }
    for (const l of literales) for (const s of specs) if ((leer(s) ?? '').includes(l)) llegan.add(s)
    resultado.push({
      archivo,
      tablas: [...tablas].sort(),
      literales: [...literales].sort(),
      specs: [...llegan].sort(),
    })
  }
  return resultado
}

/**
 * Los valores iniciales que cambia el diff en `src/`: por archivo, los literales de las líneas que los fijan.
 *
 * @returns {{ archivo: string, literales: string[] }[]}
 */
export function defectosDelDiff({ archivos, cambios, esFuente }) {
  const resultado = []
  for (const archivo of archivos.filter(esFuente)) {
    const { agregadas = [], quitadas = [] } = cambios[archivo] ?? {}
    const literales = [
      ...new Set(
        [...agregadas, ...quitadas].filter((l) => VALOR_INICIAL.test(l)).flatMap(literalesDe),
      ),
    ]
    if (literales.length > 0) resultado.push({ archivo, literales })
  }
  return resultado
}
