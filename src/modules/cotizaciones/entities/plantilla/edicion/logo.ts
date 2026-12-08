// «Cuál logo» del panel de una celda con «Contenido: Logo» (glosario «Variante del logo»): las opciones que se dibujan y el contenido que deja elegir una. Sin I/O.
import type { ContenidoDeLaCelda } from '../../cuadricula-de-la-tarjeta'
import { VARIANTE_OSCURA } from '../../variante-del-logo'

// La Principal: sin la clave `variante` en la celda.
export const ID_DEL_LOGO_PRINCIPAL = 'principal'

// Un logo de la empresa tal como lo lee la action del panel: los dos fijos aunque no tengan archivo (`url` nula) y las variantes propias.
export type LogoParaElegir = {
  readonly id: string
  readonly nombre: string
  readonly url: string | null
}

export type OpcionDelLogo = LogoParaElegir & {
  // El motivo por el que no se puede elegir; nulo, se elige.
  readonly apagada: string | null
  readonly elegida: boolean
}

export const SIN_LOGO_OSCURO = 'Sin logo para fondo oscuro: súbelo en Empresa.'

const ORDEN_DE_LAS_FIJAS: readonly string[] = [ID_DEL_LOGO_PRINCIPAL, VARIANTE_OSCURA]
const ordenDe = (id: string) => {
  const i = ORDEN_DE_LAS_FIJAS.indexOf(id)
  return i === -1 ? ORDEN_DE_LAS_FIJAS.length : i
}

// Las opciones en orden (los fijos primero, las propias como llegan) y si la variante de la celda ya no está: entonces ninguna va marcada. La oscura sin archivo va
// apagada con su motivo; la Principal sin archivo se elige igual (la celda queda vacía, como sin logo). Una propia sin archivo no se dibujaría: no es opción.
export function opcionesDelLogo(
  logos: readonly LogoParaElegir[],
  variante: string | undefined,
): { opciones: OpcionDelLogo[]; yaNoEsta: boolean } {
  const elegible = (l: LogoParaElegir) => l.id === ID_DEL_LOGO_PRINCIPAL || l.url !== null
  const visibles = logos
    .filter((l) => ORDEN_DE_LAS_FIJAS.includes(l.id) || l.url !== null)
    .map((l, i) => ({ l, i }))
    .sort((a, b) => ordenDe(a.l.id) - ordenDe(b.l.id) || a.i - b.i)
    .map(({ l }) => l)
  const elegida = variante ?? ID_DEL_LOGO_PRINCIPAL
  const yaNoEsta = !visibles.some((l) => l.id === elegida && elegible(l))
  return {
    opciones: visibles.map((l) => ({
      ...l,
      apagada: elegible(l) ? null : SIN_LOGO_OSCURO,
      elegida: !yaNoEsta && l.id === elegida,
    })),
    yaNoEsta,
  }
}

// El contenido de la celda al elegir un logo: la Principal va sin `variante`.
export function contenidoDelLogo(id: string): ContenidoDeLaCelda {
  return id === ID_DEL_LOGO_PRINCIPAL ? { tipo: 'logo' } : { tipo: 'logo', variante: id }
}
