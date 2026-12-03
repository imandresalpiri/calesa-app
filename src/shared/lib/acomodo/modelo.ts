// Lo propio de cada alta acomodable (docs/GLOSARIO.md › «Acomodo del alta»): sus campos configurables, sus controles fijos, sus obligatorios, el
// acomodo de fábrica y los títulos y notas automáticos. Con él, lo común: el acomodo al día con los campos de hoy (lo que dibuja el alta y de lo
// que parte el editor), las tarjetas como se dibujan, lo que se guarda y cómo se nombra cada pieza. Lo guardado no se corrige en la base (un
// campo que se borra o se apaga no la toca): se corrige al leerlo. «Nuevo lead» arma el suyo en `leads`; el alta de vehículo de cada origen, en
// `vehiculos`. Puras.
import { primerLugarLibre, type Ocupante } from '@/shared/lib/rejilla/lugar'
import type { Alineacion } from '@/shared/lib/rejilla/grupos'
import {
  FILAS_DE_LA_REJILLA,
  ultimaFila,
  type PiezaEnLaRejilla,
} from '@/shared/lib/rejilla/rejilla'
import {
  alineacionDeLaTarjeta,
  alineacionDelCampo,
  camposEnSuOrden,
  tarjetasEnSuOrden,
} from './alineacion'
import type { NombresDelAcomodo } from './edicion'
import {
  TOPE_DE_TARJETAS,
  lugarDeLaTarjeta,
  type AcomodoDelAlta,
  type AnchoDelCampo,
  type CampoDelAcomodo,
  type LecturaDelAcomodo,
  type TarjetaDelAcomodo,
} from './forma'
import type { ObligatoriosDelAcomodo } from './validar'

// Lo que el acomodo sabe de un campo configurable (de un lead, de un vehículo): su clave, cómo se llama, su grupo, si está en el alta y si es
// requerido.
export type CampoDelModelo = {
  clave: string
  etiqueta: string
  grupoId: string | null
  activo: boolean
  requerido: boolean
}

// Un control en su tarjeta: un campo configurable (`campo`) o uno fijo (`campo` nulo).
export type ControlColocado<C extends CampoDelModelo = CampoDelModelo> = {
  clave: string
  ancho: AnchoDelCampo
  // De qué lado de su tarjeta va: el suyo o, si no lo dice, el de ella.
  alineacion: Alineacion
  campo: C | null
}

export type TarjetaColocada<C extends CampoDelModelo = CampoDelModelo> = {
  // Única: la clave de React, la base del id de su título y la pieza del editor.
  id: string
  titulo: string
  // Lo que se lee debajo del título; nulo = nada.
  nota: string | null
  lugar: PiezaEnLaRejilla
  alineacion: Alineacion
  controles: ControlColocado<C>[]
}

export type ModeloDelAcomodo<C extends CampoDelModelo = CampoDelModelo> = {
  // Los campos configurables, activos o no (uno apagado no se dibuja; uno borrado ya no está).
  campos: readonly C[]
  // Los controles que no son campos configurables: tienen su clave reservada y se mueven como un campo.
  fijos: readonly string[]
  // Los fijos que el acomodo tiene que llevar (se mueven, nunca se quitan) y lo que se dice si falta alguno.
  obligatorios: ObligatoriosDelAcomodo
  // El acomodo de fábrica con los campos de hoy: el que se usa sin uno guardado y el que pone «Restablecer».
  fabrica: AcomodoDelAlta
  // El título automático de una tarjeta, por su id: el de fábrica, el nombre de su grupo o el de una tarjeta nueva.
  tituloAutomatico(id: string): string
  // La nota automática de una tarjeta, por lo que lleva; nula: ninguna. (Con la forma de un método: un modelo de un campo más ancho sirve donde
  // se pide uno de `CampoDelModelo`.)
  notaAutomatica(controles: readonly ControlColocado<C>[]): string | null
  // El nombre de un control fijo (el de un campo es su etiqueta).
  nombreDelFijo(clave: string): string | undefined
}

export type OpcionesDeColocar = {
  // Los fijos que quien mira no tiene (en «Nuevo lead», los teléfonos extra sin su permiso): no se dibujan.
  ocultos?: readonly string[]
  // El editor dibuja también las tarjetas sin controles («Sin campos»); el alta no.
  conVacias?: boolean
}

export const esFijo = (modelo: ModeloDelAcomodo, clave: string): boolean =>
  modelo.fijos.includes(clave)

// Una tarjeta creada para un campo que no tenía dónde ir: a la derecha, debajo de todo.
const COLUMNA_DE_LA_DERECHA = 7
const MEDIA = 6

const ocupantesDe = (tarjetas: readonly TarjetaDelAcomodo[]): Ocupante[] =>
  tarjetas.map((t) => ({ id: t.id, lugar: lugarDeLaTarjeta(t) }))

// Una tarjeta nueva (`id`, títulos automáticos) en la columna 7 debajo de la última fila, o en el primer lugar libre si ahí no entra. Nula si ya hay 20
// o no queda lugar.
function tarjetaNueva(
  tarjetas: readonly TarjetaDelAcomodo[],
  id: string,
): TarjetaDelAcomodo | null {
  if (tarjetas.length >= TOPE_DE_TARJETAS) return null
  const ocupantes = ocupantesDe(tarjetas)
  const debajo = ultimaFila(ocupantes.map((o) => o.lugar)) + 1
  const posicion =
    debajo <= FILAS_DE_LA_REJILLA
      ? { columna: COLUMNA_DE_LA_DERECHA, fila: debajo }
      : primerLugarLibre(ocupantes, { ancho: MEDIA, alto: 1 })
  if (posicion === null) return null
  return { id, titulo: null, nota: null, ...posicion, ancho: MEDIA, alto: 1, campos: [] }
}

// Dónde cae un campo activo que el acomodo no tiene: al final de la última tarjeta (en orden de lectura) con otro campo activo de su grupo (los sin
// grupo cuentan como uno); si no hay, en su tarjeta de fábrica; si tampoco está, en una nueva para él; y si no cabe otra, en la última.
function tarjetaParaElCampo(
  tarjetas: TarjetaDelAcomodo[],
  campo: CampoDelModelo,
  { activos, deFabrica }: { activos: ReadonlyMap<string, CampoDelModelo>; deFabrica: string },
): TarjetaDelAcomodo | undefined {
  const enOrden = tarjetasEnSuOrden(tarjetas)
  const deSuGrupo = enOrden.findLast((t) =>
    t.campos.some(
      (c) => activos.get(c.clave)?.grupoId === campo.grupoId && c.clave !== campo.clave,
    ),
  )
  if (deSuGrupo) return deSuGrupo
  const suya = tarjetas.find((t) => t.id === deFabrica)
  if (suya) return suya
  const nueva = tarjetaNueva(tarjetas, deFabrica)
  if (nueva === null) return enOrden.at(-1)
  tarjetas.push(nueva)
  return nueva
}

// El acomodo al día con los campos de hoy:
// - de fábrica (o ilegible): el de fábrica de hoy;
// - propio: sin las claves que ya no son un campo activo ni un control fijo, sin repetidas; un control fijo que falta, al final de su tarjeta de
//   fábrica (o de la primera); un campo activo que falta, donde dice `tarjetaParaElCampo()`, en el orden de fábrica. Títulos y lugares, como estaban.
export function completarElAcomodo(
  lectura: LecturaDelAcomodo,
  modelo: ModeloDelAcomodo,
): AcomodoDelAlta {
  const { fabrica } = modelo
  if (lectura.estado !== 'propio' || lectura.acomodo.tarjetas.length === 0) return fabrica
  const activos = new Map(modelo.campos.filter((c) => c.activo).map((c) => [c.clave, c]))
  const vistos = new Set<string>()
  const sirve = (c: CampoDelAcomodo) => {
    if (vistos.has(c.clave) || !(esFijo(modelo, c.clave) || activos.has(c.clave))) return false
    vistos.add(c.clave)
    return true
  }
  const tarjetas = lectura.acomodo.tarjetas.map((t) => ({ ...t, campos: t.campos.filter(sirve) }))
  for (const t of fabrica.tarjetas) {
    for (const c of t.campos) {
      if (vistos.has(c.clave)) continue
      const campo = activos.get(c.clave)
      const destino = campo
        ? tarjetaParaElCampo(tarjetas, campo, { activos, deFabrica: t.id })
        : (tarjetas.find((x) => x.id === t.id) ?? tarjetasEnSuOrden(tarjetas)[0])
      destino?.campos.push({ clave: c.clave, ancho: 'entera' })
      vistos.add(c.clave)
    }
  }
  return { version: 1, tarjetas }
}

// Lo que se guarda: sólo claves de un control fijo o de un campo (activo o no: uno borrado mientras se editaba se cae aquí), una vez cada una; el
// título sin espacios en los bordes (vacío: el automático) y la descripción igual ('' es «sin descripción»).
export function limpiarParaGuardar(
  acomodo: AcomodoDelAlta,
  modelo: ModeloDelAcomodo,
): AcomodoDelAlta {
  const existen = new Set(modelo.campos.map((c) => c.clave))
  const vistos = new Set<string>()
  return {
    version: 1,
    tarjetas: acomodo.tarjetas.map((t) => {
      const titulo = t.titulo?.trim() ?? ''
      return {
        ...t,
        titulo: titulo === '' ? null : titulo,
        nota: t.nota === null ? null : t.nota.trim(),
        campos: t.campos.filter((c) => {
          if (vistos.has(c.clave) || !(esFijo(modelo, c.clave) || existen.has(c.clave))) {
            return false
          }
          vistos.add(c.clave)
          return true
        }),
      }
    }),
  }
}

export const tituloDe = (t: TarjetaDelAcomodo, modelo: ModeloDelAcomodo): string =>
  t.titulo ?? modelo.tituloAutomatico(t.id)

// Nula: la automática; '': sin descripción.
export function notaDe<C extends CampoDelModelo>(
  t: TarjetaDelAcomodo,
  controles: readonly ControlColocado<C>[],
  modelo: ModeloDelAcomodo<C>,
): string | null {
  if (t.nota === null) return modelo.notaAutomatica(controles)
  return t.nota === '' ? null : t.nota
}

// Los controles de una tarjeta que se dibujan, los de arriba primero: los fijos (salvo los ocultos) y los campos activos.
function controlesDe<C extends CampoDelModelo>(
  t: TarjetaDelAcomodo,
  porClave: ReadonlyMap<string, C>,
  modelo: ModeloDelAcomodo<C>,
  { ocultos = [] }: OpcionesDeColocar,
): ControlColocado<C>[] {
  return camposEnSuOrden(t).flatMap((c): ControlColocado<C>[] => {
    const { clave, ancho } = c
    if (ocultos.includes(clave)) return []
    const alineacion = alineacionDelCampo(c, t)
    if (modelo.fijos.includes(clave)) return [{ clave, ancho, alineacion, campo: null }]
    const campo = porClave.get(clave)
    return campo?.activo ? [{ clave, ancho, alineacion, campo }] : []
  })
}

// Un acomodo ya completo (`completarElAcomodo()`) como se dibuja: en orden de lectura, con lo de arriba antes que lo de abajo (así va el DOM, el foco y la
// vista angosta), cada tarjeta con su título, su nota, su lugar y sus controles en orden. Un solo nivel: ninguna tarjeta dentro de otra.
export function colocarLasTarjetas<C extends CampoDelModelo>(
  acomodo: AcomodoDelAlta,
  modelo: ModeloDelAcomodo<C>,
  opciones: OpcionesDeColocar = {},
): TarjetaColocada<C>[] {
  const porClave = new Map(modelo.campos.map((c) => [c.clave, c]))
  return tarjetasEnSuOrden(acomodo.tarjetas)
    .map((t) => {
      const controles = controlesDe(t, porClave, modelo, opciones)
      return {
        id: t.id,
        titulo: tituloDe(t, modelo),
        nota: notaDe(t, controles, modelo),
        lugar: lugarDeLaTarjeta(t),
        alineacion: alineacionDeLaTarjeta(t),
        controles,
      }
    })
    .filter((t) => opciones.conVacias === true || t.controles.length > 0)
}

// Lo que dibuja el alta: lo leído, al día con los campos, colocado.
export const aplicarElAcomodo = <C extends CampoDelModelo>(
  lectura: LecturaDelAcomodo,
  modelo: ModeloDelAcomodo<C>,
  opciones: OpcionesDeColocar = {},
): TarjetaColocada<C>[] => colocarLasTarjetas(completarElAcomodo(lectura, modelo), modelo, opciones)

// Las claves de los controles en el orden en que se leen las tarjetas (lo que se ofrece como campo que abre activo).
export const clavesEnOrden = <C extends CampoDelModelo>(
  lectura: LecturaDelAcomodo,
  modelo: ModeloDelAcomodo<C>,
  opciones: OpcionesDeColocar = {},
): string[] =>
  aplicarElAcomodo(lectura, modelo, opciones).flatMap((t) => t.controles.map((c) => c.clave))

// Sin comillas: lo que va en un `<option>` o un título.
export const nombreDelControl = (clave: string, modelo: ModeloDelAcomodo): string =>
  modelo.nombreDelFijo(clave) ?? modelo.campos.find((c) => c.clave === clave)?.etiqueta ?? clave

// Cómo se llama cada pieza en el editor (el botón «Elegir «Correo»», los anuncios, el inspector): una tarjeta por su título (el escrito o el
// automático), un control por su nombre.
export function nombresDelAcomodo(
  acomodo: AcomodoDelAlta,
  modelo: ModeloDelAcomodo,
): NombresDelAcomodo {
  const titulos = new Map(acomodo.tarjetas.map((t) => [t.id, tituloDe(t, modelo)]))
  return {
    tarjeta: (id) => `«${titulos.get(id) ?? id}»`,
    campo: (clave) => `«${nombreDelControl(clave, modelo)}»`,
  }
}
