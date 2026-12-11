/** La opción a la que lleva una flecha desde `activa` (-1: ninguna) en una lista de `total`. */
export function opcionTras(tecla: 'ArrowUp' | 'ArrowDown', activa: number, total: number): number {
  if (total === 0) return -1
  if (activa < 0) return tecla === 'ArrowDown' ? 0 : total - 1
  const paso = tecla === 'ArrowDown' ? 1 : -1
  return (activa + paso + total) % total
}
