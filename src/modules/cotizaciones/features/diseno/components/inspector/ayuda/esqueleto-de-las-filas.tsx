import { Skeleton } from '@/shared/ui/skeleton'

// El alto de la lista de filas del Live: el esqueleto, el error, el vacío y la lista miden lo mismo (se desplaza por dentro).
export const ALTO_DE_LAS_FILAS = 'h-64'
// La línea del tope, reservada aunque no se diga nada: el aviso no empuja lo de abajo.
export const LINEA_DEL_TOPE = 'min-h-10'

// Mientras llegan el código o las filas de la tabla, unas filas grises del mismo alto que la lista.
export function EsqueletoDeLasFilas() {
  return (
    <div aria-busy="true" aria-label="Cargando las filas" className="grid min-w-0 gap-2">
      <div
        className={`${ALTO_DE_LAS_FILAS} grid content-start gap-2 overflow-hidden rounded-(--radius-md) border border-(--color-line) p-2`}
      >
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-8 w-full" />
        ))}
      </div>
      <div className={LINEA_DEL_TOPE} />
    </div>
  )
}
