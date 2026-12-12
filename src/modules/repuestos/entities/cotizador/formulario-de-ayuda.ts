// El formulario de una tabla de ayuda al cotizar (Configuración › «Ayuda al cotizar»). Puro: lo tipeado se lee con el mismo lector de decimales que
// tramos y cajas y queda como texto canónico; las filas vacías del todo se descartan y `indices` dice de qué fila del borrador salió cada una, para
// devolver a su fila el error que la base nombra por la posición en la lista que llegó (`filas.<i>.<campo>`).
import { aEscala } from './decimal'
import {
  LARGO_DEL_TEXTO_DE_AYUDA,
  LARGO_DEL_TITULO_DE_AYUDA,
  TOPE_DE_FILAS_DE_AYUDA,
  type FilaDeAyuda,
  type TablaDeAyuda,
} from './ayuda'
import {
  CAMPOS_DE_CONFIGURACION,
  paraEditar,
  type DecimalLeido,
  type LectorDeDecimal,
} from './configuracion'

/** Monto y «Hasta» de una fila: cero o mayor, con 2 decimales y el tope que `<Monto>` dibuja exacto (como el de un tramo). */
export const CAMPO_DE_MONTO_DE_AYUDA = CAMPOS_DE_CONFIGURACION.montoDeTramo

export const FALTA_EL_TITULO = 'Escribe un título.'
export const TITULO_LARGO = `El título lleva hasta ${LARGO_DEL_TITULO_DE_AYUDA} caracteres.`
export const FALTA_LA_MONEDA = 'Elige una moneda.'
export const FALTA_EL_TEXTO = 'Escribe qué es.'
export const TEXTO_LARGO = `El texto lleva hasta ${LARGO_DEL_TEXTO_DE_AYUDA} caracteres.`
export const HASTA_MAYOR_QUE_EL_MONTO = '"Hasta" tiene que ser mayor que el monto.'
export const DEMASIADAS_FILAS = `Una tabla de ayuda lleva como mucho ${TOPE_DE_FILAS_DE_AYUDA} filas.`

/** `clave` sólo identifica la fila en la pantalla (la `key` de React y el foco); no viaja. */
export type BorradorDeFila = { clave: string; texto: string; monto: string; hasta: string }

export type BorradorDeTablaDeAyuda = {
  titulo: string
  /** Sólo se elige al crear: al editar, la de la tabla. */
  moneda: string
  activa: boolean
  filas: BorradorDeFila[]
}

export type CampoDeFila = 'texto' | 'monto' | 'hasta'

/** Lo que se manda a la action: texto recortado y decimales canónicos. */
export type PedidoDeTablaDeAyuda = {
  titulo: string
  moneda: string
  activa: boolean
  filas: FilaDeAyuda[]
}

export type ValidacionDeLaTabla =
  | { ok: true; datos: PedidoDeTablaDeAyuda; indices: number[] }
  | { ok: false; errores: Record<string, string> }

export const FILA_VACIA: Omit<BorradorDeFila, 'clave'> = { texto: '', monto: '', hasta: '' }

/** Una tabla nueva: activa, con la moneda que se ofrece primero y una fila vacía para empezar. */
export function borradorNuevo(moneda: string): BorradorDeTablaDeAyuda {
  return { titulo: '', moneda, activa: true, filas: [{ clave: 'f0', ...FILA_VACIA }] }
}

/** Una clave que ninguna fila usa: la mayor más uno. */
export function claveNuevaDeFila(filas: readonly Pick<BorradorDeFila, 'clave'>[]): string {
  const numeros = filas.map((f) => Number(f.clave.replace(/^f/, ''))).filter(Number.isInteger)
  return `f${numeros.length === 0 ? 0 : Math.max(...numeros) + 1}`
}

/** La tabla guardada, con los decimales en el formato del locale para llenar los campos. */
export function paraEditarLaTabla(
  tabla: Pick<TablaDeAyuda, 'titulo' | 'moneda' | 'activa' | 'filas'>,
  locale: string,
): BorradorDeTablaDeAyuda {
  return {
    titulo: tabla.titulo,
    moneda: tabla.moneda,
    activa: tabla.activa,
    filas: tabla.filas.map((f, i) => ({
      clave: `f${i}`,
      texto: f.texto,
      monto: paraEditar(f.monto, locale),
      hasta: f.hasta === null ? '' : paraEditar(f.hasta, locale),
    })),
  }
}

const vacia = (f: BorradorDeFila) =>
  f.texto.trim() === '' && f.monto.trim() === '' && f.hasta.trim() === ''

/** El error de la fila `i` del borrador, con la clave que usa el formulario. */
export const claveDelError = (i: number, campo: CampoDeFila) => `filas.${i}.${campo}`

function errorDelTexto(texto: string): string | null {
  if (texto === '') return FALTA_EL_TEXTO
  return texto.length > LARGO_DEL_TEXTO_DE_AYUDA ? TEXTO_LARGO : null
}

// «Hasta» vacío es una cifra sola (`null`); si no, un decimal mayor que el monto.
function leerHasta(texto: string, monto: string | null, leer: LectorDeDecimal): DecimalLeido {
  if (texto.trim() === '') return { ok: true, valor: '' }
  const hasta = leer(texto, CAMPO_DE_MONTO_DE_AYUDA)
  if (!hasta.ok || monto === null) return hasta
  const mayor = (aEscala(hasta.valor, 2) ?? 0n) > (aEscala(monto, 2) ?? 0n)
  return mayor ? hasta : { ok: false, error: HASTA_MAYOR_QUE_EL_MONTO }
}

function validarFila(
  fila: BorradorDeFila,
  leer: LectorDeDecimal,
): { ok: true; fila: FilaDeAyuda } | { ok: false; errores: Partial<Record<CampoDeFila, string>> } {
  const texto = fila.texto.trim()
  const monto = leer(fila.monto, CAMPO_DE_MONTO_DE_AYUDA)
  const hasta = leerHasta(fila.hasta, monto.ok ? monto.valor : null, leer)
  const errores: Partial<Record<CampoDeFila, string>> = {}
  const delTexto = errorDelTexto(texto)
  if (delTexto) errores.texto = delTexto
  if (!monto.ok) errores.monto = monto.error
  if (!hasta.ok) errores.hasta = hasta.error
  if (!monto.ok || !hasta.ok || delTexto) return { ok: false, errores }
  return {
    ok: true,
    fila: { texto, monto: monto.valor, hasta: hasta.valor === '' ? null : hasta.valor },
  }
}

/** La tabla tipeada: título, moneda y cada fila (las vacías del todo no cuentan); los errores de fila, por su posición en el borrador. */
export function validarTablaDeAyuda(
  borrador: BorradorDeTablaDeAyuda,
  leer: LectorDeDecimal,
): ValidacionDeLaTabla {
  const errores: Record<string, string> = {}
  const titulo = borrador.titulo.trim()
  if (titulo === '') errores['titulo'] = FALTA_EL_TITULO
  else if (titulo.length > LARGO_DEL_TITULO_DE_AYUDA) errores['titulo'] = TITULO_LARGO
  if (!/^[A-Z]{3}$/.test(borrador.moneda)) errores['moneda'] = FALTA_LA_MONEDA

  const filas: FilaDeAyuda[] = []
  const indices: number[] = []
  borrador.filas.forEach((fila, i) => {
    if (vacia(fila)) return
    const leida = validarFila(fila, leer)
    if (leida.ok) {
      filas.push(leida.fila)
      indices.push(i)
      return
    }
    for (const [campo, mensaje] of Object.entries(leida.errores)) {
      errores[claveDelError(i, campo as CampoDeFila)] = mensaje
    }
  })
  if (borrador.filas.filter((f) => !vacia(f)).length > TOPE_DE_FILAS_DE_AYUDA) {
    errores['filas'] = DEMASIADAS_FILAS
  }
  if (Object.keys(errores).length > 0) return { ok: false, errores }
  return {
    ok: true,
    datos: { titulo, moneda: borrador.moneda, activa: borrador.activa, filas },
    indices,
  }
}

/** El campo que nombró la base (`filas.<i>.<campo>`, `i` en la lista que se mandó) como el del borrador; los demás quedan igual. */
export function campoDelBorrador(campo: string, indices: readonly number[]): string {
  const m = /^filas\.(\d+)\.(texto|monto|hasta)$/.exec(campo)
  if (!m) return campo
  const enElBorrador = indices[Number(m[1])]
  return enElBorrador === undefined ? 'filas' : claveDelError(enElBorrador, m[2] as CampoDeFila)
}

/** La fila `i` un lugar más arriba o más abajo; en el borde, igual. */
export function moverFila<T>(filas: readonly T[], i: number, hacia: 'arriba' | 'abajo'): T[] {
  const j = hacia === 'arriba' ? i - 1 : i + 1
  const a = filas[i]
  const b = filas[j]
  if (a === undefined || b === undefined) return [...filas]
  const movidas = [...filas]
  movidas[i] = b
  movidas[j] = a
  return movidas
}
