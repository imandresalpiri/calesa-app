'use client'

import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { useApertura } from '@/shared/ui/use-apertura'
import { usePanelDeFila } from '@/shared/ui/use-panel-de-fila'
import { useUltimo } from '@/shared/ui/use-ultimo'
import { CLAVE_DE_LA_FILA } from '../../../../entities/accion-de-fila-en-la-url'
import { PANEL_DE_COMPARTIR_DEL_VEHICULO } from '../../../../entities/tarjeta/compartir/url'
import { PanelDeCompartirDiferido } from './diferidos'

// Nunca rechaza al llegar: lo que no se ve lo dice el panel («No tienes acceso a este vehículo.» con «Cerrar»), no un aviso que cierra.
const sinMotivo = () => null

// «Compartir» de un vehículo (el «⋯» de cada fila y tarjeta del inventario y el de la ficha): uno por pantalla, en `?panel=compartir-vehiculo&para=<id del vehículo>`. Es
// el mismo panel que «Compartir cotización» (`PanelDeCompartir`), que lee con qué cotización abre y, sin ninguna, abre en las fotos. Se pide al abrirse por primera vez;
// cada apertura empieza de cero. Al cerrar, el foco vuelve al «⋯» de ese vehículo si se ve.
export function DialogoDeCompartirDelVehiculo() {
  const panel = usePanelDeFila(PANEL_DE_COMPARTIR_DEL_VEHICULO, CLAVE_DE_LA_FILA, [], sinMotivo)
  const apertura = useApertura(panel.abierto)
  const idMostrado = useUltimo(panel.abierto ? (panel.fila ?? '') : null)
  const montar = useAbiertoAlgunaVez(panel.abierto)
  if (!montar || idMostrado === null) {
    return null
  }
  return (
    <PanelDeCompartirDiferido
      key={apertura}
      abierto={panel.abierto}
      alCerrar={panel.cerrar}
      vehiculoId={idMostrado}
      focoAlCerrar={() => menuDelVehiculo(idMostrado)}
    />
  )
}

// El «⋯» de ese vehículo (la tabla y las tarjetas lo dibujan las dos: se busca el que se ve); si no hay, el foco vuelve a quien lo tenía.
function menuDelVehiculo(id: string): HTMLElement | boolean {
  const menus = document.querySelectorAll<HTMLElement>(`[data-mas-acciones="${CSS.escape(id)}"]`)
  return Array.from(menus).find((menu) => menu.offsetParent !== null) ?? true
}
