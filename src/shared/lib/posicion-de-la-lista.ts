import { CLAVE_DE_CURSOR } from './filtros/url'

// Las claves que los paneles escriben ellos mismos al abrirse y cerrarse (4-62): el drawer del lead se abre en `?lead=` y su pestaña y sus
// modales cambian `pestana`, `panel` y `eliminar` sin ser otra pantalla. Las comparten la vuelta del foco (`vuelta-del-foco.ts`) y la posición
// de la caja de la lista.
export const CLAVES_DE_LOS_PANELES = ['panel', 'eliminar', 'pestana', 'documento'] as const

type Parametros = Pick<URLSearchParams, 'toString'>

// Dónde está la lista: la ruta y su consulta, sin lo que escriben los paneles. Con ella se recuerda hasta dónde se desplazó la caja de la lista.
export function claveDeLaLista(ruta: string, parametros: Parametros): string {
  const sinPaneles = new URLSearchParams(parametros.toString())
  for (const clave of CLAVES_DE_LOS_PANELES) {
    sinPaneles.delete(clave)
  }
  const consulta = sinPaneles.toString()
  return consulta ? `${ruta}?${consulta}` : ruta
}

// Si entre dos URL cambió la página de la lista (otro cursor, o se fue): la caja vuelve arriba, como lo hacía la ventana con el enlace.
export function cambioElCursor(antes: Parametros, ahora: Parametros): boolean {
  const deAntes = new URLSearchParams(antes.toString()).get(CLAVE_DE_CURSOR)
  const deAhora = new URLSearchParams(ahora.toString()).get(CLAVE_DE_CURSOR)
  return deAntes !== deAhora
}
