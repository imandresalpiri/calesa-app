// La ayuda al cotizar repuestos de la demo, con la sesión del dueño y las mismas
// tablas y RPC que Repuestos › Configuración › Cotizador: la configuración inicial si no hay ninguna, los tramos de logística en USD si no hay
// activos, las cajas USD que falten y las dos tablas de ayuda de la empresa (ids fijos: un `PT409` es que ya estaban). Sin USD activa, nada.
import { idDeDemo } from './datos-de-demo.mjs'

export const MONEDA_DE_LA_AYUDA = 'USD'

export const CONFIGURACION_INICIAL = { factor_importado: 1.15, recargo_local: 0, redondeo: 1 }

// `[desde, hasta)`, como los entiende `trg_tramo_sin_solape`: cada tramo empieza donde termina el anterior. Por encima de 6001 no hay sugerencia.
export const TRAMOS_DE_DEMO = /** @type {Array<[number, number, number]>} */ ([
  [0, 101, 30],
  [101, 301, 40],
  [301, 501, 70],
  [501, 701, 80],
  [701, 1001, 100],
  [1001, 2001, 200],
  [2001, 3001, 300],
  [3001, 4001, 400],
  [4001, 5001, 500],
  [5001, 6001, 600],
]).map(([costoMin, costoMax, monto]) => ({ costoMin, costoMax, monto }))

export const CAJAS_DE_DEMO = [20, 40, 50, 60, 100, 150, 200]

/** @type {Array<[string, number]>} */
const PRECIO_DE_REPUESTO_EN_CAJA = [
  ['Parachoque del./tras.', 150],
  ['Fender LH/RH', 100],
  ['Aro aluminio 18', 100],
  ['Buchera de fender LH/RH', 40],
  ['Capot', 200],
  ['Maletero', 200],
  ['Cubierta interior de comp. tras.', 150],
  ['Compuerta trasera', 200],
  ['Protector superior de comp. tras.', 100],
  ['Parachoque trasero LH/RH', 40],
  ['Moldura trasera carrocería LH/RH', 40],
  ['Puerta LH/RH', 150],
  ['Cromado de cubierta inf. parach.', 100],
  ['Rejilla de radiador', 100],
  ['Esquinero de parachoque tras. LH/RH', 40],
  ['Cuadro tras. LH/RH', 100],
  ['Moldura de rueda cuadro tras. LH/RH', 50],
  ['Moldura de parachoque tras. LH/RH', 50],
  ['Zócalo LH/RH', 150],
  ['Parachoque trasero parte central', 100],
  ['Lata externa de puerta trasera', 150],
  ['Molde entre rejilla y parachoque', 50],
]

// Las dos tablas, como las recibe `repuestos_cotizador_ayuda_guardar` (montos como texto decimal; `hasta`, sólo en un rango).
export function tablasDeAyudaDeDemo() {
  return [
    {
      id: idDeDemo('ayuda-de-repuestos', 1),
      titulo: 'Precio de repuesto en caja',
      filas: PRECIO_DE_REPUESTO_EN_CAJA.map(([texto, monto]) => ({
        texto,
        monto: String(monto),
        hasta: null,
      })),
    },
    {
      id: idDeDemo('ayuda-de-repuestos', 2),
      titulo: 'Chaperío',
      filas: [{ texto: 'Chaperío', monto: '900', hasta: '2500' }],
    },
  ]
}

// La línea del resumen de `sembrar.mjs` (va en `avisos`).
export function resumenDeLaAyuda(c) {
  if (c.sinMoneda)
    return `ayuda al cotizar repuestos: no se siembra (${MONEDA_DE_LA_AYUDA} no está activa)`
  const partes = [
    `tablas de ayuda: ${String(c.tablas)} nuevas, ${String(c.yaEstaban)} ya estaban`,
    `tramos ${MONEDA_DE_LA_AYUDA}: ${c.tramos ? `${String(c.tramos)} nuevos` : 'ya había'}`,
    `cajas ${MONEDA_DE_LA_AYUDA} nuevas: ${String(c.cajas)}`,
  ]
  if (c.configuracion) partes.push('configuración inicial (factor 1,15)')
  return `ayuda al cotizar repuestos: ${partes.join('; ')}`
}

function exigir({ data, error }, que) {
  if (error) throw new Error(`no se pudo ${que}: ${error.message}`)
  return data
}

async function sembrarConfiguracion(c, dueno, cuenta) {
  const hay = exigir(
    await c.from('repuestos_cotizador_config').select('id').limit(1),
    'leer la configuración',
  )
  if (hay.length) return
  exigir(
    await c
      .from('repuestos_cotizador_config')
      .insert({ ...CONFIGURACION_INICIAL, creado_por: dueno.id }),
    'publicar la configuración inicial',
  )
  cuenta.configuracion = true
}

async function sembrarTramos(c, cuenta) {
  const activos = exigir(
    await c
      .from('repuestos_tramos_logistica')
      .select('id')
      .eq('moneda', MONEDA_DE_LA_AYUDA)
      .eq('activo', true)
      .limit(1),
    'leer los tramos',
  )
  if (activos.length) return
  const filas = TRAMOS_DE_DEMO.map((t) => ({
    moneda: MONEDA_DE_LA_AYUDA,
    costo_min: t.costoMin,
    costo_max: t.costoMax,
    monto: t.monto,
    activo: true,
  }))
  exigir(await c.from('repuestos_tramos_logistica').insert(filas), 'crear los tramos')
  cuenta.tramos = filas.length
}

// Únicas por `(moneda, monto)`, activas o no: sólo se crean las que no están.
async function sembrarCajas(c, cuenta) {
  const previas = exigir(
    await c
      .from('repuestos_cajas')
      .select('monto')
      .eq('moneda', MONEDA_DE_LA_AYUDA)
      .in('monto', CAJAS_DE_DEMO)
      .limit(CAJAS_DE_DEMO.length),
    'leer las cajas',
  ).map((f) => Number(f.monto))
  const faltan = CAJAS_DE_DEMO.filter((m) => !previas.includes(m))
  if (!faltan.length) return
  const filas = faltan.map((monto) => ({ moneda: MONEDA_DE_LA_AYUDA, monto, activa: true }))
  exigir(await c.from('repuestos_cajas').insert(filas), 'crear las cajas')
  cuenta.cajas = filas.length
}

async function sembrarTablas(c, cuenta, r) {
  for (const t of tablasDeAyudaDeDemo()) {
    const { error } = await c.rpc('repuestos_cotizador_ayuda_guardar', {
      p_id: t.id,
      p_moneda: MONEDA_DE_LA_AYUDA,
      p_titulo: t.titulo,
      p_activa: true,
      p_filas: t.filas,
      p_actualizado_en_esperado: null,
    })
    // `PT409`: ese id ya está; `23505`: ya hay una tabla con ese título en USD. En los dos casos la demo ya la tiene.
    if (!error) cuenta.tablas++
    else if (error.code === 'PT409' || error.code === '23505') cuenta.yaEstaban++
    else r.fallos.push(`tabla de ayuda «${t.titulo}»: ${error.message}`)
  }
}

export async function sembrarAyudaDeRepuestos({ dueno, r }) {
  const c = dueno.cliente
  const cuenta = {
    sinMoneda: false,
    configuracion: false,
    tramos: 0,
    cajas: 0,
    tablas: 0,
    yaEstaban: 0,
  }
  try {
    const moneda = exigir(
      await c
        .from('monedas')
        .select('codigo')
        .eq('codigo', MONEDA_DE_LA_AYUDA)
        .eq('activa', true)
        .limit(1),
      'leer las monedas',
    )
    if (!moneda.length) cuenta.sinMoneda = true
    else {
      await sembrarConfiguracion(c, dueno, cuenta)
      await sembrarTramos(c, cuenta)
      await sembrarCajas(c, cuenta)
      await sembrarTablas(c, cuenta, r)
    }
    r.avisos.push(resumenDeLaAyuda(cuenta))
  } catch (e) {
    r.fallos.push(`ayuda al cotizar repuestos: ${e instanceof Error ? e.message : String(e)}`)
  }
}
