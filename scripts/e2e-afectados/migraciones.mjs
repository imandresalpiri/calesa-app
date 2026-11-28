// Los specs de lo que una migración crea o redefine (`e2e-afectados.mjs`, clase «migración»): el elector sólo mira `src/`, y una migración
// cambia la base bajo cualquier pantalla (`_diseno_en_rejilla` rompió `planilla-guardar`, que lee `formulas.diseno`). Puro; se prueba en
// `e2e-afectados-migraciones.test.ts`.
import { basename } from 'node:path'

import { claveDe, specsQueNombran } from '../e2e-dirigidos.mjs'

// Un nombre que dicen más módulos que éstos no sirve para dar con el módulo de una migración.
export const MODULOS_QUE_LO_DICEN = 3

export const esMigracion = (a) =>
  /^supabase\/migrations\/.+\.sql$/.test(a) && !/_base\.sql$/.test(a)

const NOMBRE = String.raw`(?:public\.|"public"\.)?"?([a-z_][\w]*)"?(?![\w.])`
const FUNCIONES = new RegExp(
  String.raw`\b(?:create(?:\s+or\s+replace)?|drop|alter)\s+(?:function|procedure)\s+(?:if\s+exists\s+)?${NOMBRE}`,
  'gi',
)
// Una tabla o vista que crea, cambia o toca con datos (`update`, `insert`, `delete`: los datos de catálogo y los que se reescriben), o
// aquella sobre la que crea un índice, un trigger o una policy.
const TABLAS = [
  String.raw`\b(?:create|alter|drop)\s+(?:or\s+replace\s+)?(?:materialized\s+)?(?:table|view)\s+(?:if\s+(?:not\s+)?exists\s+)?(?:only\s+)?${NOMBRE}`,
  String.raw`\b(?:create|drop)\s+(?:unique\s+)?(?:index|trigger|policy)\b[^;]*?\bon\s+(?:only\s+)?${NOMBRE}`,
  String.raw`\binsert\s+into\s+${NOMBRE}`,
  String.raw`\bdelete\s+from\s+(?:only\s+)?${NOMBRE}`,
  String.raw`(?<![\w.])update\s+(?:only\s+)?${NOMBRE}\s+(?:as\s+\w+\s+)?set\b`,
].map((p) => new RegExp(p, 'gi'))

const sinComentarios = (sql) => sql.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/--[^\n]*/g, '')

/** Las funciones y las tablas que crea, redefine o toca una migración (en `public` o sin esquema; los de `auth.`, `storage.`… no). */
export function nombresDeLaMigracion(sql) {
  const limpio = sinComentarios(sql)
  const funciones = new Set([...limpio.matchAll(FUNCIONES)].map((m) => (m[1] ?? '').toLowerCase()))
  const tablas = new Set(
    TABLAS.flatMap((p) => [...limpio.matchAll(p)].map((m) => (m[1] ?? '').toLowerCase())),
  )
  return { funciones, tablas }
}

const escapar = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/**
 * Cómo nombra un archivo una función o una tabla: un nombre con guion bajo (`validar_diseno`) como palabra entera; uno sin él (`formulas`,
 * `leads`) sólo como `public.formulas` o entre comillas, porque suelto es una palabra del español.
 */
export const patronDelNombre = (nombre) =>
  nombre.includes('_')
    ? new RegExp(String.raw`(?<![\w])${escapar(nombre)}(?![\w])`)
    : new RegExp(String.raw`(?:public\.|['"\x60])${escapar(nombre)}(?![\w])`)

// Lo genérico de un nombre de función no dice de qué se trata.
const GENERICAS = new Set('public jsonb text uuid boolean integer numeric trigger tabla'.split(' '))

/** Las palabras de un nombre (`_diseno_en_rejilla` → diseno, rejilla): lo que pesa el spec de la pantalla que más las menciona. */
export const palabrasDelNombre = (nombre) =>
  nombre.split('_').filter((p) => p.length >= 5 && !GENERICAS.has(p))

// El plural al singular, para los nombres de un spec (`configuracion-cotizacion-…` es del módulo `cotizaciones`).
const singular = (m) =>
  /(?:ones|enes|ores)$/.test(m) ? m.slice(0, -2) : m.endsWith('s') ? m.slice(0, -1) : m

/** Los specs de un módulo o de una ruta (`prefijo` de `claveDe`): los que `e2e-dirigidos` lleva y los que lo llevan en su nombre. */
export function specsDelModulo(clave, specs, leer) {
  const nombres = new Set([clave.prefijo, singular(clave.prefijo)])
  const delNombre = specs.filter((s) =>
    basename(s, '.spec.ts')
      .split('-')
      .some((parte) => nombres.has(parte)),
  )
  return [...new Set([...specsQueNombran(clave, specs, leer), ...delNombre])]
}

/**
 * Lo que cada migración nueva o cambiada lleva a los specs. `fuentes`: los archivos de `src/`; `specsQue(patron)`: los specs (y los que
 * importan un ayudante) cuyo texto lo cumple.
 *
 * @returns {{ archivo: string, nombres: string[], delNombre: { nombre: string, specs: string[] }[],
 *   delModulo: { modulo: string, specs: string[] }[], palabras: string[], sinNombres: boolean }[]}
 */
export function migracionesDelDiff({ archivos, specs, fuentes, leer, specsQue }) {
  const resultado = []
  for (const archivo of archivos.filter(esMigracion)) {
    const sql = leer(archivo)
    if (sql === null) continue // una migración borrada (aplastada) no deja nada que probar
    const { funciones, tablas } = nombresDeLaMigracion(sql)
    const nombres = [...funciones, ...tablas].sort()
    const delNombre = []
    const modulos = new Map() // prefijo → clave
    for (const nombre of nombres) {
      const patron = patronDelNombre(nombre)
      const llega = specsQue(patron)
      if (llega.length > 0) delNombre.push({ nombre, specs: llega })
      // Un nombre que dicen muchos módulos (`permisos`, `mi_sesion`) no dice de cuál es.
      const deEste = new Map()
      for (const fuente of fuentes) {
        const clave = claveDe(fuente)
        if (clave && !deEste.has(clave.prefijo) && patron.test(leer(fuente) ?? ''))
          deEste.set(clave.prefijo, clave)
      }
      if (deEste.size <= MODULOS_QUE_LO_DICEN) for (const [p, c] of deEste) modulos.set(p, c)
    }
    // Una migración `<fecha>_<módulo>_…` nombra su módulo en el archivo.
    const delArchivo = /^\d+_([a-z]+)_/.exec(basename(archivo))?.[1]
    const deSuNombre = fuentes.map(claveDe).find((c) => c?.prefijo === delArchivo)
    if (deSuNombre) modulos.set(deSuNombre.prefijo, deSuNombre)
    const delModulo = [...modulos.values()]
      .map((clave) => ({ modulo: clave.prefijo, specs: specsDelModulo(clave, specs, leer) }))
      .filter((m) => m.specs.length > 0)
    resultado.push({
      archivo,
      nombres,
      delNombre,
      delModulo,
      palabras: [...new Set(nombres.flatMap(palabrasDelNombre))],
      sinNombres: delNombre.length === 0 && delModulo.length === 0,
    })
  }
  return resultado
}
