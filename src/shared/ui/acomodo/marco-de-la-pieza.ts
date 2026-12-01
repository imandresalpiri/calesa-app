// El contorno de una pieza del lienzo: elegida, con el color primario; si no, al pasar el puntero.
export function marcoDeLaPieza(elegida: boolean): string {
  return elegida
    ? 'outline-2 outline-offset-2 outline-(--color-primario)'
    : 'hover:outline hover:outline-offset-2 hover:outline-(--color-line-strong)'
}
