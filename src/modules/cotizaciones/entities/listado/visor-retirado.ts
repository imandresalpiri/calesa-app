// La imagen de una tarjeta (la de la lista y la de las fichas) no tiene visor: un enlace guardado que lo nombre (`?visor=imagen-de-la-lista-<id>`,
// `portada-de-la-lista-<id>` o `imagen-de-la-ficha-<id>`) no abre nada y se quita de la URL.
export const esVisorRetirado = (clave: string | null): boolean =>
  clave !== null && /^(imagen|portada)-de-la-(lista|ficha)-/.test(clave)
