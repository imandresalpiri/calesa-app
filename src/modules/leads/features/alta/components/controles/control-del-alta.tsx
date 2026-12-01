'use client'

import type { ReactNode } from 'react'
import { CAMPO_ACTIVO_DE_FABRICA } from '@/shared/lib/campo-activo-del-alta'
import { Campo } from '@/shared/ui/campo'
import { CampoDeFormulario } from '@/shared/ui/campos'
import { CONTROL_DEL_ALTA } from '../../../../entities/acomodo-del-alta'
import { CLAVE_DEL_ALTA, campoDelAlta, type ContextoDeAlta } from '../../../../entities/alta'
import type { ControlColocado } from '../../../../entities/aplicar-el-acomodo'
import type { CampoDeLead } from '../../../../entities/campo'
import { idDelControl } from '../../../../entities/campo-activo-del-alta'
import { CampoTelefono } from '../../../telefono/components/campo-telefono'
import type { AltaDeLead } from '../../hooks/use-alta-de-lead'
import { TelefonosExtraDelAlta } from '../telefonos-extra-del-alta'
import { OrigenDelAlta } from './origen-del-alta'
import { TipoDelAlta } from './tipo-del-alta'

export type PropsDeLosControles = {
  alta: AltaDeLead
  contexto: ContextoDeAlta
  campoActivo: string
  // `leads.configurar`: «Gestionar orígenes».
  puedeConfigurar: boolean
  // El alta se cierra porque se va a otra pantalla («Gestionar orígenes»).
  alSalir: () => void
  // Sólo abierto desde la hoja: elegir el lead que ya tiene el teléfono (`elegirElCreado`).
  alElegir?: ((leadId: string) => void) | undefined
}

const texto = (valor: unknown) => (typeof valor === 'string' ? valor : '')

// Un campo del layout, con su control de siempre.
function CampoDelLayout({ campo, alta }: { campo: CampoDeLead; alta: AltaDeLead }) {
  const control = campoDelAlta(campo)
  return (
    <CampoDeFormulario
      campo={control}
      valor={alta.valores[control.clave]}
      error={alta.errores[control.clave]}
      alCambiar={(valor) => {
        alta.cambiar(control.clave, valor)
      }}
      deshabilitado={alta.enCurso}
    />
  )
}

// El teléfono principal: verificado al tipear, con «Tomar lead» y, desde la hoja, elegir el que ya lo tiene. El foco lo pone el alta en el campo
// que abre activo; el teléfono se enfoca solo sólo si es ése.
function TelefonoDelAlta({ alta, campoActivo, alElegir }: PropsDeLosControles) {
  return (
    <CampoTelefono
      id={idDelControl(CLAVE_DEL_ALTA.telefono)}
      valor={texto(alta.valores[CLAVE_DEL_ALTA.telefono])}
      error={alta.errores[CLAVE_DEL_ALTA.telefono]}
      telefono={alta.telefono}
      deshabilitado={alta.enCurso}
      autoFocus={campoActivo === CAMPO_ACTIVO_DE_FABRICA}
      alCambiar={(valor) => {
        alta.cambiar(CLAVE_DEL_ALTA.telefono, valor)
      }}
      alSalir={alta.revisarTelefono}
      alTomar={alta.tomar}
      {...(alElegir ? { alElegir } : {})}
      pais={alta.pais}
      anuncio={alta.anuncioDelPais}
    />
  )
}

function NombreDelAlta({ alta }: PropsDeLosControles) {
  return (
    <Campo
      nombre={idDelControl(CLAVE_DEL_ALTA.nombre)}
      etiqueta="Nombre"
      autoComplete="off"
      value={texto(alta.valores[CLAVE_DEL_ALTA.nombre])}
      onChange={(evento) => {
        alta.cambiar(CLAVE_DEL_ALTA.nombre, evento.target.value)
      }}
      error={alta.errores[CLAVE_DEL_ALTA.nombre]}
      disabled={alta.enCurso}
    />
  )
}

// Los teléfonos extra: sólo con `leads.telefonos_extra.editar` y un máximo mayor que 0.
function ExtrasDelAlta({ alta, contexto }: PropsDeLosControles) {
  const { puede, maximo } = contexto.telefonosExtra
  if (!puede || maximo === 0) return null
  return (
    <TelefonosExtraDelAlta
      extras={alta.extras}
      errores={alta.errores}
      maximo={maximo}
      deshabilitado={alta.enCurso}
      agregar={alta.agregarExtra}
      cambiar={alta.cambiarExtra}
      quitar={alta.quitarExtra}
    />
  )
}

function TipoDeLead({ alta, contexto }: PropsDeLosControles) {
  return (
    <TipoDelAlta
      tipos={contexto.tipos}
      valor={texto(alta.valores[CLAVE_DEL_ALTA.tipo])}
      alCambiar={(valor) => {
        alta.cambiar(CLAVE_DEL_ALTA.tipo, valor)
      }}
      error={alta.errores[CLAVE_DEL_ALTA.tipo]}
      deshabilitado={alta.enCurso}
    />
  )
}

function OrigenDeLead({ alta, contexto, puedeConfigurar, alSalir }: PropsDeLosControles) {
  return (
    <OrigenDelAlta
      origenes={contexto.origenes}
      valor={texto(alta.valores[CLAVE_DEL_ALTA.origen])}
      alCambiar={(valor) => {
        alta.cambiar(CLAVE_DEL_ALTA.origen, valor)
      }}
      error={alta.errores[CLAVE_DEL_ALTA.origen]}
      deshabilitado={alta.enCurso}
      alGestionar={puedeConfigurar ? alSalir : null}
    />
  )
}

// Cada control fijo, por su clave del acomodo.
const FIJOS: Readonly<Record<string, (props: PropsDeLosControles) => ReactNode>> = {
  [CONTROL_DEL_ALTA.telefono]: TelefonoDelAlta,
  [CONTROL_DEL_ALTA.nombre]: NombreDelAlta,
  [CONTROL_DEL_ALTA.extras]: ExtrasDelAlta,
  [CONTROL_DEL_ALTA.tipo]: TipoDeLead,
  [CONTROL_DEL_ALTA.origen]: OrigenDeLead,
}

// Un control de «Nuevo lead» en su tarjeta: un campo del layout o uno fijo (teléfono, nombre, extras, tipo, origen), con el estado del alta.
export function ControlDelAlta({
  control,
  ...props
}: PropsDeLosControles & { control: ControlColocado }) {
  if (control.campo) return <CampoDelLayout campo={control.campo} alta={props.alta} />
  const Fijo = FIJOS[control.clave]
  return Fijo ? <Fijo {...props} /> : null
}
