'use client'

import { Check, Minus } from 'lucide-react'
import { useId } from 'react'
import { formatearFecha } from '@/shared/lib/fechas'
import { Button } from '@/shared/ui/button'
import { Modal } from '@/shared/ui/modal'
import { useRegional } from '@/shared/ui/regional'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import {
  motivoDelBotonDeMarcar,
  TEXTOS_DEL_ESTADO as TEXTOS,
  type EstadoDeLaCotizacion,
  type MarcaDeFinal,
  type RequisitoParaSerFinal,
} from '../../../entities/final/estado'
import { PANEL_MARCAR_FINAL } from '../../../entities/final/url'
import { useHayCambiosEnLaGuardada } from '../../hoja/components/menu-de-la-guardada/use-cambios-de-la-guardada'

function Requisitos({ requisitos }: { requisitos: RequisitoParaSerFinal[] }) {
  return (
    <div className="grid gap-1">
      <h3 className="font-semibold">{TEXTOS.requisitos}</h3>
      <ul aria-label={TEXTOS.requisitos} className="grid gap-1">
        {requisitos.map((r) => (
          <li
            key={r.clave}
            data-requisito={r.clave}
            data-cumplido={r.cumplido ? 'si' : 'no'}
            className="flex items-center gap-2"
          >
            {r.cumplido ? (
              <Check className="size-4 shrink-0" aria-hidden />
            ) : (
              <Minus className="size-4 shrink-0 text-(--color-ink-soft)" aria-hidden />
            )}
            <span className="min-w-0 flex-1">{TEXTOS[r.clave]}</span>
            <span className={r.cumplido ? 'text-(--color-ink-soft)' : 'font-medium'}>
              {r.cumplido ? TEXTOS.listo : TEXTOS.falta}
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

function LaFinal({ marca }: { marca: MarcaDeFinal | null }) {
  const { zonaHoraria } = useRegional()
  return (
    <>
      <p className="font-medium">{TEXTOS.final}</p>
      {marca === null ? null : (
        <p>{TEXTOS.marcadaPor(marca.por, formatearFecha(marca.el, { zona: zonaHoraria }))}</p>
      )}
      <p>{TEXTOS.vehiculoConSuLead}</p>
    </>
  )
}

// «Marcar final…»: cambia este panel por el de siempre (`?panel=marcar-final`), nunca un modal sobre otro. Apagado, con su motivo debajo.
function MarcarFinal({ motivo }: { motivo: string | null }) {
  const { abrir } = usePanelPorUrl(PANEL_MARCAR_FINAL)
  const hayCambios = useHayCambiosEnLaGuardada()
  const apagado = motivoDelBotonDeMarcar(motivo, hayCambios)
  const idDelMotivo = useId()
  return (
    <div className="grid justify-items-start gap-1">
      <Button
        className="min-h-11 md:min-h-9"
        disabled={apagado !== null}
        aria-describedby={apagado === null ? undefined : idDelMotivo}
        onClick={() => {
          abrir()
        }}
      >
        {TEXTOS.marcar}
      </Button>
      {apagado === null ? null : (
        <p id={idDelMotivo} className="text-(--color-ink-soft)">
          {apagado}
        </p>
      )}
    </div>
  )
}

export function ModalDeEstado({
  abierto,
  alCerrar,
  estado,
}: {
  abierto: boolean
  alCerrar: () => void
  estado: EstadoDeLaCotizacion
}) {
  const sinPermiso =
    estado.clase === 'preventa' &&
    estado.requisitos.some((r) => r.clave === 'permiso' && !r.cumplido)
  return (
    <Modal abierto={abierto} alCerrar={alCerrar} titulo={TEXTOS.titulo}>
      <div className="grid gap-4 text-(length:--text-sm)">
        {estado.clase === 'final' ? (
          <LaFinal marca={estado.marca} />
        ) : (
          <>
            <p>{TEXTOS.preventa}</p>
            <Requisitos requisitos={estado.requisitos} />
            {sinPermiso ? <p className="text-(--color-ink-soft)">{TEXTOS.pedido}</p> : null}
            {estado.boton === null ? null : <MarcarFinal motivo={estado.boton.motivo} />}
          </>
        )}
      </div>
    </Modal>
  )
}
