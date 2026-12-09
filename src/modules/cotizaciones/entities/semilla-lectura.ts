import { readFileSync } from 'node:fs'
import type { Formula, ModoDeCambio } from './formula'
import { evaluar, type Resultado } from './motor'
import { esquemaEntrada } from './motor-entrada'
import { validarFormula } from './validar'

// Lo que comparten las pruebas de la semilla del cotizador (`semilla.test.ts` y `semilla-cifras.test.ts`): leer los archivos sembrados
// (`supabase/semillas/cotizador-*.sql`, los que genera `pnpm semilla:cotizador` de la demo: uno por origen y el común con los tipos de cambio,
// los colores y los niveles) y los juegos, y evaluar una fórmula sembrada con los tipos de cambio sembrados.
// Sólo lo usan pruebas (también `cabecera-de-la-hoja.test.ts`: un diseño viejo se ve igual).

export const leer = (ruta: string) => readFileSync(new URL(ruta, import.meta.url), 'utf8')
export const juegoFormulas = (
  JSON.parse(leer('./casos-de-formula.json')) as {
    casos: { nombre: string; definicion: unknown; params: Record<string, unknown> }[]
  }
).casos
export const juegoDisenos = JSON.parse(leer('./casos-de-diseno.json')) as {
  formulas: Record<string, { definicion: unknown; params: Record<string, unknown> }>
  casos: { nombre: string; valida: boolean; diseno: unknown }[]
}

export const SEMILLAS = {
  subasta_usa: '../../../../supabase/semillas/cotizador-subasta-usa.sql',
  planilla_usa: '../../../../supabase/semillas/cotizador-planilla-usa.sql',
  oficina: '../../../../supabase/semillas/cotizador-oficina.sql',
} as const
export type Clave = keyof typeof SEMILLAS
const COMUN = '../../../../supabase/semillas/cotizador-comun.sql'

// El JSON de `v_<x> := $j$…$j$;` de un archivo sembrado.
function bloqueDe(ruta: string, variable: string): unknown {
  const m = new RegExp(String.raw`${variable} := \$j\$([\s\S]*?)\$j\$;`).exec(leer(ruta))
  if (m?.[1] === undefined) throw new Error(`${ruta}: no hay «${variable}»`)
  return JSON.parse(m[1])
}

// `v_def`, `v_params` y `v_diseno` de una semilla.
export function sembrada(clave: Clave) {
  const bloque = (variable: string) => bloqueDe(SEMILLAS[clave], variable)
  return {
    definicion: bloque('v_def') as {
      nodos: { id: string; tipo: string; clave?: string }[]
      grupos?: { tono: string }[]
    },
    params: bloque('v_params') as Record<string, unknown>,
    diseno: bloque('v_diseno') as {
      cabecera: {
        modos: { clave: string; buckets: { bucket: string; nodo: string }[]; total_en: string }[]
      }
      secciones: { id: string }[]
    },
  }
}

// La plantilla de la tarjeta de una semilla (`v_tarjeta`): forma 2 en las de USA, forma 1 en oficina.
export function plantillaDeLaSemilla(clave: Clave): unknown {
  return bloqueDe(SEMILLAS[clave], 'v_tarjeta')
}

// La forma 1 de cada semilla: las de USA, del fixture (`plantilla/plantillas-v1-de-las-semillas.json`: su semilla ya es forma 2); la de oficina, la sembrada.
export function plantillaV1DeLaSemilla(clave: Clave): unknown {
  const fixture = JSON.parse(leer('./plantilla/plantillas-v1-de-las-semillas.json')) as Partial<
    Record<Clave, unknown>
  >
  return fixture[clave] ?? plantillaDeLaSemilla(clave)
}

// Los tipos de cambio del archivo común (`v_tipos_cambio`), por clave: su valor, si es el por defecto y si va en la barra.
export function tiposDeCambio(): Record<
  string,
  { valor: number; defecto: boolean; barra: boolean }
> {
  const filas = bloqueDe(COMUN, 'v_tipos_cambio') as {
    clave: string
    valor: number
    es_default: boolean
    en_la_barra: boolean
  }[]
  return Object.fromEntries(
    filas.map((t) => [t.clave, { valor: t.valor, defecto: t.es_default, barra: t.en_la_barra }]),
  )
}

// Lo que valida un diseño sembrado, como la base al publicarlo: los niveles (los retirados también; sin «todos», que siempre existe) y los
// colores del archivo común.
const niveles = bloqueDe(COMUN, 'v_niveles') as { clave: string; retirado: boolean }[]
export const CONTEXTO = {
  niveles: niveles.filter((n) => n.clave !== 'todos').map((n) => n.clave),
  retirados: niveles.filter((n) => n.retirado).map((n) => n.clave),
  tonos: (bloqueDe(COMUN, 'v_tonos') as { clave: string }[]).map((t) => t.clave),
}

export function formulaDe(clave: Clave): Formula {
  const s = sembrada(clave)
  const r = validarFormula(s.definicion, s.params)
  if (!r.ok) throw new Error(`${clave}: ${r.error.mensaje}`)
  return r.formula
}

export type Entrada = {
  inputs?: Record<string, number>
  banderas?: Record<string, boolean>
  overrides?: Record<string, number>
  variante?: string
  vehiculo?: Record<string, number | string>
}

export function calcular(clave: Clave, e: Entrada, modo?: string): Resultado {
  const f = formulaDe(clave)
  const tc = Object.fromEntries(Object.entries(tiposDeCambio()).map(([k, v]) => [k, v.valor]))
  const entrada = esquemaEntrada.parse({
    inputs: e.inputs ?? {},
    banderas: e.banderas ?? {},
    tipos_cambio: tc,
    vehiculo: e.vehiculo ?? {},
    tablas: {},
    overrides: e.overrides ?? {},
    ...(e.variante === undefined ? {} : { variante: e.variante }),
  })
  const m = sembrada(clave).diseno.cabecera.modos.find((x) => x.clave === modo)
  const elModo: ModoDeCambio | undefined = m && {
    buckets: Object.fromEntries(m.buckets.map((b) => [b.bucket, b.nodo])),
    total_en: m.total_en,
  }
  return evaluar(f, entrada, elModo)
}
