'use client'

import { useId } from 'react'
import { Button } from '@/shared/ui/button'
import { Campo } from '@/shared/ui/campo'
import { Popover, PopoverContent, PopoverDescription, PopoverTitle } from '@/shared/ui/popover'
import { useTransporteDelRepuesto } from '../hooks/use-transporte-del-repuesto'

// El transporte de un repuesto como lo lee la tabla de su proyecto (lo arma `src/app` desde la fila resuelta: `logistica` no importa `repuestos`).
export type TransporteDelRepuesto = {
  actualizadoEn: string
  sigueAlVehiculo: boolean
  contenedor: { numero: string; actualizadoEn: string } | null
  embarque: { actualizadoEn: string } | null
  // ISO `AAAA-MM-DD`.
  zarpeEl: string | null
  etaEl: string | null
}

type Props = {
  repuestoId: string
  descripcion: string
  transporte: TransporteDelRepuesto | null
  // El botón de la celda que lo abrió: el popover sale pegado a él.
  ancla: HTMLElement
  // `repuestos.editar` y el proyecto abierto.
  editable: boolean
  alCerrar: () => void
  // Se guardó (o se cambió «Viaja con el vehículo»): la tabla vuelve a leer la fila.
  alGuardar: () => void
}

type Estado = ReturnType<typeof useTransporteDelRepuesto>

function Campos({ id, estado }: { id: string; estado: Estado }) {
  const { borrador, cambiar, puedeEscribir, sigue, fechasPropias } = estado
  return (
    <>
      <Campo
        nombre={`${id}-contenedor`}
        etiqueta="N.º de contenedor"
        value={borrador.contenedor}
        list={`${id}-contenedores`}
        maxLength={80}
        disabled={!puedeEscribir || sigue}
        onChange={(evento) => {
          cambiar({ contenedor: evento.target.value })
        }}
      />
      <datalist id={`${id}-contenedores`}>
        {estado.contenedores.map((c) => (
          <option key={c.id} value={c.numero} />
        ))}
      </datalist>
      <div className="grid grid-cols-2 gap-2">
        <Campo
          nombre={`${id}-salida`}
          etiqueta="Salida"
          type="date"
          value={borrador.zarpe}
          disabled={!puedeEscribir || !fechasPropias}
          onChange={(evento) => {
            cambiar({ zarpe: evento.target.value })
          }}
        />
        <Campo
          nombre={`${id}-eta`}
          etiqueta="Llegada estimada"
          type="date"
          value={borrador.eta}
          disabled={!puedeEscribir || !fechasPropias}
          onChange={(evento) => {
            cambiar({ eta: evento.target.value })
          }}
        />
      </div>
    </>
  )
}

function Avisos({ estado }: { estado: Estado }) {
  const nota = estado.sigue
    ? 'Va con el vehículo: contenedor y fechas son los suyos.'
    : estado.fechasPropias
      ? null
      : 'Las fechas son las del embarque del contenedor.'
  return (
    <>
      {nota === null ? null : (
        <p className="text-(length:--text-sm) text-(--color-ink-soft)">{nota}</p>
      )}
      {estado.enLinea ? null : (
        <p role="status" className="text-(length:--text-sm) text-(--color-ink-soft)">
          Sin conexión: el transporte no se puede guardar ahora.
        </p>
      )}
      {estado.error === null ? null : (
        <p role="alert" className="text-(length:--text-sm) text-(--color-peligro-ink)">
          {estado.error}
        </p>
      )}
    </>
  )
}

// «Transporte del repuesto» (`docs/GLOSARIO.md`): lo de la hoja «Pedidos» que vive en logística —N.º de contenedor, salida y llegada estimada— en un popover pegado a la celda que lo abrió.
// Las fechas son del embarque si el contenedor va en uno (sólo se leen) y todo es del vehículo si «Viaja con el vehículo». Guardar manda sólo lo que cambió, con las versiones que se leyeron.
export function TransporteDelRepuestoPopover({
  repuestoId,
  descripcion,
  transporte,
  ancla,
  editable,
  alCerrar,
  alGuardar,
}: Props) {
  const id = useId()
  const estado = useTransporteDelRepuesto({ repuestoId, transporte, editable, alCerrar, alGuardar })
  return (
    <Popover
      open
      onOpenChange={(abierto) => {
        if (!abierto) alCerrar()
      }}
    >
      <PopoverContent
        anchor={ancla}
        align="start"
        className="w-80 max-w-(--available-width) gap-3 p-3"
      >
        <div className="grid gap-0.5">
          <PopoverTitle>Transporte del repuesto</PopoverTitle>
          <PopoverDescription className="truncate text-(length:--text-sm)" title={descripcion}>
            {descripcion}
          </PopoverDescription>
        </div>
        <label className="flex min-h-11 items-center gap-2 text-(length:--text-sm) md:min-h-9">
          <input
            type="checkbox"
            checked={estado.sigue}
            disabled={!estado.puedeEscribir}
            onChange={(evento) => {
              estado.viajaConElVehiculo(evento.target.checked)
            }}
          />
          Viaja con el vehículo
        </label>
        <Campos id={id} estado={estado} />
        <Avisos estado={estado} />
        <div className="flex justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            className="min-h-11 md:min-h-9"
            onClick={alCerrar}
          >
            {editable ? 'Cancelar' : 'Cerrar'}
          </Button>
          {editable ? (
            <Button
              type="button"
              className="min-h-11 md:min-h-9"
              disabled={!estado.puedeEscribir || estado.sigue}
              onClick={estado.guardar}
            >
              Guardar
            </Button>
          ) : null}
        </div>
      </PopoverContent>
    </Popover>
  )
}
