// De la configuración del cotizador de la demo (el `doc` de `consulta.sql`, leído con `analizar()`) a los archivos de `supabase/semillas/`. Puro y
// estable: el mismo `doc` da los mismos bytes, en cualquier orden de entrada (todo se ordena por `orden`/`clave` y después por `id`).
//
// `cotizador-comun.sql` (monedas, tipos de cambio, colores y niveles) y uno por origen (`cotizador-<clave>.sql`: su fórmula activa como versión 1,
// su tarjeta y sus tablas de referencia). Cada dato va en un bloque `v_<x> := $j$…$j$;` que las pruebas leen (`bloque()`); `rearmar.mjs` hace
// el camino inverso.
import { arreglarOrigen } from './arreglos.mjs'
import { comoNumero, rutaConDelimitador } from './json.mjs'
import { sqlComun, sqlDelOrigen, sqlDeLaTablaGrande } from './plantillas-sql.mjs'

// Una tabla de referencia con más filas va entera en su propio archivo, justo después del de su origen.
export const TOPE_DE_FILAS = 2000

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const CLAVE = /^[a-z][a-z0-9_]*$/

export const archivoDelOrigen = (clave) => `cotizador-${clave.replaceAll('_', '-')}.sql`
export const archivoDeLaTabla = (origen, tabla) =>
  `cotizador-${origen.replaceAll('_', '-')}-tabla-${tabla.replaceAll('_', '-')}.sql`
// Las rutas de `[db.seed] sql_paths` que son de la semilla del cotizador (las escribe este script; las demás no las toca).
export const esDelCotizador = (ruta) => /^\.\/semillas\/cotizador-[a-z0-9-]+\.sql$/.test(ruta)

const porTexto = (a, b) => (a < b ? -1 : a > b ? 1 : 0)
const porCampos =
  (...campos) =>
  (a, b) => {
    for (const c of campos) {
      const r =
        typeof a[c] === 'string' ? porTexto(a[c], b[c]) : comoNumero(a[c]) - comoNumero(b[c])
      if (r !== 0) return r
    }
    return 0
  }

function exigir(condicion, mensaje) {
  if (!condicion) throw new Error(mensaje)
}

// Lo que va entre comillas o en un comentario del SQL: sólo ids y claves con su forma (el resto viaja en los bloques JSON).
function revisarIdentidades(doc) {
  const ids = [
    ...doc.origenes.flatMap((o) => [
      o.id,
      o.formula_del_origen?.id,
      o.formula?.id,
      o.tarjeta?.id,
      ...o.tablas.map((t) => t.id),
    ]),
  ].filter((x) => x !== undefined)
  for (const id of ids) exigir(UUID.test(id), `un id que no es un uuid: «${id}»`)
  for (const o of doc.origenes) {
    exigir(CLAVE.test(o.clave), `la clave del origen «${o.clave}» no tiene la forma de una clave`)
    for (const t of o.tablas)
      exigir(CLAVE.test(t.clave), `${o.clave}: la clave de tabla «${t.clave}» no tiene su forma`)
  }
}

/** El documento con todo ordenado y los ajustes de `arreglos.mjs`. */
export function ordenar(doc) {
  const origenes = doc.origenes.map((o) =>
    arreglarOrigen({
      ...o,
      tablas: o.tablas
        .map((t) => ({ ...t, filas: [...t.filas].sort(porCampos('orden', 'id')) }))
        .sort(porCampos('clave', 'id')),
    }),
  )
  return {
    origenes: origenes.sort(porCampos('orden', 'clave', 'id')),
    tonos: [...doc.tonos].sort(porCampos('clave', 'id')),
    niveles: [...doc.niveles].sort(porCampos('clave', 'id')),
    tipos_cambio: [...doc.tipos_cambio].sort(porCampos('orden', 'clave', 'id')),
    monedas: [...doc.monedas].sort(porCampos('orden', 'codigo')),
  }
}

const filaDelOrigen = (o) => ({
  id: o.id,
  clave: o.clave,
  nombre: o.nombre,
  sustantivo: o.sustantivo,
  genero: o.genero,
  tipo: o.tipo,
  color: o.color,
  icono: o.icono,
  orden: o.orden,
  apibara_plataformas: o.apibara_plataformas,
  activo: o.activo,
})

// Ids y notas de la fórmula del origen, de su publicada y de su tarjeta. La versión de la demo no entra: se siembra la 1 y exportar la base
// sembrada tiene que dar el mismo archivo.
function versiones(o) {
  return {
    formula_del_origen: o.formula_del_origen,
    formula: o.formula && { id: o.formula.id, nota: o.formula.nota },
    tarjeta: o.formula && o.tarjeta ? { id: o.tarjeta.id, nota: o.tarjeta.nota } : null,
  }
}

/**
 * Los archivos de la semilla del cotizador (`archivos`: nombre en `supabase/semillas/` → contenido) y sus rutas en `[db.seed] sql_paths`, en
 * orden (`sqlPaths`: el común, cada origen y, después de él, sus tablas grandes). Falla, sin escribir nada, si un texto trae `$j$`.
 */
export function escribir(doc) {
  const conDelimitador = rutaConDelimitador(doc)
  exigir(conDelimitador === null, `un texto de la demo trae «$j$» (en ${conDelimitador})`)
  const d = ordenar(doc)
  revisarIdentidades(d)
  const archivos = new Map([['cotizador-comun.sql', sqlComun(d)]])
  const sqlPaths = ['./semillas/cotizador-comun.sql']
  for (const o of d.origenes) {
    const grandes = new Set(o.tablas.filter((t) => t.filas.length > TOPE_DE_FILAS).map((t) => t.id))
    const tablas = o.tablas.map((t) => (grandes.has(t.id) ? { ...t, filas: [] } : t))
    const nombre = archivoDelOrigen(o.clave)
    archivos.set(nombre, sqlDelOrigen({ ...o, tablas }, filaDelOrigen(o), versiones(o)))
    sqlPaths.push(`./semillas/${nombre}`)
    for (const t of o.tablas.filter((x) => grandes.has(x.id))) {
      const aparte = archivoDeLaTabla(o.clave, t.clave)
      archivos.set(aparte, sqlDeLaTablaGrande(o.clave, t))
      sqlPaths.push(`./semillas/${aparte}`)
    }
  }
  return { archivos, sqlPaths }
}

/**
 * `config.toml` con las rutas del cotizador en `[db.seed] sql_paths`, justo después de `./seed.sql`; las demás rutas y los comentarios
 * quedan donde estaban.
 */
export function conSqlPaths(toml, rutasDelCotizador) {
  const m = /^(sql_paths\s*=\s*\[)([^\]]*)(\])/m.exec(toml)
  exigir(m !== null, 'supabase/config.toml no tiene [db.seed] sql_paths')
  const otras = [...m[2].matchAll(/"([^"]+)"/g)].map((x) => x[1]).filter((r) => !esDelCotizador(r))
  const i = otras.indexOf('./seed.sql')
  exigir(i >= 0, 'supabase/config.toml: sql_paths no tiene ./seed.sql')
  const rutas = [...otras.slice(0, i + 1), ...rutasDelCotizador, ...otras.slice(i + 1)]
  const lista = `${m[1]}\n${rutas.map((r) => `  "${r}",\n`).join('')}${m[3]}`
  return toml.slice(0, m.index) + lista + toml.slice(m.index + m[0].length)
}
