// El texto de un envío de «Compartir la cotización» (docs/GLOSARIO.md › «Texto base del origen»): el texto base del origen resuelto con los
// datos de esta cotización (`resolverTexto()`: cada línea con una variable vacía se quita, las líneas en blanco que ya estaban se quedan),
// siempre con su moneda. Con las cotizaciones hermanas, cada línea que nombra `{total}` se repite por versión con su etiqueta delante. Con el
// Modo Live el panel lo muestra con `ocultarMontos()`: cada monto escrito con su moneda cambia por su gemelo sin ella. Puro.
import { normalizarSaltos, resolverTexto } from './resolver-texto'
import type { DatosDelArte, MontoDelArte } from './tipos'
import type { ValoresDelArte } from './valores-del-arte'
import type { CatalogoDelArte } from './variables-del-arte'

// Una opción de las cotizaciones hermanas: su etiqueta («Opción A») y su total.
export type VersionDelEnvio = { etiqueta: string; total: MontoDelArte | null }

type Catalogo = Pick<CatalogoDelArte, 'campos' | 'tipo'>

const NOMBRA_EL_TOTAL = /\{total\}/

// La línea resuelta, o `null` si se quita (una de sus variables quedó vacía).
function lineaDelEnvio(linea: string, valores: ValoresDelArte, catalogo: Catalogo): string | null {
  const resuelta = resolverTexto(linea, valores, catalogo)
  return resuelta.quitadas > 0 ? null : resuelta.texto
}

function conElTotal(valores: ValoresDelArte, total: MontoDelArte | null): ValoresDelArte {
  return {
    get: (clave) => (clave === 'total' ? (total?.conMoneda ?? null) : valores.get(clave)),
  }
}

export function textoDelEnvio(
  textoBase: string,
  valores: ValoresDelArte,
  versiones: readonly VersionDelEnvio[] | null,
  catalogo: Catalogo,
): string {
  const lineas: string[] = []
  for (const linea of normalizarSaltos(textoBase).split('\n')) {
    if (versiones !== null && versiones.length > 0 && NOMBRA_EL_TOTAL.test(linea)) {
      for (const version of versiones) {
        const escrita = lineaDelEnvio(linea, conElTotal(valores, version.total), catalogo)
        if (escrita !== null) lineas.push(`${version.etiqueta}: ${escrita}`)
      }
      continue
    }
    const escrita = lineaDelEnvio(linea, valores, catalogo)
    if (escrita !== null) lineas.push(escrita)
  }
  return lineas.join('\n').trim()
}

// Los montos que nombran unos datos (el total y las celdas de la cotización) y los de las versiones, con su gemelo sin moneda.
export function montosDelEnvio(
  datos: Pick<DatosDelArte, 'cotizacion'>,
  versiones: readonly VersionDelEnvio[] | null = null,
): MontoDelArte[] {
  const montos: MontoDelArte[] = []
  const { cotizacion } = datos
  if (cotizacion?.total) montos.push(cotizacion.total)
  if (cotizacion) montos.push(...Object.values(cotizacion.celdas))
  for (const version of versiones ?? []) {
    if (version.total) montos.push(version.total)
  }
  return montos
}

// Lo que el monto lleva de más con su moneda, adelante o atrás del número («USD», «Bs»): con eso se ocultan también las cifras que no están
// tal cual se armaron (un texto que reescribió el asistente de IA: «USD 21,300»).
function monedasDe(montos: readonly MontoDelArte[]): string[] {
  const monedas = new Set<string>()
  for (const { conMoneda, sinMoneda } of montos) {
    const donde = sinMoneda === '' ? -1 : conMoneda.indexOf(sinMoneda)
    if (donde < 0) continue
    for (const parte of [conMoneda.slice(0, donde), conMoneda.slice(donde + sinMoneda.length)]) {
      const moneda = parte.trim()
      if (moneda !== '') monedas.add(moneda)
    }
  }
  return [...monedas].toSorted((a, b) => b.length - a.length)
}

const comoPatron = (texto: string) => texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

// El texto como se ve con el Modo Live: cada monto con su moneda cambia por el mismo sin ella (los más largos primero, para que uno no pise
// una parte de otro: «USD 1.000,00» dentro de «USD 21.000,00»); después, la moneda pegada a cualquier otra cifra se quita. Una moneda
// escrita de otro modo («US$», «dólares») no se reconoce.
export function ocultarMontos(texto: string, montos: readonly MontoDelArte[]): string {
  const pares = montos
    .filter((m) => m.conMoneda !== '' && m.conMoneda !== m.sinMoneda)
    .toSorted((a, b) => b.conMoneda.length - a.conMoneda.length)
  let oculto = texto
  for (const { conMoneda, sinMoneda } of pares) {
    oculto = oculto.replaceAll(conMoneda, sinMoneda)
  }
  for (const moneda of monedasDe(pares)) {
    const patron = comoPatron(moneda)
    oculto = oculto
      .replace(new RegExp(`${patron}[ \u00a0]?(?=[-−]?\\d)`, 'g'), '')
      .replace(new RegExp(`(?<=\\d)[ \u00a0]?${patron}`, 'g'), '')
  }
  return oculto
}
