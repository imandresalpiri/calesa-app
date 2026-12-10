// «A-12»: como lo escribe la base en sus mensajes («S-N»). En el núcleo: lo dicen los comprobantes y quitar la final.
export function numeroDeComprobante(serie: string, numero: number): string {
  return `${serie}-${String(numero)}`
}
