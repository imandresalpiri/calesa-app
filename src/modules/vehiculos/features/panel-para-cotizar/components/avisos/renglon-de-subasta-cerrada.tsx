'use client'

import { useRouter } from 'next/navigation'
import { accionesDelAvisoDeSubasta } from '../../../../entities/avisos-del-vehiculo'
import { pedidoParaResolver } from '../../../../entities/situacion'
import { situacionDelAviso, type DatosDelAviso } from '../../../../entities/subasta-cerrada'
import { useNoGanada } from '../../../situacion/hooks/use-no-ganada'
import { FechaDeSubasta } from '../../../subasta/components/fecha-de-subasta'
import { RefrescarDelAviso } from '../refrescar-del-aviso'
import { AccionDelAviso } from './accion-del-aviso'
import { MasAccionesDelAviso } from './mas-acciones-del-aviso'

type Props = {
  datos: DatosDelAviso
  // «La ganamos» abre el mover de logística en su modo (`?ganada=si`): lo arma `src/app` (`vehiculos` no conoce `logistica`).
  hrefLaGanamos: string | null
  sinRed: string | null
  // «Elegir otro vehículo»: el panel en «Cierre subasta», la lista de lo que todavía se puede ganar.
  alElegirOtro: () => void
}

const NOMBRE = 'Subasta cerrada'

// Cuándo cerró y en qué situación quedó; sin permiso para resolverla, a quién pedírselo.
function QueDiceLaSubasta({ datos }: { datos: DatosDelAviso }) {
  const situacion = situacionDelAviso(datos.situacion)
  return (
    <>
      <p>
        {datos.cierre ? (
          <>
            La subasta de este vehículo cerró el{' '}
            <FechaDeSubasta iso={datos.cierre} estadoDelPatio={datos.estadoDelPatio} detalle />.
          </>
        ) : (
          'La subasta de este vehículo ya cerró.'
        )}
        {situacion ? ` Situación: ${situacion}.` : ''}
      </p>
      {datos.situacion === 'sin_resolver' && !datos.puedeResolver ? (
        <p>{pedidoParaResolver(datos.nombreDelOrigen)}</p>
      ) : null}
    </>
  )
}

// El renglón «Subasta cerrada» del modal de los avisos: qué pasó y una acción a la vista (refrescar, con su confirmación en el mismo renglón; si no,
// «La ganamos»; si no, elegir otro), con las demás en su «⋯». Es información con salida: no frena guardar.
export function RenglonDeSubastaCerrada({ datos, hrefLaGanamos, sinRed, alElegirOtro }: Props) {
  const router = useRouter()
  const { marcar, enviando, conflicto, error } = useNoGanada({
    vehiculoId: datos.vehiculoId,
    origenId: datos.origenId,
    // Sólo si se logró: con un conflicto o un error el renglón sigue y lo dice.
    alLograrlo: () => {
      router.refresh()
    },
  })
  const { principal, secundarias } = accionesDelAvisoDeSubasta(datos)
  const hacer = {
    laGanamos: hrefLaGanamos,
    noLaGanamos: () => {
      void marcar(true)
    },
    elegirOtro: alElegirOtro,
  }
  return (
    <li data-aviso="subasta-cerrada" className="grid min-w-0 gap-2">
      <h3 className="font-semibold text-(--color-aviso-ink)">{NOMBRE}</h3>
      <QueDiceLaSubasta datos={datos} />
      {conflicto ? <p role="alert">{conflicto} No se cambió nada.</p> : null}
      {error ? <p role="alert">{error}</p> : null}
      {enviando ? <p role="status">Guardando…</p> : null}
      <div className="flex min-w-0 items-start gap-2">
        <div className="flex min-w-0 flex-1 flex-wrap items-start gap-2">
          {principal === 'refrescar' ? (
            <RefrescarDelAviso datos={datos} sinRed={sinRed} />
          ) : (
            <AccionDelAviso accion={principal} hacer={hacer} sinRed={sinRed} enviando={enviando} />
          )}
        </div>
        {secundarias.length > 0 ? (
          <MasAccionesDelAviso
            aviso={NOMBRE}
            acciones={secundarias}
            hacer={hacer}
            sinRed={sinRed}
            enviando={enviando}
          />
        ) : null}
      </div>
    </li>
  )
}
