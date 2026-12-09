// Lo que se mide del botón del valor al abrir la edición, una sola vez (nunca por render ni por celda montada). La entrada cubre toda la celda
// (`ENTRADA_*` en `clases.ts`): para que la cifra no se mueva al abrir, su relleno derecho deja el final del texto donde estaba en el botón; y en un par,
// la columna del lado que se edita guarda su ancho (`--xcell-abierta` en `xcell.css`) para que el otro lado no se corra.
export type MedidaDeLaEdicion = {
  // El relleno derecho de la entrada, en px.
  fin: number
  // Lo que ocupaba el lado en su columna (el botón y su margen), en px.
  columna: number
}

// El relleno derecho con el que la cifra de la entrada termina donde terminaba la del botón: del borde derecho de la celda (la entrada lo cubre) se
// descuentan el borde de la entrada y el final del texto del botón (su borde derecho menos su relleno). Nunca negativo.
export function finDeLaCifra(
  raizRight: number,
  botonRight: number,
  rellenoDerecho: number,
  borde = 2,
): number {
  return Math.max(0, raizRight - borde - (botonRight - rellenoDerecho))
}

// La medida del botón dentro de su celda; nula si no está en una (no pasa en la hoja).
export function medirLaEdicion(boton: HTMLElement): MedidaDeLaEdicion | null {
  const raiz = boton.closest('[data-xcell]')
  if (raiz === null) {
    return null
  }
  const estilo = getComputedStyle(boton)
  const caja = boton.getBoundingClientRect()
  return {
    fin: finDeLaCifra(
      raiz.getBoundingClientRect().right,
      caja.right,
      Number.parseFloat(estilo.paddingRight) || 0,
    ),
    columna: caja.width + (Number.parseFloat(estilo.marginInlineStart) || 0),
  }
}
