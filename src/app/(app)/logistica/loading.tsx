import { EsqueletoDeLaBarra } from './esqueleto-de-la-barra'
import { EsqueletoDeHoy } from './esqueleto-de-hoy'

export default function CargandoLogistica() {
  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
      <EsqueletoDeLaBarra />
      <EsqueletoDeHoy />
    </div>
  )
}
