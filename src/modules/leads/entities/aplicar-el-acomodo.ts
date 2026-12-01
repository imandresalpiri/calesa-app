// Las tarjetas de «Nuevo lead» como se dibujan: en orden de lectura (así va el DOM, el foco y la vista angosta), cada una con su título, su nota, su
// lugar en la rejilla y sus controles en orden. Un solo nivel: ninguna tarjeta dentro de otra, sin acordeón ni «Más datos». Nada de React.
import { enOrdenDeLectura, type PiezaEnLaRejilla } from '@/shared/lib/rejilla/rejilla'
import { tituloAutomatico } from './acomodo-de-fabrica'
import {
  CONTROL_DEL_ALTA,
  esControlFijo,
  lugarDeLaTarjeta,
  type AcomodoDelAlta,
  type AnchoDelCampo,
  type LecturaDelAcomodo,
  type TarjetaDelAcomodo,
} from './acomodo-del-alta'
import type { CampoDeLead } from './campo'
import { completarElAcomodo } from './completar-el-acomodo'

export const NOTA_DE_CONTACTO = 'Nombre y teléfono son obligatorios.'
export const NOTA_DEL_TELEFONO = 'El teléfono es obligatorio.'
export const NOTA_DEL_NOMBRE = 'El nombre es obligatorio.'
export const NOTA_DE_OPCIONALES = 'Opcionales.'

// Un control en su tarjeta: un campo configurable (`campo`) o uno fijo (`campo` nulo: teléfono, nombre, extras, tipo, origen).
export type ControlColocado = { clave: string; ancho: AnchoDelCampo; campo: CampoDeLead | null }

export type TarjetaColocada = {
  // Única: la clave de React, la base del id de su título y la pieza del editor.
  id: string
  titulo: string
  // Lo que se lee debajo del título; nulo = nada.
  nota: string | null
  lugar: PiezaEnLaRejilla
  controles: ControlColocado[]
}

export type OpcionesDeColocar = {
  // Quien mira puede cargar teléfonos extra (y el máximo pasa de 0): si no, el control no está.
  telefonosExtra: boolean
  // El editor dibuja también las tarjetas sin controles («Sin campos»); el alta no.
  conVacias?: boolean
}

// La nota automática, por lo que lleva: los obligatorios de Contacto; nada con un requerido, con tipo u origen, o sin campos; si no, «Opcionales.».
export function notaAutomatica(controles: readonly ControlColocado[]): string | null {
  const tiene = (clave: string) => controles.some((c) => c.clave === clave)
  const telefono = tiene(CONTROL_DEL_ALTA.telefono)
  const nombre = tiene(CONTROL_DEL_ALTA.nombre)
  if (telefono && nombre) return NOTA_DE_CONTACTO
  if (telefono) return NOTA_DEL_TELEFONO
  if (nombre) return NOTA_DEL_NOMBRE
  if (tiene(CONTROL_DEL_ALTA.tipo) || tiene(CONTROL_DEL_ALTA.origen)) return null
  const campos = controles.flatMap((c) => (c.campo ? [c.campo] : []))
  return campos.length === 0 || campos.some((c) => c.requerido) ? null : NOTA_DE_OPCIONALES
}

export const tituloDe = (t: TarjetaDelAcomodo, layout: readonly CampoDeLead[]): string =>
  t.titulo ?? tituloAutomatico(t.id, layout)

// Nula: la automática; '': sin descripción.
export const notaDe = (
  t: TarjetaDelAcomodo,
  controles: readonly ControlColocado[],
): string | null => (t.nota === null ? notaAutomatica(controles) : t.nota === '' ? null : t.nota)

// Los controles de una tarjeta que se dibujan: los fijos (los extras, si se pueden cargar) y los campos activos del layout.
function controlesDe(
  t: TarjetaDelAcomodo,
  porClave: ReadonlyMap<string, CampoDeLead>,
  { telefonosExtra }: OpcionesDeColocar,
): ControlColocado[] {
  return t.campos.flatMap((c): ControlColocado[] => {
    if (c.clave === CONTROL_DEL_ALTA.extras && !telefonosExtra) return []
    if (esControlFijo(c.clave)) return [{ ...c, campo: null }]
    const campo = porClave.get(c.clave)
    return campo?.activo ? [{ ...c, campo }] : []
  })
}

// Un acomodo ya completo (`completarElAcomodo()`) como se dibuja.
export function colocarLasTarjetas(
  acomodo: AcomodoDelAlta,
  layout: readonly CampoDeLead[],
  opciones: OpcionesDeColocar,
): TarjetaColocada[] {
  const porClave = new Map(layout.map((c) => [c.clave, c]))
  return enOrdenDeLectura(acomodo.tarjetas, (t) => ({ columna: t.columna, fila: t.fila }))
    .map((t) => {
      const controles = controlesDe(t, porClave, opciones)
      return {
        id: t.id,
        titulo: tituloDe(t, layout),
        nota: notaDe(t, controles),
        lugar: lugarDeLaTarjeta(t),
        controles,
      }
    })
    .filter((t) => opciones.conVacias === true || t.controles.length > 0)
}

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
