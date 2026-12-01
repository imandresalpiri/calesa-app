// Lo que se hace con el acomodo de «Nuevo lead» en su editor (docs/UX.md › «Leads: formulario de alta (estados propios)»): mover una tarjeta a un
// lugar libre o un paso con Alt+flechas, cambiar su tamaño hasta donde entra, mover un control dentro de su tarjeta o a otra, cambiar su ancho,
// agregar y quitar tarjetas. Nada empuja ni achica a otra: lo que no se hace se anuncia con su porqué. Cada una devuelve el acomodo nuevo (nulo si
// nada cambió) y lo que se anuncia. Los textos de la rejilla son los de la hoja (`@/shared/lib/rejilla/anuncios`). Puras.
import {
  anuncioDeLaMovida,
  porQueNoCambio,
  porQueNoSeMovio,
  textoDelTamano,
  type PiezaDelTexto,
} from '@/shared/lib/rejilla/anuncios'
import {
  lugarLibre,
  pasoDeTeclado,
  primerLugarLibre,
  tamanoQueEntra,
  type Ocupante,
} from '@/shared/lib/rejilla/lugar'
import type { Direccion, Posicion, Tamano } from '@/shared/lib/rejilla/rejilla'
import { TITULO_DE_TARJETA_NUEVA } from './acomodo-de-fabrica'
import {
  ALTO_MAXIMO_DEL_ACOMODO,
  TOPE_DE_TARJETAS,
  conLugar,
  lugarDeLaTarjeta,
  type AcomodoDelAlta,
  type TarjetaDelAcomodo,
} from './acomodo-del-alta'

export const HASTA_20_TARJETAS = `Hasta ${String(TOPE_DE_TARJETAS)} tarjetas.`
export const SIN_LUGAR_PARA_OTRA = 'No queda lugar en la rejilla para otra tarjeta.'
export const MUEVE_SUS_CAMPOS = 'Mueve sus campos a otra tarjeta antes de quitarla.'
// Una tarjeta nueva: la mitad de la rejilla, una fila.
const TAMANO_DE_LA_NUEVA: Tamano = { ancho: 6, alto: 1 }

// Cómo se nombra cada pieza en un anuncio, ya con sus comillas («Contacto», «Correo»).
export type NombresDelAcomodo = {
  tarjeta: (id: string) => string
  campo: (clave: string) => string
}

// Nulo: nada cambió (el anuncio dice por qué, o nada si no hay qué decir).
export type Edicion = { acomodo: AcomodoDelAlta | null; anuncio: string | null }

export const NADA: Edicion = { acomodo: null, anuncio: null }
export const sinCambio = (anuncio: string | null): Edicion => ({ acomodo: null, anuncio })

// Las tarjetas como piezas de la rejilla (lo que piden `lugar.ts` y las opciones del lugar del inspector).
export const ocupantesDelAcomodo = (a: AcomodoDelAlta): Ocupante[] =>
  a.tarjetas.map((t) => ({ id: t.id, lugar: lugarDeLaTarjeta(t) }))
const ocupantesDe = ocupantesDelAcomodo

const tarjetaDe = (a: AcomodoDelAlta, id: string) => a.tarjetas.find((t) => t.id === id)

const conTarjeta = (
  a: AcomodoDelAlta,
  id: string,
  cambio: (t: TarjetaDelAcomodo) => TarjetaDelAcomodo,
): AcomodoDelAlta => ({ ...a, tarjetas: a.tarjetas.map((t) => (t.id === id ? cambio(t) : t)) })

const delTexto = (t: TarjetaDelAcomodo, nombres: NombresDelAcomodo): PiezaDelTexto => ({
  nombre: nombres.tarjeta(t.id),
  tamano: { ancho: t.ancho, alto: t.alto },
  nombrar: nombres.tarjeta,
})

// --- Tarjetas -----------------------------------------------------------------------------------------------------------------------------------

// Suelta la tarjeta `id` en `posicion` (arrastrada o desde el inspector): sólo si ahí está libre.
export function moverTarjetaA(
  a: AcomodoDelAlta,
  id: string,
  posicion: Posicion,
  nombres: NombresDelAcomodo,
): Edicion {
  const t = tarjetaDe(a, id)
  if (t === undefined || (t.columna === posicion.columna && t.fila === posicion.fila)) return NADA
  const lugar = { ...lugarDeLaTarjeta(t), posicion }
  const libre = lugarLibre(ocupantesDe(a), id, lugar)
  if (libre.ok) {
    return {
      acomodo: conTarjeta(a, id, (x) => conLugar(x, lugar)),
      anuncio: anuncioDeLaMovida(nombres.tarjeta(id), posicion),
    }
  }
  const paso =
    libre.motivo === 'pisa' ? libre : ({ ok: false, motivo: 'se_sale', destino: posicion } as const)
  return sinCambio(porQueNoSeMovio(delTexto(t, nombres), paso))
}

// Alt+flechas: una celda en esa dirección, si está libre.
export function moverTarjetaConTeclas(
  a: AcomodoDelAlta,
  id: string,
  direccion: Direccion,
  nombres: NombresDelAcomodo,
): Edicion {
  const t = tarjetaDe(a, id)
  if (t === undefined) return NADA
  const paso = pasoDeTeclado(ocupantesDe(a), id, direccion)
  if (paso.ok) return moverTarjetaA(a, id, paso.posicion, nombres)
  return sinCambio(porQueNoSeMovio(delTexto(t, nombres), paso, direccion))
}

// El borde, el inspector y Alt+Shift+flechas: lo que entra de lo pedido (un lado), sin empujar a nadie; si nada cambió, por qué.
export function cambiarTamanoDeTarjeta(
  a: AcomodoDelAlta,
  id: string,
  pedido: Partial<Tamano>,
  nombres: NombresDelAcomodo,
): Edicion {
  const t = tarjetaDe(a, id)
  const r = tamanoQueEntra(ocupantesDe(a), id, pedido, ALTO_MAXIMO_DEL_ACOMODO)
  if (t === undefined || r === null) return NADA
  if (r.tamano.ancho !== t.ancho || r.tamano.alto !== t.alto) {
    return {
      acomodo: conTarjeta(a, id, (x) => ({ ...x, ...r.tamano })),
      anuncio: textoDelTamano(nombres.tarjeta(id), r.tamano),
    }
  }
  const lado = pedido.ancho === undefined ? 'alto' : 'ancho'
  return sinCambio(
    porQueNoCambio(
      { tamano: { ancho: t.ancho, alto: t.alto }, nombrar: nombres.tarjeta },
      r.tope,
      lado,
      ALTO_MAXIMO_DEL_ACOMODO,
    ),
  )
}

// Lo que entraría de lo pedido, sin empujar a nadie (lo que muestra el borde mientras se arrastra); nulo si la tarjeta ya no está.
export const tamanoQueEntraLaTarjeta = (
  a: AcomodoDelAlta,
  id: string,
  pedido: Partial<Tamano>,
): Tamano | null =>
  tamanoQueEntra(ocupantesDe(a), id, pedido, ALTO_MAXIMO_DEL_ACOMODO)?.tamano ?? null

// El primer número libre para el id de una tarjeta agregada (`t-<n>`).
function idNuevo(a: AcomodoDelAlta): string {
  const usados = new Set(a.tarjetas.map((t) => t.id))
  let n = 1
  while (usados.has(`t-${String(n)}`)) n++
  return `t-${String(n)}`
}

// «Agregar tarjeta»: «Tarjeta nueva», vacía, de media rejilla, en el primer lugar libre. Devuelve también su id (el editor la elige).
export function agregarTarjeta(a: AcomodoDelAlta): Edicion & { id: string | null } {
  if (a.tarjetas.length >= TOPE_DE_TARJETAS) return { ...sinCambio(HASTA_20_TARJETAS), id: null }
  const posicion = primerLugarLibre(ocupantesDe(a), TAMANO_DE_LA_NUEVA)
  if (posicion === null) return { ...sinCambio(SIN_LUGAR_PARA_OTRA), id: null }
  const id = idNuevo(a)
  const nueva: TarjetaDelAcomodo = {
    id,
    titulo: TITULO_DE_TARJETA_NUEVA,
    nota: null,
    ...posicion,
    ...TAMANO_DE_LA_NUEVA,
    campos: [],
  }
  return {
    acomodo: { ...a, tarjetas: [...a.tarjetas, nueva] },
    anuncio: `Agregaste «${TITULO_DE_TARJETA_NUEVA}» en la columna ${String(posicion.columna)}, fila ${String(posicion.fila)}.`,
    id,
  }
}

// Por qué no se quita: una tarjeta con algún control (nada se quita del formulario aquí). Nulo si se puede.
export const motivoParaQuitar = (t: TarjetaDelAcomodo): string | null =>
  t.campos.length > 0 ? MUEVE_SUS_CAMPOS : null

export function quitarTarjeta(a: AcomodoDelAlta, id: string, nombres: NombresDelAcomodo): Edicion {
  const t = tarjetaDe(a, id)
  if (t === undefined) return NADA
  const motivo = motivoParaQuitar(t)
  if (motivo !== null) return sinCambio(motivo)
  return {
    acomodo: { ...a, tarjetas: a.tarjetas.filter((x) => x.id !== id) },
    anuncio: `Quitaste ${nombres.tarjeta(id)}.`,
  }
}

// «Deshacer» de Quitar: la tarjeta vuelve a su lugar o, si ya lo ocupó otra, al primer lugar libre de su tamaño. Si no entra en ningún lado, nada.
export function devolverTarjeta(a: AcomodoDelAlta, t: TarjetaDelAcomodo): AcomodoDelAlta | null {
  if (a.tarjetas.some((x) => x.id === t.id) || a.tarjetas.length >= TOPE_DE_TARJETAS) return null
  const lugar = lugarDeLaTarjeta(t)
  if (lugarLibre(ocupantesDe(a), null, lugar).ok) return { ...a, tarjetas: [...a.tarjetas, t] }
  const posicion = primerLugarLibre(ocupantesDe(a), { ancho: t.ancho, alto: t.alto })
  return posicion === null ? null : { ...a, tarjetas: [...a.tarjetas, { ...t, ...posicion }] }
}

// El título y la descripción corta del inspector. Un título vacío es el automático (nulo); una descripción vacía es «sin descripción» ('') y nula
// la automática.
export function cambiarTexto(
  a: AcomodoDelAlta,
  id: string,
  cambio: { titulo?: string | null; nota?: string | null },
): AcomodoDelAlta {
  return conTarjeta(a, id, (t) => ({
    ...t,
    ...(cambio.titulo === undefined
      ? {}
      : { titulo: cambio.titulo === null || cambio.titulo.trim() === '' ? null : cambio.titulo }),
    ...(cambio.nota === undefined ? {} : { nota: cambio.nota }),
  }))
}
