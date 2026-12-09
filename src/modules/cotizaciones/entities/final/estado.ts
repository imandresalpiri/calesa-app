// El estado de una cotización (glosario: «Estado de la cotización»): lo que dice el modal del paso «Hoja» (`?panel=estado-de-la-cotizacion`). Reglas puras y sus textos;
// quién puede marcar lo decide la base (`cotizacion_marcar_final`).
import { pedidoDe } from '@/shared/lib/acciones-del-aviso'
import { puede, type Permisos } from '@/shared/lib/permisos'
import type { CotizacionDeLaHoja } from '../hoja-de-una-guardada'
import { motivoParaNoMarcar, puedeMarcarLaFinal } from './acceso'

export const TEXTOS_DEL_ESTADO = {
  titulo: 'Estado de la cotización',
  preventa:
    'Es una preventa: una cotización que todavía puede cambiar. Para hacerla final, guárdala y márcala final.',
  requisitos: 'Para hacerla final',
  vehiculo: 'Vehículo',
  cliente: 'Cliente',
  permiso: 'Permiso para marcar finales',
  listo: 'Listo',
  falta: 'Falta',
  pedido: pedidoDe('marcarla final'),
  marcar: 'Marcar final…',
  conCambios: 'Para marcarla final, guarda los cambios.',
  final: 'Es final.',
  marcadaPor: (quien: string | null, fecha: string) =>
    quien === null ? `Se marcó final el ${fecha}.` : `${quien} la marcó final el ${fecha}.`,
  vehiculoConSuLead: 'El vehículo queda con su lead.',
} as const

export type RequisitoParaSerFinal = {
  clave: 'vehiculo' | 'cliente' | 'permiso'
  cumplido: boolean
}

// Quién la marcó final y cuándo, si quien mira lo ve (la actividad, `actividad.ver`).
export type MarcaDeFinal = { por: string | null; el: string }

export type EstadoDeLaCotizacion =
  | {
      clase: 'preventa'
      requisitos: RequisitoParaSerFinal[]
      // «Marcar final…»: sólo en una guardada y con el permiso; `motivo` = por qué está apagado.
      boton: { motivo: string | null } | null
    }
  | { clase: 'final'; marca: MarcaDeFinal | null }

function requisitos(
  vehiculo: boolean,
  cliente: boolean,
  permiso: boolean,
): RequisitoParaSerFinal[] {
  return [
    { clave: 'vehiculo', cumplido: vehiculo },
    { clave: 'cliente', cumplido: cliente },
    { clave: 'permiso', cumplido: permiso },
  ]
}

// La hoja nueva: siempre una preventa y sin botón (primero se guarda).
export function estadoDeUnaNueva(
  elegido: { origenId: string; vehiculo: boolean; cliente: boolean },
  permisos: Permisos,
): EstadoDeLaCotizacion {
  return {
    clase: 'preventa',
    requisitos: requisitos(
      elegido.vehiculo,
      elegido.cliente,
      puede(permisos, 'cotizaciones.final.gestionar', elegido.origenId),
    ),
    boton: null,
  }
}

export function estadoDeUnaGuardada(
  cotizacion: Pick<CotizacionDeLaHoja, 'clase' | 'origenId' | 'vehiculoId' | 'leadId'>,
  permisos: Permisos,
  puedeGuardar: boolean,
  marca: MarcaDeFinal | null,
): EstadoDeLaCotizacion {
  if (cotizacion.clase === 'final') {
    return { clase: 'final', marca }
  }
  const permiso = puedeMarcarLaFinal(cotizacion, permisos)
  return {
    clase: 'preventa',
    requisitos: requisitos(cotizacion.vehiculoId !== null, cotizacion.leadId !== null, permiso),
    boton: permiso ? { motivo: motivoParaNoMarcar(cotizacion, puedeGuardar) } : null,
  }
}

// Con cambios sin guardar no se marca: se marcaría lo de antes. Lo que le falta a la cotización va primero.
export function motivoDelBotonDeMarcar(motivo: string | null, hayCambios: boolean): string | null {
  return motivo ?? (hayCambios ? TEXTOS_DEL_ESTADO.conCambios : null)
}
