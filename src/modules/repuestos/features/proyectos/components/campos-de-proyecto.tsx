'use client'

import type { ReactNode } from 'react'
import { hayAcciones, type AccionesDeUnAviso } from '@/shared/lib/acciones-del-aviso'
import { AccionesDelAviso } from '@/shared/ui/acciones-del-aviso'
import { Campo } from '@/shared/ui/campo'
import { Label } from '@/shared/ui/label'
import { Textarea } from '@/shared/ui/textarea'
import type { OrigenDelProyecto } from '../../../entities/proyectos/borrador'
import type { EstadoDelFormulario } from '../../../entities/proyectos/cliente-del-formulario'
import { TipoDeProyecto } from './tipo-de-proyecto'

type Texto = 'vehiculoEtiqueta' | 'vin' | 'clienteNombre' | 'clienteTelefono'

type Props = {
  valores: EstadoDelFormulario
  errores: Record<string, string>
  disabled: boolean
  // «Cliente (lead)» sólo con `leads.ver` (D44); sin ella, el cliente y el teléfono escritos a mano, sólo en el externo.
  puedeVerLeads: boolean
  avisoDelVehiculo: string | null
  // El proyecto va a quedar en una pestaña de origen distinta de la que se está mirando.
  avisoDeOtraPestana: string | null
  // La salida del motivo del vehículo (su origen no usa repuestos o no tiene fases).
  salidaDelVehiculo: AccionesDeUnAviso
  escribir: (campo: Texto | 'notas', texto: string) => void
  elegirOrigen: (origen: OrigenDelProyecto) => void
  // Los campos que se eligen de una lista: el vehículo (de un vehículo) y el cliente (con `leads.ver`).
  vehiculo: ReactNode
  cliente: ReactNode
}

function Textos({
  campos,
  valores,
  errores,
  disabled,
  escribir,
}: Pick<Props, 'valores' | 'errores' | 'disabled' | 'escribir'> & {
  campos: readonly { campo: Texto; etiqueta: string; tel?: true }[]
}) {
  return campos.map(({ campo, etiqueta, tel }) => (
    <Campo
      key={campo}
      nombre={campo}
      etiqueta={etiqueta}
      type={tel ? 'tel' : undefined}
      value={valores[campo]}
      error={errores[campo]}
      disabled={disabled}
      onChange={(e) => {
        escribir(campo, e.target.value)
      }}
    />
  ))
}

const DEL_VEHICULO_EXTERNO = [
  { campo: 'vehiculoEtiqueta', etiqueta: 'Vehículo' },
  { campo: 'vin', etiqueta: 'VIN (opcional)' },
] as const
const CLIENTE_ESCRITO = [
  { campo: 'clienteNombre', etiqueta: 'Cliente (opcional)' },
  { campo: 'clienteTelefono', etiqueta: 'Teléfono del cliente (opcional)', tel: true },
] as const

function Vehiculo({ vehiculo, salidaDelVehiculo }: Props) {
  return (
    <div className="grid min-w-0 gap-2">
      {vehiculo}
      {hayAcciones(salidaDelVehiculo) ? (
        <AccionesDelAviso
          resueltas={salidaDelVehiculo}
          enfocar
          className="text-(length:--text-sm) text-(--color-ink-soft)"
        />
      ) : null}
    </div>
  )
}

function Notas({
  valor,
  error,
  disabled,
  alEscribir,
}: {
  valor: string
  error?: string
  disabled: boolean
  alEscribir: (texto: string) => void
}) {
  return (
    <div className="grid gap-1.5">
      <Label htmlFor="notas">Notas (opcional)</Label>
      <Textarea
        id="notas"
        name="notas"
        value={valor}
        aria-invalid={error ? true : undefined}
        disabled={disabled}
        onChange={(e) => {
          alEscribir(e.target.value)
        }}
      />
      {error ? <p className="text-(length:--text-sm) text-(--color-peligro-ink)">{error}</p> : null}
    </div>
  )
}

// Los campos de «Nuevo proyecto». Arriba el tipo. De un vehículo: se elige de la lista (sus datos salen del vehículo). Externo: la etiqueta y el VIN. El cliente,
// con `leads.ver`, es «Cliente (lead)» en los dos (en «De un vehículo», el vinculado al vehículo por defecto); sin ella, el cliente y el teléfono escritos, sólo
// en el externo. Las notas van al final en los dos.
export function CamposDeProyecto(p: Props) {
  const { valores, errores, disabled } = p
  return (
    <>
      <TipoDeProyecto valor={valores.origen} disabled={disabled} alElegir={p.elegirOrigen} />
      {p.avisoDelVehiculo ? (
        <p className="text-(length:--text-sm) text-(--color-ink-soft)">{p.avisoDelVehiculo}</p>
      ) : null}
      {valores.origen === 'vehiculo' ? (
        <Vehiculo {...p} />
      ) : (
        <Textos campos={DEL_VEHICULO_EXTERNO} {...p} />
      )}
      {p.avisoDeOtraPestana ? (
        <p role="status" className="text-(length:--text-sm) text-(--color-ink-soft)">
          {p.avisoDeOtraPestana}
        </p>
      ) : null}
      {p.puedeVerLeads ? (
        p.cliente
      ) : valores.origen === 'externo' ? (
        <Textos campos={CLIENTE_ESCRITO} {...p} />
      ) : null}
      <Notas
        valor={valores.notas}
        error={errores['notas']}
        disabled={disabled}
        alEscribir={(notas) => {
          p.escribir('notas', notas)
        }}
      />
    </>
  )
}
