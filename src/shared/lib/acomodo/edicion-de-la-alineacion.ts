// De qué lado va cada pieza, elegido en el inspector (docs/GLOSARIO.md › «Acomodo del alta»): el «Va» de la tarjeta, el de por defecto de sus campos y el
// «Va» de un campo. En «Va», nulo («Como el formulario», «Como la tarjeta») quita la clave: la pieza sigue a su contenedor; «Arriba» y «Abajo» se escriben
// aunque coincidan con él. Las claves quedan siempre al final y en el orden de la forma: `hayCambios` compara el texto. Puras.
import type { Alineacion } from '@/shared/lib/rejilla/grupos'
import { NADA, conTarjeta, type Edicion, type NombresDelAcomodo } from './edicion'
import { dondeEstaElCampo } from './edicion-de-los-campos'
import type { AcomodoDelAlta, CampoDelAcomodo, TarjetaDelAcomodo } from './forma'

const conElDelCampo = (c: CampoDelAcomodo, valor: Alineacion | null): CampoDelAcomodo => {
  const { alineacion: _, ...sin } = c
  return valor === null ? sin : { ...sin, alineacion: valor }
}

type LadosDeLaTarjeta = {
  alineacion: string | null | undefined
  alineacion_campos: string | null | undefined
}

const conLosDeLaTarjeta = (
  t: TarjetaDelAcomodo,
  cambio: Partial<LadosDeLaTarjeta>,
): TarjetaDelAcomodo => {
  const { alineacion, alineacion_campos, ...sin } = t
  const lados = { alineacion, alineacion_campos, ...cambio }
  return {
    ...sin,
    ...(lados.alineacion == null ? {} : { alineacion: lados.alineacion }),
    ...(lados.alineacion_campos == null ? {} : { alineacion_campos: lados.alineacion_campos }),
  }
}

export function cambiarAlineacionDeTarjeta(
  a: AcomodoDelAlta,
  id: string,
  valor: Alineacion | null,
  nombres: NombresDelAcomodo,
): Edicion {
  const t = a.tarjetas.find((x) => x.id === id)
  if (t === undefined || (t.alineacion ?? null) === valor) return NADA
  const nombre = nombres.tarjeta(id)
  return {
    acomodo: conTarjeta(a, id, (x) => conLosDeLaTarjeta(x, { alineacion: valor })),
    anuncio:
      valor === null
        ? `${nombre} va como el formulario.`
        : `${nombre} va ${valor} en el formulario.`,
  }
}

// «Campos, por defecto»: «Arriba» es lo de fábrica y quita la clave.
export function cambiarAlineacionDeLosCampos(
  a: AcomodoDelAlta,
  id: string,
  valor: Alineacion,
  nombres: NombresDelAcomodo,
): Edicion {
  const t = a.tarjetas.find((x) => x.id === id)
  const guardado = valor === 'arriba' ? undefined : valor
  if (t === undefined || t.alineacion_campos === guardado) return NADA
  return {
    acomodo: conTarjeta(a, id, (x) => conLosDeLaTarjeta(x, { alineacion_campos: guardado })),
    anuncio: `Los campos de ${nombres.tarjeta(id)} van ${valor}, por defecto.`,
  }
}

export function cambiarAlineacionDeCampo(
  a: AcomodoDelAlta,
  clave: string,
  valor: Alineacion | null,
  nombres: NombresDelAcomodo,
): Edicion {
  const donde = dondeEstaElCampo(a, clave)
  const campo = donde?.tarjeta.campos[donde.indice]
  if (donde === null || campo === undefined || (campo.alineacion ?? null) === valor) return NADA
  const { id } = donde.tarjeta
  const tarjeta = nombres.tarjeta(id)
  return {
    acomodo: conTarjeta(a, id, (t) => ({
      ...t,
      campos: t.campos.map((c) => (c.clave === clave ? conElDelCampo(c, valor) : c)),
    })),
    anuncio:
      valor === null
        ? `${nombres.campo(clave)} va como ${tarjeta}.`
        : `${nombres.campo(clave)} va ${valor} en ${tarjeta}.`,
  }
}
