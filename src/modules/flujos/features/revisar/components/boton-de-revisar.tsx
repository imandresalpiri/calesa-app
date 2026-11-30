'use client'

import { BotonDeAvisos } from '@/shared/ui/boton-de-avisos'
import { Modal } from '@/shared/ui/modal'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import type { FlujoParaConfigurar } from '../../../entities/flujo'
import { botonDeAvisosDelFlujo, NOMBRE_DEL_BOTON_DE_AVISOS } from '../../../entities/revisar/avisos'
import { useRevisarDelFlujo } from '../hooks/use-revisar-del-flujo'
import { FalloDeRevisar } from './fallo-de-revisar'
import { ListaDeAvisos } from './lista-de-avisos'

export const PANEL_DE_AVISOS_DEL_FLUJO = 'avisos-del-flujo'
const NOMBRE_DEL_FALLO = `${NOMBRE_DEL_BOTON_DE_AVISOS}: no se pudo revisar`

type Props = { flujo: FlujoParaConfigurar }

// El botón de «Revisar» en la barra del flujo (hueco `botonDeRevisar`, 5.12): un ícono de alerta con su número que abre en un modal por URL
// (`?panel=avisos-del-flujo`) la lista por nivel, con «Ir a la fase» en cada aviso de una fase. Sin avisos no se dibuja; mientras lee, tampoco (nada dice «sin
// avisos» antes de saber). Si la lectura falla, el botón lo dice y el modal ofrece «Reintentar». Lo leído viene de `<ProveedorDeRevisar>` (una sola lectura para
// el botón y el diagrama), que relee tras cada guardado. Sólo avisa y abre: nunca impide guardar. Cambiar de flujo lo vuelve a empezar.
export function BotonDeRevisar({ flujo }: Props) {
  return <Boton key={flujo.id} flujo={flujo} />
}

function Boton({ flujo }: Props) {
  const lectura = useRevisarDelFlujo()
  const panel = usePanelPorUrl(PANEL_DE_AVISOS_DEL_FLUJO)
  const boton =
    lectura.estado === 'leido' ? botonDeAvisosDelFlujo(lectura.avisos, lectura.hayMas) : null
  const falla = lectura.estado === 'fallo'
  return (
    <>
      {boton !== null ? (
        <BotonDeAvisos
          nombre={boton.nombre}
          tono={boton.tono}
          alAbrir={() => {
            panel.abrir()
          }}
          {...(boton.cantidad === null ? {} : { cantidad: boton.cantidad })}
        />
      ) : falla ? (
        <BotonDeAvisos
          nombre={NOMBRE_DEL_FALLO}
          tono="peligro"
          alAbrir={() => {
            panel.abrir()
          }}
        />
      ) : null}
      <Modal
        abierto={panel.abierto && lectura.estado !== 'leyendo'}
        alCerrar={panel.cerrar}
        titulo={NOMBRE_DEL_BOTON_DE_AVISOS}
        ancho="amplio"
      >
        <div
          aria-busy={lectura.releyendo || undefined}
          className="grid min-w-0 gap-2 text-(length:--text-sm)"
        >
          {lectura.error !== null ? <FalloDeRevisar alReintentar={lectura.reintentar} /> : null}
          {lectura.avisos.length > 0 ? (
            <ListaDeAvisos flujo={flujo} avisos={lectura.avisos} hayMas={lectura.hayMas} />
          ) : lectura.estado === 'leido' ? (
            <p className="text-(--color-ink-soft)">Todo en orden.</p>
          ) : null}
        </div>
      </Modal>
    </>
  )
}
