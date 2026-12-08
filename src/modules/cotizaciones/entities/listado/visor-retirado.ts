// La imagen de la tarjeta de la lista no tiene visor: un enlace guardado que lo nombre (`?visor=imagen-de-la-lista-<id>` o `portada-de-la-lista-<id>`) no abre
// nada y se quita de la URL.
export const esVisorRetirado = (clave: string | null): boolean =>
  clave !== null && /^(imagen|portada)-de-la-lista-/.test(clave)
