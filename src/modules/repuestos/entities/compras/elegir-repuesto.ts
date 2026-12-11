// La lista de repuestos de la compra (los ítems vivos del proyecto, a lo más 200 que ya leyó la página): el buscador filtra en el navegador, sin pedir nada. Puro.

export type RepuestoParaElegir = { id: string; descripcion: string }

const sinMarcas = (texto: string) =>
  texto.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('es').replace(/\s+/g, ' ').trim()

/** Los repuestos cuya descripción contiene lo escrito (sin distinguir mayúsculas ni tildes); sin texto, todos y en su orden. */
export function filtrarRepuestos<T extends RepuestoParaElegir>(
  repuestos: readonly T[],
  texto: string,
): T[] {
  const buscado = sinMarcas(texto)
  if (buscado === '') return [...repuestos]
  return repuestos.filter((r) => sinMarcas(r.descripcion).includes(buscado))
}
