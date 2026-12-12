import { EsqueletoDeLaCabecera } from '@/modules/repuestos/pantallas/proyectos-detalle'
import { EsqueletoListado } from '@/shared/ui/esqueletos'
import { Skeleton } from '@/shared/ui/skeleton'

// Lo que se ve mientras llega el proyecto: la cabecera (la misma tarjeta, con sus huecos), la barra de progreso, las pestañas y la hoja.
export function CargandoUnProyectoCuerpo() {
  return (
    <div className="grid gap-4">
      <EsqueletoDeLaCabecera />
      <Skeleton className="h-14 w-full" />
      <Skeleton className="h-9 w-80 max-w-full" />
      <EsqueletoListado filas={6} columnas={6} />
    </div>
  )
}

export default function CargandoUnProyecto() {
  return <CargandoUnProyectoCuerpo />
}
