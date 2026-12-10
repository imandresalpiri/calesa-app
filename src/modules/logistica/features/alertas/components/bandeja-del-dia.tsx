import type { Permisos } from '@/shared/lib/permisos'
import type { EstadoDeLaBandeja } from '../../../entities/alertas/estado-de-la-bandeja'
import { AvisoSinConexion } from './aviso-sin-conexion'
import { BandejaVacia } from './bandeja-vacia'
import { GrupoDeLaBandeja } from './grupo-de-la-bandeja'

type Props = {
  estado: EstadoDeLaBandeja
  permisos: Permisos
  ahora: Date
  zona: string
  origenId: string
}

// La bandeja del día de un origen: lo que le toca hoy a quien mira, por grupos (en orden de urgencia; dos columnas desde 64 rem) y con su acción. Server Component: sólo las filas llevan JS.
export function BandejaDelDia({ estado, permisos, ahora, zona, origenId }: Props) {
  return (
    <section
      aria-labelledby="bandeja-titulo"
      className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3"
    >
      <div className="flex min-h-7 min-w-0 items-center justify-between gap-3">
        <h2
          id="bandeja-titulo"
          className="text-(length:--text-lg) font-semibold text-(--color-ink)"
        >
          Bandeja del día
        </h2>
        <AvisoSinConexion />
      </div>
      {estado.tipo === 'vacia' ? (
        <BandejaVacia origenId={origenId} />
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-3 lg:grid-cols-[repeat(2,minmax(0,1fr))]">
          {estado.grupos.map((grupo) => (
            <GrupoDeLaBandeja
              key={grupo.grupo}
              grupo={grupo}
              permisos={permisos}
              ahora={ahora}
              zona={zona}
              origenId={origenId}
            />
          ))}
        </div>
      )}
    </section>
  )
}
