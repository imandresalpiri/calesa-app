import { puedeMarcarLaFinal, puedeQuitarLaFinal } from '../../../entities/final/acceso'
import type { PropsDeUnHuecoDeLaGuardada } from '../../hoja/components/huecos'
import { BotonMarcarFinal } from './boton-que-abre'
import { MarcarFinalDelMenu } from './marcar-final-del-menu'
import { QuitarFinalDelMenu } from './quitar-final-del-menu'

// El diálogo de marcar o de quitar la final de la guardada, y su línea del «⋯» (que el detalle no repite: el botón está a la vista). Quién lo ve se decide aquí, en el servidor (la página dibuja los
// huecos): al navegador llegan sólo el id, el número y la versión, sin los permisos ni `permisos.ts` (el JS en frío de `/cotizaciones/[id]` está al tope).
export function MarcarLaGuardadaFinal({ cotizacion, permisos }: PropsDeUnHuecoDeLaGuardada) {
  if (puedeQuitarLaFinal(cotizacion, permisos)) {
    return (
      <QuitarFinalDelMenu
        id={cotizacion.id}
        numero={cotizacion.numero}
        actualizadoEn={cotizacion.actualizadoEn}
      />
    )
  }
  if (!puedeMarcarLaFinal(cotizacion, permisos)) {
    return null
  }
  return (
    <MarcarFinalDelMenu
      id={cotizacion.id}
      numero={cotizacion.numero}
      privada={cotizacion.privada === true}
    />
  )
}

// El botón principal «Marcar final», a la vista en la cabecera de una preventa.
export function MarcarFinalALaVista({ cotizacion, permisos }: PropsDeUnHuecoDeLaGuardada) {
  return puedeMarcarLaFinal(cotizacion, permisos) ? <BotonMarcarFinal /> : null
}
