// El JSON de la semilla del cotizador: leerlo sin perder dígitos y escribirlo estable. Puro.
//
// Un número que pasa por un double de JavaScript puede cambiar (`11.680000` → `11.68`, `0.14940000000000001` → `0.1494`): `analizar()` deja
// tal cual (`JSON.rawJSON`, Node 24) todo número cuyo texto no es el que JavaScript escribiría, y `JSON.stringify` lo devuelve igual.

/** El texto JSON con sus números tal cual. */
export function analizar(texto) {
  return JSON.parse(texto, (_clave, valor, contexto) =>
    typeof valor === 'number' && contexto?.source !== undefined && String(valor) !== contexto.source
      ? JSON.rawJSON(contexto.source)
      : valor,
  )
}

/** Un número de `analizar()` (tal cual o no) como número, para ordenar. */
export function comoNumero(valor) {
  if (typeof valor === 'number') return valor
  if (JSON.isRawJSON(valor)) return Number(JSON.stringify(valor))
  return Number.NaN
}

const esContenedor = (v) => v !== null && typeof v === 'object' && !JSON.isRawJSON(v)
const vacio = (v) => (Array.isArray(v) ? v.length === 0 : Object.keys(v).length === 0)

/**
 * El JSON con un elemento (o una clave) por línea hasta `profundidad` niveles; de ahí para adentro, en una línea. Así un cambio en la demo es
 * una línea del diff: un nodo, una sección, una celda, una fila.
 */
export function formatear(valor, profundidad, sangria = '') {
  if (!esContenedor(valor) || vacio(valor) || profundidad <= 0) return JSON.stringify(valor)
  const adentro = sangria + '  '
  const partes = Array.isArray(valor)
    ? valor.map((v) => adentro + formatear(v, profundidad - 1, adentro))
    : Object.entries(valor).map(
        ([k, v]) => `${adentro}${JSON.stringify(k)}: ${formatear(v, profundidad - 1, adentro)}`,
      )
  const [abre, cierra] = Array.isArray(valor) ? ['[', ']'] : ['{', '}']
  return `${abre}\n${partes.join(',\n')}\n${sangria}${cierra}`
}

/**
 * La ruta del primer texto (clave o valor) que trae `$j$`, el delimitador de los bloques de la semilla: con él adentro el SQL se cortaría.
 * Devuelve `null` si no hay ninguno.
 */
export function rutaConDelimitador(valor, ruta = '') {
  if (typeof valor === 'string') return valor.includes('$j$') ? ruta || '(raíz)' : null
  if (!esContenedor(valor)) return null
  for (const [k, v] of Object.entries(valor)) {
    const aqui = Array.isArray(valor) ? `${ruta}[${k}]` : ruta ? `${ruta}.${k}` : k
    if (k.includes('$j$')) return aqui
    const r = rutaConDelimitador(v, aqui)
    if (r !== null) return r
  }
  return null
}
