'use client'

import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { usePanelDeFila } from '@/shared/ui/use-panel-de-fila'
import { useUltimo } from '@/shared/ui/use-ultimo'
import {
  CLAVE_DE_LA_FILA,
  MENSAJE_DE_LA_FILA_NO_DISPONIBLE,
} from '../../../entities/accion-de-fila-en-la-url'
import { PANEL_QUITAR_FINAL } from '../../../entities/final/url'
import { ConfirmarQuitarFinalDiferido } from './diferidos'

type Props = {
  // La cotización nombrada en `?para=`: su número y su versión. Nulo si no está en la página o no se ofrece.
  de: (id: string) => { numero: number; actualizadoEn: string } | null
  alHecho?: () => void
}

type Mostrada = { id: string; numero: number; actualizadoEn: string }

// Lo último nombrado se conserva mientras el diálogo se cierra (valores primitivos: `useUltimo` pide un dato estable).
function useMostrada(id: string | null, cotizacion: ReturnType<Props['de']>): Mostrada | null {
  const idMostrado = useUltimo(id)
  const numero = useUltimo(cotizacion?.numero ?? null)
  const actualizadoEn = useUltimo(cotizacion?.actualizadoEn ?? null)
  return idMostrado === null || numero === null || actualizadoEn === null
    ? null
    : { id: idMostrado, numero, actualizadoEn }
}

// «Quitar final…» desde el «⋯» de una fila del listado o de una ficha: uno por pantalla, en `?panel=quitar-final&para=<id>`. El mismo diálogo de la guardada.
export function DialogoDeQuitarFinalDeLaFila({ de, alHecho }: Props) {
  const panel = usePanelDeFila(PANEL_QUITAR_FINAL, CLAVE_DE_LA_FILA, [], (fila) =>
    fila === null || de(fila) === null ? MENSAJE_DE_LA_FILA_NO_DISPONIBLE : null,
  )
  const id = panel.abierto ? panel.fila : null
  const mostrada = useMostrada(id, id === null ? null : de(id))
  const montar = useAbiertoAlgunaVez(panel.abierto)
  if (!montar || mostrada === null) {
    return null
  }
  return (
    // La `key`: lo escrito o elegido para una fila no pasa a otra (tampoco si se cerró con «atrás»).
    <ConfirmarQuitarFinalDiferido
      key={mostrada.id}
      abierto={panel.abierto}
      alCerrar={panel.cerrar}
      id={mostrada.id}
      numero={mostrada.numero}
      actualizadoEn={mostrada.actualizadoEn}
      alHecho={alHecho}
      focoAlCerrar={() => {
        const menus = document.querySelectorAll<HTMLElement>(`[data-mas-acciones="${mostrada.id}"]`)
        return Array.from(menus).find((menu) => menu.offsetParent !== null) ?? true
      }}
    />
  )
}
