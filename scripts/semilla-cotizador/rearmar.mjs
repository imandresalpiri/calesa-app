// El camino inverso de `escribir.mjs`: de los archivos de la semilla del cotizador al `doc` que los generó. Lo usa la prueba de punto fijo
// (`semilla-cotizador.test.ts`: rearmar y volver a escribir da los mismos bytes, o alguien editó la semilla a mano). Puro.
import { analizar } from './json.mjs'

/** El JSON del bloque `v_<x> := $j$…$j$;` de un archivo, o `undefined` si no está. */
export function bloqueDe(sql, variable) {
  const m = new RegExp(String.raw`  ${variable} := \$j\$([\s\S]*?)\$j\$;`).exec(sql)
  return m?.[1] === undefined ? undefined : analizar(m[1])
}

const exigido = (sql, variable, archivo) => {
  const v = bloqueDe(sql, variable)
  if (v === undefined) throw new Error(`${archivo}: no hay «${variable}»`)
  return v
}

function origenDe(sql, archivo, filasAparte) {
  const fila = exigido(sql, 'v_fila_del_origen', archivo)
  const v = bloqueDe(sql, 'v_versiones')
  const tablas = exigido(sql, 'v_tablas', archivo).map((t) =>
    filasAparte.has(t.id) ? { ...t, filas: filasAparte.get(t.id) } : t,
  )
  return {
    ...fila,
    formula_del_origen: v?.formula_del_origen ?? null,
    formula: v?.formula
      ? {
          ...v.formula,
          definicion: exigido(sql, 'v_def', archivo),
          params: exigido(sql, 'v_params', archivo),
          diseno: exigido(sql, 'v_diseno', archivo),
        }
      : null,
    tarjeta: v?.tarjeta ? { ...v.tarjeta, definicion: exigido(sql, 'v_tarjeta', archivo) } : null,
    tablas,
  }
}

/** `archivos`: nombre en `supabase/semillas/` → contenido, sólo los `cotizador-*.sql`. */
export function rearmar(archivos) {
  const filasAparte = new Map()
  for (const [nombre, sql] of archivos) {
    if (!/-tabla-/.test(nombre)) continue
    const id = /v_tabla uuid := '([^']+)'/.exec(sql)?.[1]
    if (id === undefined) throw new Error(`${nombre}: no hay «v_tabla»`)
    filasAparte.set(id, exigido(sql, 'v_filas', nombre))
  }
  const comun = archivos.get('cotizador-comun.sql')
  if (comun === undefined) throw new Error('falta cotizador-comun.sql')
  return {
    origenes: [...archivos]
      .filter(([n]) => n !== 'cotizador-comun.sql' && !/-tabla-/.test(n))
      .map(([n, sql]) => origenDe(sql, n, filasAparte)),
    tonos: exigido(comun, 'v_tonos', 'cotizador-comun.sql'),
    niveles: exigido(comun, 'v_niveles', 'cotizador-comun.sql'),
    tipos_cambio: exigido(comun, 'v_tipos_cambio', 'cotizador-comun.sql'),
    monedas: exigido(comun, 'v_monedas', 'cotizador-comun.sql'),
  }
}
