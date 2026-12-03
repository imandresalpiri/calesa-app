import { Aviso } from '@/shared/ui/aviso'
import { Button } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'
import type { LecturaParaMover } from '../hooks/use-para-mover'

// «Qué falta» mientras llega (su código o su lectura): la línea de estado y dos renglones, del mismo alto que lo que viene.
export function EsqueletoDeQueFalta() {
  return (
    <div role="status" aria-busy="true" aria-label="Cargando lo que falta" className="grid gap-2">
      <div className="h-5" />
      <Skeleton className="h-16" />
      <Skeleton className="h-16" />
    </div>
  )
}

// La lectura que todavía no está: cargando, o su error con «Reintentar» (sin permiso no hay qué reintentar).
export function EstadoDeLaLectura({
  lectura,
  reintentar,
}: {
  lectura: Exclude<LecturaParaMover, { tipo: 'listo' }>
  reintentar: () => void
}) {
  if (lectura.tipo === 'cargando') return <EsqueletoDeQueFalta />
  return (
    <div className="grid gap-2">
      <Aviso tono={lectura.error.codigo === 'sin_permiso' ? 'info' : 'peligro'}>
        <p>{lectura.error.mensaje}</p>
      </Aviso>
      {lectura.error.codigo === 'sin_permiso' ? null : (
        <div>
          <Button variant="outline" onClick={reintentar}>
            Reintentar
          </Button>
        </div>
      )}
    </div>
  )
}
