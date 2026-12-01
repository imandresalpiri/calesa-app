'use client'

import { Button } from '@/shared/ui/button'
import { Modal } from '@/shared/ui/modal'
import { textoDeLaPieza, type PiezaDeLaHoja } from '../../../../entities/diseno/pieza-de-la-hoja'
import type { RechazoDelEditor } from '../../hooks/use-revision-del-diseno'

type Props = {
  abierto: boolean
  alCerrar: () => void
  // Lo que `validarDiseno()` rechaza tras el último cambio; el cambio queda aplicado y se dice, sin apagar «Guardar».
  rechazo: RechazoDelEditor | null
  // Las frases de «se deduce restando».
  avisos: readonly string[]
  // «Ir a la pieza»: cierra el modal y elige la pieza (que abre su inspector).
  alIrALaPieza: (pieza: PiezaDeLaHoja) => void
}

export const TITULO_DE_LOS_AVISOS_DEL_DISENO = 'Avisos del diseño'
export const SIN_AVISOS_DEL_DISENO = 'El diseño no tiene avisos.'

const AVISO =
  'flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-(--radius-md) bg-(--color-aviso-soft) p-2 text-(length:--text-sm) text-(--color-aviso-ink)'

// Lo que la base no aceptaría al publicar y lo que se deduce restando, en un modal con su URL (`?panel=avisos-del-diseno`) abierto desde el botón de avisos de la barra.
// Ninguno bloquea nada (un borrador puede quedar sin publicar). El rechazo lleva «Ir a la pieza» si apunta a una pieza del lienzo.
export function ModalDeAvisosDelDiseno({
  abierto,
  alCerrar,
  rechazo,
  avisos,
  alIrALaPieza,
}: Props) {
  const pieza = rechazo?.enLaHoja?.tipo === 'pieza' ? rechazo.enLaHoja.pieza : null
  return (
    <Modal
      abierto={abierto}
      alCerrar={alCerrar}
      titulo={TITULO_DE_LOS_AVISOS_DEL_DISENO}
      ancho="amplio"
    >
      <ul data-avisos-del-diseno="" className="grid grid-cols-[minmax(0,1fr)] gap-2">
        {rechazo !== null ? (
          <li className={AVISO} data-aviso-del-diseno="rechazo">
            <span className="min-w-0 break-words">
              Revisa el diseño: {rechazo.mensaje}
              {rechazo.donde !== null ? ` (en «${rechazo.donde}»)` : ''}
            </span>
            {pieza !== null ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="min-h-11 md:min-h-8"
                data-ir-a-la-pieza={textoDeLaPieza(pieza)}
                onClick={() => {
                  alIrALaPieza(pieza)
                }}
              >
                Ir a la pieza
              </Button>
            ) : null}
          </li>
        ) : null}
        {avisos.map((aviso) => (
          <li key={aviso} className={AVISO} data-aviso-del-diseno="deduccion">
            <span className="min-w-0 break-words">{aviso}</span>
          </li>
        ))}
        {rechazo === null && avisos.length === 0 ? (
          <li className="text-(length:--text-sm) text-(--color-ink-soft)">
            {SIN_AVISOS_DEL_DISENO}
          </li>
        ) : null}
      </ul>
    </Modal>
  )
}
