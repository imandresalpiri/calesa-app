// Detector de la guarda «flotantes sin tapar» (`flotantes-sin-tapar.test.ts`): recibe el texto de un archivo de `src/` y devuelve dónde una barra pegada
// o fija ignora lo que flota en la app. Sólo lee texto; las excepciones y el recorrido de `src/` viven en el test.
//
// - Abajo: una clase con `sticky` o `fixed` más un `bottom-*` deja libre el lugar de los flotantes (`deja-libre-lo-flotante`,
//   `deja-libre-lo-flotante-por-dentro` o `--reserva-flotante-*`): nunca queda debajo del chat ni de «Copiar el enlace de esta página».
// - Arriba: una clase con `sticky` más un `top-*` va a `--alto-de-la-barra` (o `--topbar`, la misma medida): nunca queda debajo de la barra superior.

export type Hallazgo = { linea: number; motivo: string }

const LIBRES = /deja-libre-lo-flotante|--reserva-flotante-/
const A_LA_BARRA =
  /^(?:[\w-]+:|\[[^\]]+\]:)*top-(?:\[calc\(var\(|\()--(?:alto-de-la-barra|topbar)\b/

const ES_STICKY = /^(?:[^\s:]+:)*sticky$/
const ES_FIXED = /^(?:[^\s:]+:)*fixed$/
const ES_ABAJO = /^(?:[^\s:]+:)*-?bottom-/
const ES_ARRIBA = /^(?:[^\s:]+:)*-?top-/

// Las cadenas de texto del archivo (con sus comillas simples, dobles o de plantilla) y la línea donde empiezan.
function cadenas(texto: string): { valor: string; linea: number }[] {
  const salida: { valor: string; linea: number }[] = []
  const patron = /(['"`])((?:\\.|(?!\1)[^\\])*)\1/g
  for (const m of texto.matchAll(patron)) {
    salida.push({ valor: m[2] ?? '', linea: texto.slice(0, m.index).split('\n').length })
  }
  return salida
}

export function flotantesSinTapar(texto: string): Hallazgo[] {
  const halladas: Hallazgo[] = []
  for (const { valor, linea } of cadenas(texto)) {
    const fichas = valor.split(/\s+/).filter(Boolean)
    const sticky = fichas.some((f) => ES_STICKY.test(f))
    const fixed = fichas.some((f) => ES_FIXED.test(f))
    if ((sticky || fixed) && fichas.some((f) => ES_ABAJO.test(f)) && !LIBRES.test(valor)) {
      halladas.push({
        linea,
        motivo: `${fixed ? 'fixed' : 'sticky'} abajo sin \`deja-libre-lo-flotante\` ni \`--reserva-flotante-*\``,
      })
    }
    if (
      sticky &&
      fichas.some((f) => ES_ARRIBA.test(f)) &&
      !fichas.some((f) => ES_ARRIBA.test(f) && A_LA_BARRA.test(f))
    ) {
      halladas.push({ linea, motivo: 'sticky arriba sin `top` a `--alto-de-la-barra`' })
    }
  }
  return halladas
}
