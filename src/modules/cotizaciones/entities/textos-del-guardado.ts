import type { Envio } from '@/shared/lib/enviar-accion'
import { MENSAJE_SESION_VENCIDA } from '@/shared/lib/errores'
import type { MotivoDeRechazo } from './guardado'

// Lo que la pantalla dice de lo que volvió de guardar (`guardado.ts`): su texto propio y la salida que lo acompaña.

// La salida que acompaña al texto: `d2` son las dos de la hoja desactualizada; `recargar` reabre la hoja (lo tipeado vuelve con el borrador); `reintentar`, otro guardado;
// `ingresar`, la sesión; `elegir_lead` y `elegir_vehiculo`, el panel de lo que la regla del rol ahora pide (o, en una guardada, el de elegir otro vehículo); `elegir_titulo`,
// el campo del título. Nula: un botón que no
// arregla nada no se ofrece.
export type SalidaDelAviso =
  | 'd2'
  | 'recargar'
  | 'reintentar'
  | 'ingresar'
  | 'elegir_lead'
  | 'elegir_vehiculo'
  | 'elegir_titulo'
  | null
// `campo`: el rechazo es de un campo que se dibuja fuera de la hoja (el título, en el panel del vehículo), que lo repite debajo.
export type TextoDelAviso = { texto: string; salida: SalidaDelAviso; campo?: 'titulo' }

const RECARGAR_HOJA = 'Esta hoja ya no se puede guardar: recárgala. Lo que escribiste vuelve.'
const NO_SE_PUDO = 'No se pudo guardar. Vuelve a intentar en un momento.'
export const VALOR_DESCARTADO =
  'Hay un valor que esta hoja no acepta: restablece la celda con aviso.'
export const FALTA_EL_LEAD = 'Para guardar, elige el cliente en «Cliente».'
export const FALTA_EL_VEHICULO = 'Para guardar, elige el vehículo en «Vehículo».'
export const FALTA_EL_TITULO = 'Escribe el título de la cotización.'
export const TITULO_LARGO = 'El título tiene como máximo 120 caracteres.'
const AL_RECARGAR = 'Al recargar se abre esa versión; lo que escribiste no vuelve.'
export const FINAL_BLOQUEADA = 'Es la final: quítale la final para editarla.'
export const LEAD_SIN_ACCESO =
  'No se puede usar ese cliente: ya no existe, está en la papelera o ya no tienes acceso.'
export const VEHICULO_SIN_ACCESO =
  'No se puede usar ese vehículo: ya no existe, está en la papelera o ya no tienes acceso.'

// Exhaustivo: un motivo nuevo sin su texto no compila.
const TEXTOS: Readonly<Record<MotivoDeRechazo, TextoDelAviso>> = {
  desactualizada_formula: {
    texto: 'Se publicó una versión nueva de la fórmula mientras cotizabas.',
    salida: 'd2',
  },
  desactualizada_tipo_cambio: {
    texto: 'Cambió un tipo de cambio de la hoja mientras cotizabas.',
    salida: 'd2',
  },
  conflicto: {
    texto: 'La hoja cambió mientras guardabas. Vuelve a intentar.',
    salida: 'reintentar',
  },
  recargar_hoja: { texto: RECARGAR_HOJA, salida: 'recargar' },
  sin_formula: { texto: 'Este origen ya no tiene una fórmula publicada.', salida: 'recargar' },
  sin_total: {
    texto: 'No se puede guardar sin total: completa las celdas con aviso.',
    salida: null,
  },
  total_fuera_de_rango: { texto: 'El total no cabe: revisa los montos de la hoja.', salida: null },
  moneda_no_soportada: {
    texto:
      'El cotizador no calcula en la moneda de la empresa. Avisa a quien administra el sistema.',
    salida: null,
  },
  valor_descartado: { texto: VALOR_DESCARTADO, salida: null },
  variante_oculta: {
    texto: 'La hoja necesita una opción que no puedes ver. Avisa a quien configura el cotizador.',
    salida: null,
  },
  // El texto de la base lo pone `textoDelRechazo()` (lleva a la persona y la hora).
  version_cambiada: { texto: `Esta cotización cambió. ${AL_RECARGAR}`, salida: 'recargar' },
  guardado_reusado: {
    texto: 'Este guardado ya se hizo con otros datos. Recarga la cotización.',
    salida: 'recargar',
  },
  cotizacion_cambio: {
    texto: 'Esta cotización cambió mientras la tenías abierta: recárgala.',
    salida: 'recargar',
  },
  // La regla cambió con la hoja abierta (`cotizacion_crear` pide lo que la hoja ya no pedía): elegirlo cambia la URL y la página vuelve con los permisos al día.
  falta_lead: {
    texto: 'Tu rol ahora pide el cliente para guardar en este origen.',
    salida: 'elegir_lead',
  },
  falta_vehiculo: {
    texto: 'Tu rol ahora pide el vehículo para guardar en este origen.',
    salida: 'elegir_vehiculo',
  },
  falta_titulo: { texto: FALTA_EL_TITULO, salida: 'elegir_titulo', campo: 'titulo' },
  titulo_largo: { texto: TITULO_LARGO, salida: null, campo: 'titulo' },
  // Con la hoja cambiando el vehículo, el 42501 sin detalle se lee como del vehículo nuevo (`resultadoDeGuardar`): elegir otro es la salida.
  vehiculo_sin_acceso: {
    texto: VEHICULO_SIN_ACCESO,
    salida: 'elegir_vehiculo',
  },
  lead_sin_acceso: { texto: LEAD_SIN_ACCESO, salida: 'elegir_lead' },
  // Guardar no la desbloquea: la salida es quitarle la final, que no es de la hoja. Sin botón.
  final_bloqueada: { texto: FINAL_BLOQUEADA, salida: null },
  // Los seis orígenes del 42501 sin detalle (sin permiso, la cuenta bloqueada, el lead, el vehículo, el id ajeno, la propia action) dicen lo mismo: no confirman qué existe.
  sin_acceso: {
    texto:
      'No pudimos guardar: ya no tienes acceso a lo que estás cotizando. Recarga la hoja; si sigue igual, pídeselo a quien administra los roles.',
    salida: 'recargar',
  },
  sesion: { texto: MENSAJE_SESION_VENCIDA, salida: 'ingresar' },
  transitorio: { texto: NO_SE_PUDO, salida: 'reintentar' },
  otro: {
    texto: 'No se pudo guardar esta hoja. Avisa a quien administra el sistema.',
    salida: null,
  },
}

// `mensaje` sólo cuenta en el conflicto de versión: ahí es el texto de la base («<Nombre> cambió esta cotización <hace…>.»), al que se suma la línea propia.
export function textoDelRechazo(motivo: MotivoDeRechazo, mensaje?: string): TextoDelAviso {
  if (motivo === 'version_cambiada' && mensaje) {
    return { texto: `${mensaje} ${AL_RECARGAR}`, salida: 'recargar' }
  }
  return TEXTOS[motivo]
}

// Lo que no es una respuesta de la action: no llegó (`sinRed`), la entrada no pasó el esquema (`validacion`) o el `serverError` (la sesión vencida antes de correr, o lo que
// la action lanzó). `enviarAccion()` no marca cuál es cuál: **la validación y el `serverError` se distinguen sólo por `error.codigo`** (ningún camino de `safe-action.ts` da
// `validacion`).
export function textoDelFallo(envio: Extract<Envio<unknown>, { ok: false }>): TextoDelAviso {
  if ('sinRed' in envio) {
    return {
      texto: 'No pudimos llegar al servidor. Se vuelve a mandar solo cuando vuelva la conexión.',
      salida: 'reintentar',
    }
  }
  if (envio.error.codigo === 'validacion') {
    return {
      texto: 'No se pudo guardar: la hoja mandó algo que no esperábamos. Recárgala.',
      salida: 'recargar',
    }
  }
  if (envio.error.codigo === 'no_autenticado') {
    return { texto: MENSAJE_SESION_VENCIDA, salida: 'ingresar' }
  }
  return { texto: NO_SE_PUDO, salida: 'reintentar' }
}
