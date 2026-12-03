// Los controles dentro de las tarjetas del acomodo (docs/GLOSARIO.md › «Acomodo del alta»): van en orden, en flujo, cada uno con su ancho y de su lado
// (moverlos no lo cambia: `alineacion.ts`). Se mueven dentro de su tarjeta (Alt+flechas) o a otra (arrastrando o con «Tarjeta» del inspector) y cambian de
// ancho (1/3, 1/2, Entera). Ninguno se quita: qué campos hay se decide en «Campos». Puras.
import {
  ANCHOS_DEL_CAMPO,
  ETIQUETA_DEL_ANCHO,
  type AcomodoDelAlta,
  type AnchoDelCampo,
  type TarjetaDelAcomodo,
} from './forma'
import { alineacionDelCampo, camposEnSuOrden } from './alineacion'
import { NADA, sinCambio, type Edicion, type NombresDelAcomodo } from './edicion'
import type { Direccion } from '@/shared/lib/rejilla/rejilla'

export const UN_CAMPO_NO_CAMBIA_DE_ALTO = 'Un campo no cambia de alto: crece con lo que lleva.'

// Adónde va un control: la tarjeta y su lugar en ella, contado sin él (0 es el primero; de más, al final).
export type DestinoDelCampo = { tarjeta: string; indice: number }

export function dondeEstaElCampo(
  a: AcomodoDelAlta,
  clave: string,
): { tarjeta: TarjetaDelAcomodo; indice: number } | null {
  for (const tarjeta of a.tarjetas) {
    const indice = tarjeta.campos.findIndex((c) => c.clave === clave)
    if (indice >= 0) return { tarjeta, indice }
  }
  return null
}

const mismasClaves = (a: readonly { clave: string }[], b: readonly { clave: string }[]) =>
  a.length === b.length && a.every((c, i) => c.clave === b[i]?.clave)

// «Moviste «Correo» a «Contacto», en el lugar 2 de 3.» El lugar es el que se lee: los de arriba primero.
const anuncioDelCampo = (campo: string, tarjeta: string, lugar: number, de: number) =>
  `Moviste ${campo} a ${tarjeta}, en el lugar ${String(lugar)} de ${String(de)}.`

export function moverCampo(
  a: AcomodoDelAlta,
  clave: string,
  destino: DestinoDelCampo,
  nombres: NombresDelAcomodo,
): Edicion {
  const origen = dondeEstaElCampo(a, clave)
  const campo = origen?.tarjeta.campos[origen.indice]
  if (origen === null || campo === undefined) return NADA
  const sin = a.tarjetas.map((t) =>
    t.id === origen.tarjeta.id ? { ...t, campos: t.campos.filter((c) => c.clave !== clave) } : t,
  )
  const llegada = sin.find((t) => t.id === destino.tarjeta)
  if (llegada === undefined) return NADA
  const indice = Math.max(0, Math.min(destino.indice, llegada.campos.length))
  if (llegada.id === origen.tarjeta.id && indice === origen.indice) return NADA
  const campos = [...llegada.campos.slice(0, indice), campo, ...llegada.campos.slice(indice)]
  const conEl = { ...llegada, campos }
  const enSuOrden = camposEnSuOrden(conEl)
  // Pasar sobre los del otro lado no cambia lo que se lee.
  if (llegada.id === origen.tarjeta.id && mismasClaves(enSuOrden, camposEnSuOrden(origen.tarjeta)))
    return NADA
  return {
    acomodo: { ...a, tarjetas: sin.map((t) => (t.id === llegada.id ? conEl : t)) },
    anuncio: anuncioDelCampo(
      nombres.campo(clave),
      nombres.tarjeta(llegada.id),
      enSuOrden.findIndex((c) => c.clave === clave) + 1,
      campos.length,
    ),
  }
}

// Alt+↑ o Alt+← lo adelanta un lugar entre los de su lado de la tarjeta; Alt+↓ o Alt+→ lo atrasa. Contra el borde, lo dice.
export function moverCampoConTeclas(
  a: AcomodoDelAlta,
  clave: string,
  direccion: Direccion,
  nombres: NombresDelAcomodo,
): Edicion {
  const origen = dondeEstaElCampo(a, clave)
  const campo = origen?.tarjeta.campos[origen.indice]
  if (origen === null || campo === undefined) return NADA
  const t = origen.tarjeta
  const lado = alineacionDelCampo(campo, t)
  const deSuLado = t.campos.filter((c) => alineacionDelCampo(c, t) === lado)
  const antes = direccion === 'arriba' || direccion === 'izquierda'
  const vecino = deSuLado[deSuLado.indexOf(campo) + (antes ? -1 : 1)]
  if (vecino === undefined) {
    const entre =
      deSuLado.length === t.campos.length
        ? `de ${nombres.tarjeta(t.id)}`
        : `de los que van ${lado} en ${nombres.tarjeta(t.id)}`
    return sinCambio(`${nombres.campo(clave)} ya es el ${antes ? 'primero' : 'último'} ${entre}.`)
  }
  // El lugar del vecino sirve en los dos sentidos: contado sin el que se mueve, es justo antes o justo después de él.
  return moverCampo(a, clave, { tarjeta: t.id, indice: t.campos.indexOf(vecino) }, nombres)
}

// «Correo» ocupa 1/2 de «Contacto». / «Correo» ocupa todo el ancho de «Contacto».
const anuncioDelAncho = (campo: string, tarjeta: string, ancho: AnchoDelCampo) =>
  ancho === 'entera'
    ? `${campo} ocupa todo el ancho de ${tarjeta}.`
    : `${campo} ocupa ${ETIQUETA_DEL_ANCHO[ancho]} de ${tarjeta}.`

export function cambiarAnchoDeCampo(
  a: AcomodoDelAlta,
  clave: string,
  ancho: AnchoDelCampo,
  nombres: NombresDelAcomodo,
): Edicion {
  const origen = dondeEstaElCampo(a, clave)
  const campo = origen?.tarjeta.campos[origen.indice]
  if (origen === null || campo === undefined || campo.ancho === ancho) return NADA
  const tarjeta = origen.tarjeta.id
  return {
    acomodo: {
      ...a,
      tarjetas: a.tarjetas.map((t) =>
        t.id === tarjeta
          ? { ...t, campos: t.campos.map((c) => (c.clave === clave ? { ...c, ancho } : c)) }
          : t,
      ),
    },
    anuncio: anuncioDelAncho(nombres.campo(clave), nombres.tarjeta(tarjeta), ancho),
  }
}

// Alt+Shift+→ lo ensancha un paso (1/3, 1/2, Entera) y Alt+Shift+← lo angosta; contra el borde, lo dice. Su alto no cambia.
export function cambiarAnchoDeCampoUnPaso(
  a: AcomodoDelAlta,
  clave: string,
  paso: -1 | 1,
  nombres: NombresDelAcomodo,
): Edicion {
  const origen = dondeEstaElCampo(a, clave)
  const campo = origen?.tarjeta.campos[origen.indice]
  if (origen === null || campo === undefined) return NADA
  const siguiente = ANCHOS_DEL_CAMPO[ANCHOS_DEL_CAMPO.indexOf(campo.ancho) + paso]
  if (siguiente === undefined) {
    return sinCambio(
      anuncioDelAncho(nombres.campo(clave), nombres.tarjeta(origen.tarjeta.id), campo.ancho),
    )
  }
  return cambiarAnchoDeCampo(a, clave, siguiente, nombres)
}
