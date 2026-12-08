// El «+» de «Compartir la cotización» (`docs/UX.md` › «Cotización: compartir»): cotiza encima de la cotización que se comparte y abre la nueva. Lo que el panel sabe
// de la cadena (`encimaParaCompartir()`, de la hoja que la ruta ya leyó: sin lecturas nuevas), si el «+» se dibuja y por qué va apagado (`estadoDelMas()`) y lo que dice
// cuando la base no la creó (`textoDelMas()`). Puro.
import { z } from 'zod'
import { encimaEnParDe } from '../../hermana'
import type { CadenaDeLaCotizacion } from '../../hoja-de-una-guardada'
import { CON_CAMBIOS, textoDeEncima, type ResultadoDeEncima } from '../../resultado-de-encima'
import { MOTIVO_SIN_RED } from './motivos-del-boton'

const esquemaDelPar = z.object({
  anteriores: z.tuple([z.guid(), z.guid()]),
  cual: z.union([z.literal(0), z.literal(1)]),
})

// `crear`: quien mira puede (`puede_cotizar_encima`), con el par si es una hermana (`encimaEnParDe()`); `abrir`: ya hay una versión nueva viva que quien mira ve;
// `oculta`: la hay y no la ve; `sin_permiso`: no puede (sin `cotizaciones.crear` en el origen, sin ver el lead o el vehículo, o el origen sin publicada).
export const esquemaDeLaEncima = z.discriminatedUnion('tipo', [
  z.object({ tipo: z.literal('crear'), enPar: esquemaDelPar.nullable() }),
  z.object({ tipo: z.literal('abrir'), id: z.guid() }),
  z.object({ tipo: z.literal('oculta') }),
  z.object({ tipo: z.literal('sin_permiso') }),
])
export type EncimaParaCompartir = z.infer<typeof esquemaDeLaEncima>

export const NOMBRE_DEL_MAS = 'Crear nueva cotización encima de esta'
export const MOTIVO_SIN_PERMISO_DE_ENCIMA = 'No puedes cotizar encima de esta cotización.'
export const MOTIVO_ENCIMA_OCULTA = 'Esta cotización ya tiene una versión nueva que no puedes ver.'
export const NO_DISPONIBLE_PARA_ENCIMA = 'Esta cotización ya no está disponible.'

type HojaParaLaEncima = Parameters<typeof encimaEnParDe>[0] & {
  cadena: Pick<CadenaDeLaCotizacion, 'encima' | 'puedeCotizarEncima'>
}

// Con una versión nueva visible, el «+» la abre aunque quien mira no pueda cotizar: abrirla es verla, y la base ya dijo que la ve.
export function encimaParaCompartir(hoja: HojaParaLaEncima): EncimaParaCompartir {
  const { encima, puedeCotizarEncima } = hoja.cadena
  if (encima !== null) {
    return 'oculta' in encima ? { tipo: 'oculta' } : { tipo: 'abrir', id: encima.id }
  }
  return puedeCotizarEncima
    ? { tipo: 'crear', enPar: encimaEnParDe(hoja) }
    : { tipo: 'sin_permiso' }
}

// Si el «+» se dibuja y, apagado, por qué. No se dibuja en el Modo Live ni sin cotización (el vehículo sin ninguna, o los datos que no llegaron: así no cambia el pie).
// El motivo, en orden: lo que no cambia (la versión oculta, el permiso) antes que lo pasajero (la red, los cambios sin guardar, que también esperan para abrir la que ya hay).
export function estadoDelMas({
  encima,
  live,
  enLinea,
  hayCambios,
}: {
  encima: EncimaParaCompartir | null | undefined
  live: boolean
  enLinea: boolean
  hayCambios: boolean
}): { dibujar: boolean; motivo: string | null } {
  if (live || encima === null || encima === undefined) {
    return { dibujar: false, motivo: null }
  }
  if (encima.tipo === 'oculta') {
    return { dibujar: true, motivo: MOTIVO_ENCIMA_OCULTA }
  }
  if (encima.tipo === 'sin_permiso') {
    return { dibujar: true, motivo: MOTIVO_SIN_PERMISO_DE_ENCIMA }
  }
  if (!enLinea) {
    return { dibujar: true, motivo: MOTIVO_SIN_RED }
  }
  return { dibujar: true, motivo: hayCambios ? CON_CAMBIOS : null }
}

// El `title` del «+»: su nombre y, apagado, su motivo (el nombre accesible es siempre el nombre solo).
export const tituloDelMas = (motivo: string | null): string =>
  motivo === null ? NOMBRE_DEL_MAS : `${NOMBRE_DEL_MAS}. ${motivo}`

// Lo que dice el renglón del «+» cuando la base no la creó; el panel no sabe de «Recargar», así que la que se fue a la papelera o dejó de verse lo dice así.
export function textoDelMas(resultado: ResultadoDeEncima): string | null {
  return resultado.tipo === 'sin_acceso' ? NO_DISPONIBLE_PARA_ENCIMA : textoDeEncima(resultado)
}

// Si el renglón ofrece «Reintentar»: la fórmula que cambió, la respuesta que no llegó (con el mismo intento) y lo que no se sabe por qué.
export const conReintentar = (resultado: ResultadoDeEncima): boolean =>
  resultado.tipo === 'reintentar' || resultado.tipo === 'perdida' || resultado.tipo === 'otro'
