'use client'

import { cn } from 'cn'
import type { CampoDeLayout, Categoria, OrigenResumen } from '@/modules/origenes/client'
import { useRegional } from '@/shared/ui/regional'
import { gruposDeLaFichaCompleta } from '../../../../entities/ficha-completa'
import type { Vehiculo } from '../../../../entities/vehiculo'
import { ValorDeLaFicha } from './valor-de-la-ficha'

type Props = {
  vehiculo: Vehiculo
  origen: OrigenResumen
  categorias: readonly Categoria[]
  campos: readonly CampoDeLayout[]
}

// Todos los datos del vehículo, un grupo tras otro (un solo nivel de secciones): su título y sus campos en 2 columnas (3 desde 64 rem), con el rótulo
// arriba y el valor abajo.
export function GruposDeLaFichaCompleta({ vehiculo, origen, categorias, campos }: Props) {
  const { locale, zonaHoraria } = useRegional()
  const grupos = gruposDeLaFichaCompleta(vehiculo, {
    tipoDeOrigen: origen.tipo,
    campos,
    categorias,
    locale,
    zona: zonaHoraria,
  })
  return grupos.map((grupo) => (
    <section key={grupo.id} aria-label={grupo.titulo} className="grid min-w-0 gap-3">
      <h3 className="border-b border-(--color-line) pb-1 text-(length:--text-base) font-semibold break-words text-(--color-ink)">
        {grupo.titulo}
      </h3>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-4 lg:grid-cols-3">
        {grupo.datos.map((dato) => (
          <div
            key={dato.clave}
            className={cn('grid min-w-0 content-start gap-0.5', dato.aLoAncho && 'col-span-full')}
          >
            <dt className="text-(length:--text-xs) break-words text-(--color-ink-soft)">
              {dato.etiqueta}
            </dt>
            <dd className="min-w-0 text-(length:--text-base) break-words text-(--color-ink)">
              <ValorDeLaFicha dato={dato} />
            </dd>
          </div>
        ))}
      </dl>
    </section>
  ))
}
