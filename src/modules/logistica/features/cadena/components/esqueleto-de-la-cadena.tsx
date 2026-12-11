import { Skeleton } from '@/shared/ui/skeleton'
import { CAJA_DE_LA_CABECERA, CAJA_DEL_BUSCADOR } from './cabecera-de-la-cadena'
import { ANCHO_DE_LA_PASTILLA, CAJA_DE_LA_FILA } from './caja-de-la-fila'

// Mientras llega el número de cada fase: seis pastillas en su fila, del alto de las de verdad. Fijo: no depende de lo que venga.
export function EsqueletoDeLaFila() {
  return (
    <div aria-busy="true" aria-label="Cargando la cadena" className={CAJA_DE_LA_FILA}>
      <div className="flex min-w-0 flex-1 items-center gap-4 overflow-hidden p-0.5">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className={`h-11 rounded-full md:h-8 ${ANCHO_DE_LA_PASTILLA}`} />
        ))}
      </div>
    </div>
  )
}

// La cadena entera antes de saber el origen: la cabecera (título y «Dónde está») y la fila.
export function EsqueletoDeLaCadena() {
  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3">
      <div aria-hidden className={CAJA_DE_LA_CABECERA}>
        <div className="flex min-h-7 items-center">
          <Skeleton className="h-4 w-16" />
        </div>
        <div className={CAJA_DEL_BUSCADOR}>
          <Skeleton className="h-11 w-full md:h-9" />
        </div>
      </div>
      <EsqueletoDeLaFila />
    </div>
  )
}
