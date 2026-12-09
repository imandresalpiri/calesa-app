import {
  estadoDeUnaGuardada,
  estadoDeUnaNueva,
  type MarcaDeFinal,
} from '../../../entities/final/estado'
import type { PropsDeUnHuecoDeLaGuardada } from '../../hoja/components/huecos'
import { EstadoDeLaCotizacionEnLaHoja } from './estado-de-la-cotizacion'

// El estado que dice el paso «Hoja», decidido en el servidor (como «Marcar final…»: al navegador no llegan los permisos).
export function EstadoDeLaNueva({
  permisos,
  ...elegido
}: {
  permisos: PropsDeUnHuecoDeLaGuardada['permisos']
  origenId: string
  vehiculo: boolean
  cliente: boolean
}) {
  return <EstadoDeLaCotizacionEnLaHoja estado={estadoDeUnaNueva(elegido, permisos)} />
}

export function EstadoDeLaGuardada({
  cotizacion,
  permisos,
  puedeGuardar,
  marca,
}: Pick<PropsDeUnHuecoDeLaGuardada, 'cotizacion' | 'permisos' | 'puedeGuardar'> & {
  marca: MarcaDeFinal | null
}) {
  return (
    <EstadoDeLaCotizacionEnLaHoja
      estado={estadoDeUnaGuardada(cotizacion, permisos, puedeGuardar, marca)}
    />
  )
}
