import { EsqueletoListado } from '@/shared/ui/esqueletos'
import { EsqueletoDeLaBarra } from '../esqueleto-de-la-barra'

export default function CargandoGastosDeLogistica() {
  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
      <EsqueletoDeLaBarra />
      <EsqueletoListado enCaja filas={8} columnas={5} />
    </div>
  )
}
