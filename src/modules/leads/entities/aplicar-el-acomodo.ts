// Las tarjetas de «Nuevo lead» como se dibujan (`colocarLasTarjetas()` de `@/shared/lib/acomodo/modelo`, con el modelo de leads): en orden de
// lectura, cada una con su título, su nota, su lugar en la rejilla y sus controles en orden. Un solo nivel: ninguna tarjeta dentro de otra, sin
// acordeón ni «Más datos». Nada de React.
import {
  colocarLasTarjetas as colocarCon,
  tituloDe as tituloDeCon,
} from '@/shared/lib/acomodo/modelo'
import {
  CONTROL_DEL_ALTA,
  type AcomodoDelAlta,
  type LecturaDelAcomodo,
  type TarjetaDelAcomodo,
} from './acomodo-del-alta'
import type { CampoDeLead } from './campo'
import { completarElAcomodo } from './completar-el-acomodo'
import {
  modeloDelAltaDeLeads,
  notaAutomatica,
  type ControlColocado,
  type TarjetaColocada,
} from './modelo-del-acomodo'

export {
  NOTA_DE_CONTACTO,
  NOTA_DEL_NOMBRE,
  NOTA_DEL_TELEFONO,
  NOTA_DE_OPCIONALES,
  notaAutomatica,
  type ControlColocado,
  type TarjetaColocada,
} from './modelo-del-acomodo'

export type OpcionesDeColocar = {
  // Quien mira puede cargar teléfonos extra (y el máximo pasa de 0): si no, el control no está.
  telefonosExtra: boolean
  // El editor dibuja también las tarjetas sin controles («Sin campos»); el alta no.
  conVacias?: boolean
}

export const tituloDe = (t: TarjetaDelAcomodo, layout: readonly CampoDeLead[]): string =>
  tituloDeCon(t, modeloDelAltaDeLeads(layout))

// Nula: la automática; '': sin descripción.
export function notaDe(t: TarjetaDelAcomodo, controles: readonly ControlColocado[]): string | null {
  if (t.nota === null) return notaAutomatica(controles)
  return t.nota === '' ? null : t.nota
}

// Un acomodo ya completo (`completarElAcomodo()`) como se dibuja.
export const colocarLasTarjetas = (
  acomodo: AcomodoDelAlta,
  layout: readonly CampoDeLead[],
  { telefonosExtra, conVacias }: OpcionesDeColocar,
): TarjetaColocada[] =>
  colocarCon(acomodo, modeloDelAltaDeLeads(layout), {
    ocultos: telefonosExtra ? [] : [CONTROL_DEL_ALTA.extras],
    ...(conVacias === undefined ? {} : { conVacias }),
  })

// Lo que dibuja el alta: lo leído, al día con el layout, colocado.
export const aplicarElAcomodo = (
  lectura: LecturaDelAcomodo,
  layout: readonly CampoDeLead[],
  opciones: OpcionesDeColocar,
): TarjetaColocada[] => colocarLasTarjetas(completarElAcomodo(lectura, layout), layout, opciones)

// Los campos del layout en el orden en que se ven en el de fábrica: lo usan las opciones del campo que abre activo.
export function camposEnOrdenDeTarjetas(layout: readonly CampoDeLead[]): CampoDeLead[] {
  return aplicarElAcomodo({ estado: 'fabrica' }, layout, { telefonosExtra: false }).flatMap((t) =>
    t.controles.flatMap((c) => (c.campo ? [c.campo] : [])),
  )
}
