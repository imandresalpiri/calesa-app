'use client'

import { cn } from 'cn'
import type { Categoria, LayoutActivo, OrigenResumen } from '@/modules/origenes/client'
import { ValorMostrado } from '@/shared/ui/campos'
import { useRegional } from '@/shared/ui/regional'
import { datosClaveDelVehiculo } from '../../../../entities/datos-clave-del-vehiculo'
import type { Vehiculo } from '../../../../entities/vehiculo'
import { CopiarElVin } from './copiar-el-vin'

type Props = {
  vehiculo: Vehiculo
  origen: OrigenResumen
  categorias: readonly Categoria[]
  layout: LayoutActivo
}

// Los datos clave del origen en tarjetitas: rótulo chico gris y valor grande. El VIN ocupa la fila entera (17 caracteres) y se copia con un toque.
export function DatosClaveDeLaFichaCompleta({ vehiculo, origen, categorias, layout }: Props) {
  const { locale, zonaHoraria } = useRegional()
  const datos = datosClaveDelVehiculo(layout.datosClave, vehiculo, {
    tipoDeOrigen: origen.tipo,
    campos: layout.campos,
    categorias,
    locale,
    zona: zonaHoraria,
  })
  if (datos.length === 0) return null
  return (
    <dl aria-label="Datos clave" className="grid grid-cols-2 gap-2">
      {datos.map((dato) => {
        const esElVin = dato.clave === 'vin'
        return (
          <div
            key={dato.clave}
            className={cn(
              'grid min-w-0 content-start gap-0.5 rounded-(--radius-sm) border border-(--color-line) bg-(--color-paper-dim) p-3',
              esElVin && 'col-span-full',
            )}
          >
            <dt className="text-(length:--text-xs) text-(--color-ink-soft)">{dato.etiqueta}</dt>
            <dd className="flex min-w-0 items-center justify-between gap-2 text-(length:--text-lg) font-semibold text-(--color-ink) tabular-nums">
              <span className="min-w-0 break-words">
                <ValorMostrado valor={dato.valor} />
              </span>
              {esElVin && vehiculo.vin ? <CopiarElVin vin={vehiculo.vin} /> : null}
            </dd>
          </div>
        )
      })}
    </dl>
  )
}
