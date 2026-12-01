// Lo que la ayuda de una celda esconde en el Modo Live, editado en el inspector (docs/GLOSARIO.md › «Ayuda en el Live»): un título, un texto o unos enlaces
// enteros; de una tabla, columnas, filas y otro título. Sin nada escondido las claves se van (un arreglo vacío no se guarda): el diseño de antes se ve
// entero. Nada muta lo que recibe.
import {
  MAXIMO_DE_COLUMNAS_OCULTAS_EN_EL_LIVE,
  MAXIMO_DE_FILAS_OCULTAS_EN_EL_LIVE,
  MAXIMO_DEL_TITULO_EN_EL_LIVE,
  type Diseno,
  type FilaOculta,
} from '../diseno'
import { enBloque, type DondeDelBloque } from './edicion-de-la-ayuda'
import { claveDeLaFila, type FilaDeLaTabla } from './filas-en-el-live'
import {
  conColumnasOcultas,
  enTabla,
  sinColumnaEnElLive,
  type BloqueDeTabla,
  type DondeDeLaColumna,
} from './tabla-del-bloque'

export const TOPE_DE_FILAS_OCULTAS = `Ocultaste ${String(MAXIMO_DE_FILAS_OCULTAS_EN_EL_LIVE)} filas, que es el máximo de un bloque.`

// «Se ve en el Live» de un título, un texto o unos enlaces: marcado, la clave se va. Una tabla no se esconde entera.
export const ponerVisibleEnElLive = (
  diseno: Diseno,
  donde: DondeDelBloque,
  visible: boolean,
): Diseno =>
  enBloque(diseno, donde, (b) => {
    if (b.tipo === 'tabla') return b
    const { oculto_en_live: _antes, ...resto } = b
    return visible ? { ...resto } : { ...resto, oculto_en_live: true }
  })

// «Se ve en el Live» de una columna del bloque.
export const ponerColumnaEnElLive = (
  diseno: Diseno,
  donde: DondeDeLaColumna,
  visible: boolean,
): Diseno =>
  enTabla(diseno, donde, (b) => {
    const sin = sinColumnaEnElLive(b, donde.columna)
    const ocultas = sin.columnas_ocultas_en_live ?? []
    if (visible || ocultas.length >= MAXIMO_DE_COLUMNAS_OCULTAS_EN_EL_LIVE) return sin
    return conColumnasOcultas(sin, [...ocultas, donde.columna])
  })

function conFilasOcultas(b: BloqueDeTabla, ocultas: readonly FilaOculta[]): BloqueDeTabla {
  const { filas_ocultas_en_live: _antes, ...resto } = b
  return ocultas.length === 0 ? resto : { ...resto, filas_ocultas_en_live: [...ocultas] }
}

// «Se ve en el Live» de una o varias filas (las de una página): mostrarlas las saca de la lista; esconderlas suma las que faltan, sin repetir, hasta el tope
// (las que no entran siguen viéndose: el inspector dice el tope).
export const ponerFilasEnElLive = (
  diseno: Diseno,
  donde: DondeDelBloque,
  filas: readonly FilaOculta[],
  visibles: boolean,
): Diseno =>
  enTabla(diseno, donde, (b) => {
    const antes = b.filas_ocultas_en_live ?? []
    if (visibles) {
      const tocadas = new Set(filas.map(claveDeLaFila))
      return conFilasOcultas(
        b,
        antes.filter((o) => !tocadas.has(claveDeLaFila(o))),
      )
    }
    const vistas = new Set(antes.map(claveDeLaFila))
    const nuevas: FilaOculta[] = []
    for (const f of filas) {
      const clave = claveDeLaFila(f)
      if (vistas.has(clave)) continue
      vistas.add(clave)
      nuevas.push(f)
    }
    return conFilasOcultas(b, [...antes, ...nuevas].slice(0, MAXIMO_DE_FILAS_OCULTAS_EN_EL_LIVE))
  })

// «Quitarlas de la lista»: las filas escondidas que la tabla ya no tiene (`presentes`, las filas leídas) se van.
export const quitarFilasQueFaltan = (
  diseno: Diseno,
  donde: DondeDelBloque,
  presentes: readonly FilaDeLaTabla[],
): Diseno =>
  enTabla(diseno, donde, (b) => {
    const claves = new Set(presentes.map(claveDeLaFila))
    return conFilasOcultas(
      b,
      (b.filas_ocultas_en_live ?? []).filter((o) => claves.has(claveDeLaFila(o))),
    )
  })

// «Título en el Live»: vacío (o sólo espacios), el mismo de siempre y la clave se va. Más largo que el tope se corta (en caracteres). Sin `trim()`: se escribe
// letra a letra.
export const ponerTituloEnElLive = (
  diseno: Diseno,
  donde: DondeDelBloque,
  titulo: string,
): Diseno =>
  enTabla(diseno, donde, ({ titulo_en_live: _antes, ...b }) =>
    titulo.trim() === ''
      ? b
      : {
          ...b,
          titulo_en_live: Array.from(titulo).slice(0, MAXIMO_DEL_TITULO_EN_EL_LIVE).join(''),
        },
  )
