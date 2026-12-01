// El acomodo de «Nuevo lead» al día con el layout: lo que dibuja el alta y de lo que parte el editor. Lo guardado no se corrige en la base (un campo
// que se borra o se apaga no la toca): se corrige al leerlo. Puras.
import { primerLugarLibre, type Ocupante } from '@/shared/lib/rejilla/lugar'
import { enOrdenDeLectura, FILAS_DE_LA_REJILLA, ultimaFila } from '@/shared/lib/rejilla/rejilla'
import { acomodoDeFabrica } from './acomodo-de-fabrica'
import {
  TOPE_DE_TARJETAS,
  esControlFijo,
  lugarDeLaTarjeta,
  type AcomodoDelAlta,
  type CampoDelAcomodo,
  type LecturaDelAcomodo,
  type TarjetaDelAcomodo,
} from './acomodo-del-alta'
import type { CampoDeLead } from './campo'

// Una tarjeta creada para un campo que no tenía dónde ir: a la derecha, debajo de todo.
const COLUMNA_DE_LA_DERECHA = 7
const MEDIA = 6

const posicionDe = (t: TarjetaDelAcomodo) => ({ columna: t.columna, fila: t.fila })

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
// grupo cuentan como uno); si no hay, en su tarjeta de fábrica (`grupo-<id>`, `otros`, `notas`); si tampoco está, en una nueva para él; y si no cabe
// otra, en la última.
function tarjetaParaElCampo(
  tarjetas: TarjetaDelAcomodo[],
  campo: CampoDeLead,
  { activos, deFabrica }: { activos: ReadonlyMap<string, CampoDeLead>; deFabrica: string },
): TarjetaDelAcomodo | undefined {
  const enOrden = enOrdenDeLectura(tarjetas, posicionDe)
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

// El acomodo al día con el layout:
// - de fábrica (o ilegible): el de fábrica de hoy;
// - propio: sin las claves que ya no son un campo activo ni un control fijo, sin repetidas; un control fijo que falta, al final de su tarjeta de
//   fábrica (o de la primera); un campo activo que falta, donde dice `tarjetaParaElCampo()`, en el orden de fábrica. Títulos y lugares, como estaban.
export function completarElAcomodo(
  lectura: LecturaDelAcomodo,
  layout: readonly CampoDeLead[],
): AcomodoDelAlta {
  const fabrica = acomodoDeFabrica(layout)
  if (lectura.estado !== 'propio' || lectura.acomodo.tarjetas.length === 0) return fabrica
  const activos = new Map(layout.filter((c) => c.activo).map((c) => [c.clave, c]))
  const vistos = new Set<string>()
  const sirve = (c: CampoDelAcomodo) => {
    if (vistos.has(c.clave) || !(esControlFijo(c.clave) || activos.has(c.clave))) return false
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
        : (tarjetas.find((x) => x.id === t.id) ?? enOrdenDeLectura(tarjetas, posicionDe)[0])
      destino?.campos.push({ clave: c.clave, ancho: 'entera' })
      vistos.add(c.clave)
    }
  }
  return { version: 1, tarjetas }
}

// Lo que se guarda: sólo claves de un control fijo o de un campo del layout (activo o no: uno borrado mientras se editaba se cae aquí), una vez cada
// una; el título sin espacios en los bordes (vacío: el automático) y la descripción igual ('' es «sin descripción»).
export function limpiarParaGuardar(
  acomodo: AcomodoDelAlta,
  layout: readonly CampoDeLead[],
): AcomodoDelAlta {
  const existen = new Set(layout.map((c) => c.clave))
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
          if (vistos.has(c.clave) || !(esControlFijo(c.clave) || existen.has(c.clave))) return false
          vistos.add(c.clave)
          return true
        }),
      }
    }),
  }
}
