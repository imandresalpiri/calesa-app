import { EsqueletoDeLaBandeja } from '@/modules/logistica/pantallas/alertas-esqueletos'
import { EsqueletoDeLaCadena } from '@/modules/logistica/pantallas/cadena-esqueletos'

// La caja de «Hoy» (`/logistica`): la cadena arriba y la bandeja del día debajo. La misma mientras carga, así nada salta.
export const CAJA_DE_HOY = 'grid min-w-0 grid-cols-[minmax(0,1fr)] gap-6'

export function EsqueletoDeHoy() {
  return (
    <div className={CAJA_DE_HOY}>
      <EsqueletoDeLaCadena />
      <EsqueletoDeLaBandeja />
    </div>
  )
}
