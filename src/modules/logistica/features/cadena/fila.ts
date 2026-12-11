// Las cuentas de la fila de la cadena (`/logistica`): a qué pastilla lleva una tecla, cuánto mueve la rueda y cuánto hay que correr la fila para ver una pastilla.
// Puro y sin dependencias: lo usa el componente de cliente que mueve la fila (`entities/cadena/resumen.ts` trae Zod y no debe viajar al navegador).

/** A qué tarjeta lleva una tecla desde la `actual`: ← → (sin dar la vuelta), Inicio y Fin. Nulo si la tecla no es de la fila. */
export function destinoEnLaFila(tecla: string, actual: number, total: number): number | null {
  if (total <= 0) return null
  switch (tecla) {
    case 'ArrowLeft':
      return Math.max(actual - 1, 0)
    case 'ArrowRight':
      return Math.min(actual + 1, total - 1)
    case 'Home':
      return 0
    case 'End':
      return total - 1
    default:
      return null
  }
}

export type Rueda = {
  deltaX: number
  deltaY: number
  // 0: píxeles; 1: líneas; 2: páginas.
  deltaMode: number
  // Con Ctrl la rueda acerca la página: no es de la fila.
  ctrlKey: boolean
}

export type CajaQueSeDesplaza = { scrollLeft: number; clientWidth: number; scrollWidth: number }

const PIXELES_POR_LINEA = 16

/**
 * Cuántos píxeles correr la fila de lado con un giro de la rueda hacia arriba o abajo. Nulo si el giro es de la página: la fila no desborda, ya está en el
 * extremo hacia el que se gira, o el gesto es de lado (eso lo hace el navegador).
 */
export function desplazamientoDeLaRueda(rueda: Rueda, caja: CajaQueSeDesplaza): number | null {
  if (rueda.ctrlKey || rueda.deltaY === 0 || Math.abs(rueda.deltaX) >= Math.abs(rueda.deltaY)) {
    return null
  }
  const maximo = caja.scrollWidth - caja.clientWidth
  // Un píxel de tolerancia, como `desbordeHorizontal()`.
  if (maximo <= 1) return null
  if (rueda.deltaY < 0 && caja.scrollLeft <= 1) return null
  if (rueda.deltaY > 0 && caja.scrollLeft >= maximo - 1) return null
  const unidad =
    rueda.deltaMode === 1 ? PIXELES_POR_LINEA : rueda.deltaMode === 2 ? caja.clientWidth : 1
  return rueda.deltaY * unidad
}

type Lados = { left: number; right: number }

/** Cuánto correr la fila para que la tarjeta se vea, dejando `margen` a los lados (ahí van las flechas); 0 si ya se ve. */
export function corrimientoParaVer(caja: Lados, tarjeta: Lados, margen = 0): number {
  const porLaIzquierda = tarjeta.left - margen - caja.left
  if (porLaIzquierda < 0) return porLaIzquierda
  const porLaDerecha = tarjeta.right + margen - caja.right
  // Una tarjeta más ancha que la caja muestra su comienzo.
  return porLaDerecha > 0 ? Math.min(porLaDerecha, porLaIzquierda) : 0
}
