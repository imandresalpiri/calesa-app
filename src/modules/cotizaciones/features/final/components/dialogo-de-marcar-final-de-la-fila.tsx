'use client'

import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { usePanelDeFila } from '@/shared/ui/use-panel-de-fila'
import { useUltimo } from '@/shared/ui/use-ultimo'
import {
  CLAVE_DE_LA_FILA,
  MENSAJE_DE_LA_FILA_NO_DISPONIBLE,
} from '../../../entities/accion-de-fila-en-la-url'
import { PANEL_MARCAR_FINAL } from '../../../entities/final/url'
import { ConfirmarMarcarFinalDiferido } from './diferidos'

type Props = {
  // Lo que se sabe de la cotización nombrada en `?para=`: su número y si es privada. Nulo si no está en la página o no se ofrece.
  de: (id: string) => { numero: number; privada: boolean } | null
  // Quien lee sus filas fuera de la página (las tarjetas de una ficha) se entera.
  alHecho?: () => void
}

// La confirmación de «Marcar final» del listado: uno por pantalla, en `?panel=marcar-final&para=<id>`. Se revisa una vez al llegar (una cotización que no está en la página o que
// ya no se ofrece: avisa y limpia la URL, `useRevisionAlAbrir`) y se pide al abrirse por primera vez. Es el mismo diálogo de la guardada: al entrar, `marcarFinal` revalida
// `/cotizaciones` y la lista se vuelve a dibujar.
export function DialogoDeMarcarFinalDeLaFila({ de, alHecho }: Props) {
  const panel = usePanelDeFila(PANEL_MARCAR_FINAL, CLAVE_DE_LA_FILA, [], (fila) =>
    fila === null || de(fila) === null ? MENSAJE_DE_LA_FILA_NO_DISPONIBLE : null,
  )
  const numero = panel.fila === null ? null : (de(panel.fila)?.numero ?? null)
  const privada = panel.fila === null ? false : de(panel.fila)?.privada === true
  // Lo último nombrado se conserva mientras el diálogo se cierra (valores primitivos: `useUltimo` pide un dato estable).
  const idMostrado = useUltimo(panel.abierto ? panel.fila : null)
  const numeroMostrado = useUltimo(panel.abierto ? numero : null)
  const montar = useAbiertoAlgunaVez(panel.abierto)
  if (!montar || idMostrado === null || numeroMostrado === null) {
    return null
  }
  return (
    // La `key`: lo escrito o elegido para una fila no pasa a otra (tampoco si se cerró con «atrás»).
    <ConfirmarMarcarFinalDiferido
      key={idMostrado}
      abierto={panel.abierto}
      alCerrar={panel.cerrar}
      id={idMostrado}
      numero={numeroMostrado}
      privada={privada}
      alHecho={alHecho}
      focoAlCerrar={() => menuDeLaFila(idMostrado)}
    />
  )
}

// El «⋯» de esa fila (la tabla y las tarjetas lo dibujan las dos: se busca el que se ve): a él vuelve el foco al cerrar.
function menuDeLaFila(id: string): HTMLElement | boolean {
  const menus = document.querySelectorAll<HTMLElement>(`[data-mas-acciones="${id}"]`)
  return Array.from(menus).find((menu) => menu.offsetParent !== null) ?? true
}
