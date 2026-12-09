// La semilla del cotizador que da un `doc` (los archivos de `supabase/semillas/` y `config.toml`) contra la que está en disco. La usan
// `pnpm semilla:cotizador` (escribir o `--comprobar`) y `scripts/probar-schema.mjs` (`pnpm db:probar`): exportar la base recién sembrada en
// PGlite tiene que dar los mismos archivos que se sembraron.
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { conSqlPaths, escribir } from './escribir.mjs'
import { analizar } from './json.mjs'
import { CONSULTA } from './leer.mjs'

const SEMILLAS = path.join('supabase', 'semillas')
const CONFIG = path.join('supabase', 'config.toml')
const esArchivoDelCotizador = (nombre) => /^cotizador-[a-z0-9-]+\.sql$/.test(nombre)

/** Los `cotizador-*.sql` que hay hoy en `supabase/semillas/`. */
export function archivosEnDisco(raiz) {
  const dir = path.join(raiz, SEMILLAS)
  return readdirSync(dir)
    .filter(esArchivoDelCotizador)
    .sort()
    .map((n) => path.join(SEMILLAS, n))
}

/**
 * Lo que la semilla tiene que ser para el texto `doc`: `archivos` (ruta desde la raíz → contenido, con `config.toml`) y `sobrantes` (los
 * `cotizador-*.sql` en disco que ya no salen). Todo en memoria: si algo falla, no se escribió nada.
 */
export function semillaEsperada(raiz, texto) {
  const { archivos, sqlPaths } = escribir(analizar(texto))
  const esperada = new Map(
    [...archivos].map(([nombre, contenido]) => [path.join(SEMILLAS, nombre), contenido]),
  )
  esperada.set(CONFIG, conSqlPaths(readFileSync(path.join(raiz, CONFIG), 'utf8'), sqlPaths))
  const sobrantes = archivosEnDisco(raiz).filter((r) => !esperada.has(r))
  return { archivos: esperada, sobrantes }
}

/** Las rutas que difieren de lo esperado: distintas, que faltan o que sobran. */
export function diferencias(raiz, { archivos, sobrantes }) {
  const distintas = [...archivos]
    .filter(([ruta, contenido]) => {
      const p = path.join(raiz, ruta)
      return !existsSync(p) || readFileSync(p, 'utf8') !== contenido
    })
    .map(([ruta]) => ruta)
  return [...distintas, ...sobrantes.map((r) => `${r} (sobra)`)]
}

/** La ida y vuelta en PGlite: `db` ya sembrada; falla con la lista de archivos que exportarla no da iguales. */
export async function comprobarSemillaDelCotizador(db, raiz) {
  const { rows } = await db.query(readFileSync(CONSULTA, 'utf8'))
  const texto = rows[0]?.doc
  if (typeof texto !== 'string') throw new Error('consulta.sql no devolvió doc')
  const distintas = diferencias(raiz, semillaEsperada(raiz, texto))
  if (distintas.length > 0)
    throw new Error(
      `exportar la base sembrada no da la semilla: ${distintas.join(', ')} (pnpm semilla:cotizador)`,
    )
}
