// Los specs que comparan una lista exacta de textos (`toHaveText([…])`, `toEqual([…])`): un texto nuevo en su pantalla los rompe sin que
// ningún localizador lo nombre (`«Modo Live»` en el menú, y el spec esperaba el menú de antes). Puro; se prueba en
// `e2e-afectados-listas.test.ts`.
import { esTextoVisible } from './textos.mjs'

const LISTA = /\.(?:toHaveText|toEqual|toStrictEqual)\(\s*\[([^\]]{1,800})\]/g
const LITERAL = /(['"`])((?:\\.|(?!\1)[^\\\n])*)\1/g

/** ¿Compara el archivo una lista exacta cuyos elementos son textos que se ven? (`['Reglas', 'Identidad']`, no `[]` ni `['dueno']`). */
export function comparaUnaListaExacta(texto) {
  for (const lista of texto.matchAll(LISTA))
    for (const literal of (lista[1] ?? '').matchAll(LITERAL))
      if (esTextoVisible(literal[2] ?? '')) return true
  return false
}

/**
 * Los textos que se ven en un archivo que compara una lista exacta (vacío si no compara ninguna): con ellos se reconoce de qué menú o
 * lista habla (`['Empresa', 'Equipo']` en una tabla del spec, y `toHaveText([...secciones])` más abajo).
 */
export function textosDeLasListas(texto) {
  const textos = new Set()
  if (!comparaUnaListaExacta(texto)) return textos
  for (const literal of texto.matchAll(LITERAL))
    if (esTextoVisible(literal[2] ?? '')) textos.add(literal[2] ?? '')
  return textos
}
