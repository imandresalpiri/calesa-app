'use client'

import type { ReactNode } from 'react'
import { Campo } from '@/shared/ui/campo'
import { CampoDeFormulario } from '@/shared/ui/campos'
import { CONTROL_DEL_ALTA } from '../../../entities/acomodo-del-alta'
import type { ControlColocado } from '../../../entities/aplicar-el-acomodo'
import type { CampoDeLead } from '../../../entities/campo'
import { idDelControl } from '../../../entities/campo-activo-del-alta'
import {
  SUFIJO_DE_INACTIVO,
  tiposOfrecidos,
  type TipoDeLeadEnCatalogo,
} from '../../../entities/catalogos'
import { CLAVE_DE_EDICION, campoDeEdicion, origenesOfrecidos } from '../../../entities/edicion'
import type { LeadDeFicha, OrigenConEstado } from '../../../entities/ficha'
import { OrigenDelAlta, TipoDelAlta } from '../../alta/components/controles'
import type { FormularioDeLead } from '../hooks/use-formulario-de-lead'

export type PropsDeLosControlesDeEdicion = {
  ficha: LeadDeFicha
  // Con los apagados: se ofrecen los activos y el que el lead ya tiene, marcado.
  origenes: readonly OrigenConEstado[]
  tipos: readonly TipoDeLeadEnCatalogo[]
  estado: FormularioDeLead
  // `leads.configurar`: «Gestionar orígenes», que cierra el modal porque se va a otra pantalla.
  alGestionarOrigenes: (() => void) | null
  telefonoPrincipal: ReactNode
  telefonosExtra: ReactNode
}

const texto = (valor: unknown) => (typeof valor === 'string' ? valor : '')

const marcado = (nombre: string, activo: boolean) =>
  activo ? nombre : `${nombre} ${SUFIJO_DE_INACTIVO}`

function CampoDelLayout({ campo, props }: { campo: CampoDeLead; props: Props }) {
  const { ficha, estado } = props
  const control = campoDeEdicion(campo, ficha.atributos[campo.clave])
  return (
    <CampoDeFormulario
      campo={control}
      valor={estado.valores[control.clave]}
      error={estado.errores[control.clave]}
      alCambiar={(valor) => {
        estado.cambiar(control.clave, valor)
      }}
      deshabilitado={estado.enCurso}
    />
  )
}

function Nombre({ estado }: Props) {
  return (
    <Campo
      nombre={idDelControl(CLAVE_DE_EDICION.nombre)}
      etiqueta="Nombre"
      autoComplete="off"
      value={texto(estado.valores[CLAVE_DE_EDICION.nombre])}
      onChange={(evento) => {
        estado.cambiar(CLAVE_DE_EDICION.nombre, evento.target.value)
      }}
      error={estado.errores[CLAVE_DE_EDICION.nombre]}
      disabled={estado.enCurso}
    />
  )
}

function Tipo({ ficha, tipos, estado }: Props) {
  return (
    <TipoDelAlta
      tipos={tiposOfrecidos(tipos, ficha.tipoLeadId).flatMap((tipo) => {
        const entero = tipos.find((uno) => uno.id === tipo.id)
        return entero ? [{ ...entero, nombre: marcado(tipo.nombre, tipo.activo) }] : []
      })}
      valor={texto(estado.valores[CLAVE_DE_EDICION.tipo])}
      alCambiar={(valor) => {
        estado.cambiar(CLAVE_DE_EDICION.tipo, valor)
      }}
      error={estado.errores[CLAVE_DE_EDICION.tipo]}
      deshabilitado={estado.enCurso}
    />
  )
}

function Origen({ ficha, origenes, estado, alGestionarOrigenes }: Props) {
  return (
    <OrigenDelAlta
      origenes={origenesOfrecidos(origenes, ficha.origenId).map((origen) => ({
        id: origen.id,
        nombre: marcado(origen.nombre, origen.activo),
        icono: origenes.find((uno) => uno.id === origen.id)?.icono ?? null,
      }))}
      valor={texto(estado.valores[CLAVE_DE_EDICION.origen])}
      alCambiar={(valor) => {
        estado.cambiar(CLAVE_DE_EDICION.origen, valor)
      }}
      error={estado.errores[CLAVE_DE_EDICION.origen]}
      deshabilitado={estado.enCurso}
      alGestionar={alGestionarOrigenes}
    />
  )
}

type Props = PropsDeLosControlesDeEdicion

// Cada control fijo, por su clave del acomodo.
const FIJOS: Readonly<Record<string, (props: Props) => ReactNode>> = {
  [CONTROL_DEL_ALTA.telefono]: (props) => props.telefonoPrincipal,
  [CONTROL_DEL_ALTA.nombre]: Nombre,
  [CONTROL_DEL_ALTA.extras]: (props) => props.telefonosExtra,
  [CONTROL_DEL_ALTA.tipo]: Tipo,
  [CONTROL_DEL_ALTA.origen]: Origen,
}

// Un control de «Editar lead» en su tarjeta: los mismos del alta (`<ControlDelAlta>`) con lo que el lead tiene guardado; los teléfonos, en
// lugar de escribirse, se administran.
export function ControlDeLaEdicion({ control, ...props }: Props & { control: ControlColocado }) {
  if (control.campo) return <CampoDelLayout campo={control.campo} props={props} />
  const Fijo = FIJOS[control.clave]
  return Fijo ? <Fijo {...props} /> : null
}
