'use client'

import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { formatearFecha } from '@/shared/lib/fechas'
import { Button } from '@/shared/ui/button'
import { TarjetaDeAjustes } from '@/shared/ui/tarjetas-de-ajustes'
import type { FilaDeLaHoja } from '../../../entities/items/hoja'
import type { LlegadaDelVehiculo } from '../../../entities/items/resuelta'
import type { HuecoDeLaHoja } from './hueco-de-la-hoja'

type Props = {
  fila: FilaDeLaHoja
  // El popover «Transporte del repuesto» (lo dibuja `logistica`); sin él, el transporte sólo se lee.
  transporte: HuecoDeLaHoja['transporte'] | undefined
  editable: boolean
  llegadaDelVehiculo: LlegadaDelVehiculo | null
  apVenceEl: string | null
}

const VACIO = <span className="text-(--color-ink-faint)">—</span>

function Dato({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div className="grid min-w-0 content-start gap-0.5" data-dato-del-transporte={etiqueta}>
      <dt className="text-(length:--text-xs) font-medium text-(--color-ink-soft)">{etiqueta}</dt>
      <dd className="min-w-0 text-(length:--text-sm) [overflow-wrap:anywhere]">{children}</dd>
    </div>
  )
}

function fecha(iso: string | null | undefined, conElVehiculo: boolean): ReactNode {
  if (iso !== null && iso !== undefined)
    return <span className="tabular-nums">{formatearFecha(iso)}</span>
  return conElVehiculo ? 'Con el vehículo' : VACIO
}

function ContenedorYFechas({
  fila,
  llegadaDelVehiculo,
  apVenceEl,
}: Pick<Props, 'fila' | 'llegadaDelVehiculo' | 'apVenceEl'>) {
  const t = fila.transporte
  const conElVehiculo = t?.sigueAlVehiculo === true
  return (
    <div className="@container min-w-0" data-transporte-del-item>
      {conElVehiculo ? (
        <p className="mb-2 text-(length:--text-sm) text-(--color-ink-soft)">
          Viaja con el vehículo.
        </p>
      ) : null}
      <dl className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-x-3 gap-y-2 @md:grid-cols-2">
        <Dato etiqueta="Contenedor">{numeroDelContenedor(t, conElVehiculo)}</Dato>
        <Dato etiqueta="Salida">{fecha(t?.zarpeEl, conElVehiculo)}</Dato>
        <Dato etiqueta="Llegada estimada">{fecha(t?.etaEl, conElVehiculo)}</Dato>
        <Dato etiqueta="Llegada">{fecha(t?.arriboEl, conElVehiculo)}</Dato>
        <Dato etiqueta="Llegada del vehículo">
          <LlegadaDelVehiculoEnTexto llegada={llegadaDelVehiculo} />
        </Dato>
        <Dato etiqueta="Vencimiento AP">{fecha(apVenceEl, false)}</Dato>
      </dl>
    </div>
  )
}

function numeroDelContenedor(t: FilaDeLaHoja['transporte'], conElVehiculo: boolean): ReactNode {
  return t?.contenedor?.numero ?? (conElVehiculo ? 'Con el vehículo' : VACIO)
}

function LlegadaDelVehiculoEnTexto({ llegada }: { llegada: LlegadaDelVehiculo | null }) {
  if (llegada === null) return VACIO
  return (
    <span className="tabular-nums">
      {formatearFecha(llegada.fecha)}
      {llegada.estimada ? <span className="text-(--color-ink-soft)"> (estimada)</span> : null}
    </span>
  )
}

// Con el popover abierto, Esc lo cierra a él y no llega al panel que lo aloja: el popover no toma el foco (sigue en «Editar»), así que Esc iría al panel. Se atiende en captura, antes que Base UI.
function useEscCierraElPopover(abierto: boolean, cerrar: () => void) {
  useEffect(() => {
    if (!abierto) return
    const alPulsar = (evento: KeyboardEvent) => {
      if (evento.key !== 'Escape') return
      evento.stopPropagation()
      cerrar()
    }
    window.addEventListener('keydown', alPulsar, true)
    return () => {
      window.removeEventListener('keydown', alPulsar, true)
    }
  }, [abierto, cerrar])
}

// El transporte del ítem: contenedor, salida, llegada estimada y llegada (o que viaja con el vehículo), con «Editar» que abre el mismo popover que la tabla; debajo, la llegada del vehículo y el
// vencimiento AP del proyecto, que sólo se leen. Sin popover (o sin permiso para editar) no hay «Editar» y sólo se lee.
export function TransporteDelItem({
  fila,
  transporte,
  editable,
  llegadaDelVehiculo,
  apVenceEl,
}: Props) {
  const router = useRouter()
  const [ancla, setAncla] = useState<HTMLElement | null>(null)
  const cerrarElPopover = useCallback(() => {
    setAncla(null)
  }, [])
  useEscCierraElPopover(ancla !== null, cerrarElPopover)
  return (
    <TarjetaDeAjustes
      titulo="Transporte"
      densidad="compacta"
      acciones={
        transporte !== undefined && editable ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label="Editar el transporte"
            onClick={(evento) => {
              setAncla(evento.currentTarget)
            }}
          >
            Editar
          </Button>
        ) : null
      }
    >
      <ContenedorYFechas
        fila={fila}
        llegadaDelVehiculo={llegadaDelVehiculo}
        apVenceEl={apVenceEl}
      />
      {ancla !== null && transporte !== undefined
        ? transporte({
            fila,
            ancla,
            editable,
            alCerrar: cerrarElPopover,
            alGuardar: () => {
              router.refresh()
            },
          })
        : null}
    </TarjetaDeAjustes>
  )
}
