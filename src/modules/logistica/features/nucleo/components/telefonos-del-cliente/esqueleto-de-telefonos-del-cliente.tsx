import { Skeleton } from '@/shared/ui/skeleton'
import { CAJA_DEL_CLIENTE, RENGLON_DEL_TELEFONO } from './estilos'

// El lugar del bloque «Cliente» mientras llega: del mismo ancho y alto (los dos renglones), para que la cabecera no salte. Compatible con servidor.
export function EsqueletoDeTelefonosDelCliente() {
  return (
    <div
      aria-busy="true"
      aria-label="Cargando los teléfonos del cliente"
      className={CAJA_DEL_CLIENTE}
    >
      <div className="flex h-5 items-center">
        <Skeleton className="h-4 w-40" />
      </div>
      <div className={RENGLON_DEL_TELEFONO}>
        <Skeleton className="h-5 w-full max-w-56" />
      </div>
    </div>
  )
}
