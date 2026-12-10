import { z } from 'zod'
import { DESCARTES_DE_RECALCULO } from './recalculo-esquema'

// Guardar la hoja (`cotizacion_crear()`, paso 4.13-3b; y `cotizacion_guardar()`, 4.15-3): lo que vuelve, en la forma que usa la pantalla. **El mensaje de la base no se muestra**
// (puede nombrar un nodo que quien mira no ve): cada rechazo se lee de su código, su `details` y su `hint`, y la pantalla dice su propio texto. **Una sola excepción:** el
// PT409 sin `details` de `cotizacion_guardar` (`version_cambiada`), cuyo mensaje sólo nombra a una persona y cuándo cambió la cotización (`_conflicto_de_edicion`).

// Lo que la pantalla muestra de lo guardado: el número y el total. El resto del snapshot no viaja al DOM.
export type CotizacionGuardada = {
  id: string
  numero: number
  totalUsd: number | null
  // La base ya tenía ese intento: lo que vuelve es lo que se guardó la primera vez (4-21).
  repetido: boolean
  // Guardar en par: la de la segunda opción (glosario: «Cotizaciones hermanas»).
  hermana?: CotizacionGuardada
}

export type MotivoDeRechazo =
  | 'desactualizada_formula'
  | 'desactualizada_tipo_cambio'
  | 'conflicto'
  | 'recargar_hoja'
  | 'sin_formula'
  | 'sin_total'
  | 'total_fuera_de_rango'
  | 'moneda_no_soportada'
  | 'valor_descartado'
  | 'variante_oculta'
  // Guardar una cotización guardada (4.15-3): otra versión, el mismo intento con otros datos, o la cotización cambió de vehículo o de clase mientras estaba abierta.
  | 'version_cambiada'
  | 'guardado_reusado'
  | 'cotizacion_cambio'
  | 'falta_lead'
  | 'falta_vehiculo'
  // El título de la cotización (T307): sin vehículo y sin título (otra pestaña lo vació), o más largo que el tope (sólo sin la pantalla).
  | 'falta_titulo'
  | 'titulo_largo'
  // El vehículo elegido para cambiarlo (T315) ya no se puede usar: no existe, está en la papelera o quien guarda dejó de verlo.
  | 'vehiculo_sin_acceso'
  // El lead elegido para ponerlo o cambiarlo ya no existe, está en la papelera o quien guarda dejó de verlo.
  | 'lead_sin_acceso'
  // Es la final (glosario: «Final bloqueada»): no se edita hasta quitarle la final. 23514 con `hint` `final_bloqueada`.
  | 'final_bloqueada'
  | 'sin_acceso'
  | 'sesion'
  | 'transitorio'
  | 'otro'

// `perdida`: no se sabe si se guardó (un error sin SQLSTATE, o una respuesta que no se puede leer). Todo lo que trae SQLSTATE es un rechazo: la transacción se deshizo entera.
export type ResultadoDeCrear =
  | { tipo: 'guardada'; cotizacion: CotizacionGuardada }
  | { tipo: 'perdida' }
  // `mensaje`: sólo el del conflicto de versión (`version_cambiada`), que dice quién y cuándo.
  | { tipo: 'rechazo'; motivo: MotivoDeRechazo; mensaje?: string }

export type ErrorDeCrear = {
  code?: string | null
  message: string
  details?: string | null
  hint?: string | null
}

// No estricto: lo que el tipo no nombra se cae (la respuesta trae el snapshot recortado entero).
const esquemaDeGuardada = z.object({
  cotizacion: z.object({ id: z.guid(), numero: z.number().int() }),
  totales: z.object({ usd: z.number().nullable().optional() }).optional(),
  repetido: z.boolean(),
})

const TRANSITORIOS = new Set([
  'XX000',
  '57014',
  '40P01',
  '55P03',
  'PGRST000',
  'PGRST001',
  'PGRST002',
  'PGRST003',
])
const DESCARTES: ReadonlySet<string> = new Set(
  DESCARTES_DE_RECALCULO.filter((d) => d !== 'nodo_inexistente'),
)

// Los 22023 por su `details` (el código de `_motor_fallar` o de la RPC); lo que no está aquí se lee por su `hint`.
const POR_DETALLE: Readonly<Record<string, MotivoDeRechazo>> = {
  nodo_inexistente: 'recargar_hoja',
  entrada_invalida: 'recargar_hoja',
  origen_sin_formula: 'sin_formula',
  variante_sin_eleccion: 'variante_oculta',
  titulo_largo: 'titulo_largo',
  // La variante en par (glosario: «Variante en par»): la fórmula de la hoja cambió mientras se cotizaba (o un cliente viejo): recargar.
  cotizar_en_par: 'recargar_hoja',
  sin_par: 'recargar_hoja',
  variante_en_par: 'recargar_hoja',
  // Las hermanas cambiaron mientras estaban abiertas (una se purgó, el vehículo de una sola).
  no_son_hermanas: 'cotizacion_cambio',
  vehiculo_de_la_hermana: 'cotizacion_cambio',
  lead_de_la_hermana: 'cotizacion_cambio',
  ...Object.fromEntries([...DESCARTES].map((d) => [d, 'valor_descartado' as const])),
}
const DEL_TOTAL: Readonly<Record<string, MotivoDeRechazo>> = {
  total_sin_valor: 'sin_total',
  fuera_de_rango: 'total_fuera_de_rango',
}
const SIN_DETALLE: Readonly<Record<string, MotivoDeRechazo>> = {
  lead: 'falta_lead',
  vehiculo: 'falta_vehiculo',
  titulo: 'falta_titulo',
  total: 'moneda_no_soportada',
}

function motivoDe22023(details: string | null, hint: string | null): MotivoDeRechazo {
  if (hint === 'abierta') {
    return 'recargar_hoja'
  }
  if (details === null) {
    return (
      (hint !== null && Object.hasOwn(SIN_DETALLE, hint) ? SIN_DETALLE[hint] : undefined) ?? 'otro'
    )
  }
  const tabla = hint === 'total' ? DEL_TOTAL : POR_DETALLE
  return (Object.hasOwn(tabla, details) ? tabla[details] : undefined) ?? 'otro'
}

// D2 (`details` `desactualizada`, con el `hint` de lo que cambió) o el conflicto.
function motivoDePT409(details: string | null, hint: string | null): MotivoDeRechazo {
  if (details === 'desactualizada') {
    return hint === 'tipo_cambio' ? 'desactualizada_tipo_cambio' : 'desactualizada_formula'
  }
  return 'conflicto'
}

function motivoDe(error: ErrorDeCrear & { code: string }): MotivoDeRechazo {
  const details = error.details || null
  const hint = error.hint || null
  switch (error.code) {
    case 'PT409':
      return motivoDePT409(details, hint)
    case '22023':
      return motivoDe22023(details, hint)
    case '42501':
      return details === 'nodo_no_editable' ? 'recargar_hoja' : 'sin_acceso'
    case '23514':
      return hint === 'final_bloqueada' ? 'final_bloqueada' : 'otro'
    case 'PGRST301':
      return 'sesion'
    default:
      return TRANSITORIOS.has(error.code) ? 'transitorio' : 'otro'
  }
}

export function resultadoDeCrear(respuesta: {
  data: unknown
  error: ErrorDeCrear | null
}): ResultadoDeCrear {
  const { error } = respuesta
  if (error) {
    return error.code
      ? { tipo: 'rechazo', motivo: motivoDe({ ...error, code: error.code }) }
      : { tipo: 'perdida' }
  }
  const leida = esquemaDeGuardada.safeParse(respuesta.data)
  if (!leida.success) {
    return { tipo: 'perdida' }
  }
  const { cotizacion, totales, repetido } = leida.data
  return {
    tipo: 'guardada',
    cotizacion: {
      id: cotizacion.id,
      numero: cotizacion.numero,
      totalUsd: totales?.usd ?? null,
      repetido,
    },
  }
}

// Lo que la pantalla dice de cada rechazo y de lo que no llegó.
export * from './textos-del-guardado'
