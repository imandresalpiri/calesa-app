'use client'

import { Campo } from '@/shared/ui/campo'
import { CLAVE_DEL_ALTA, type ContextoDeAlta } from '../../../entities/alta'
import { CAMPO_ACTIVO_DE_FABRICA } from '@/shared/lib/campo-activo-del-alta'
import { idDelControl } from '../../../entities/campo-activo-del-alta'
import type { AltaDeLead } from '../hooks/use-alta-de-lead'
import { CampoTelefono } from '../../telefono/components/campo-telefono'
import { TelefonosExtraDelAlta } from './telefonos-extra-del-alta'

type Props = {
  alta: AltaDeLead
  contexto: ContextoDeAlta
  campoActivo: string
  // Sólo abierto desde la hoja: elegir el lead que ya tiene el teléfono (`elegirElCreado`).
  alElegir?: ((leadId: string) => void) | undefined
}

const texto = (valor: unknown) => (typeof valor === 'string' ? valor : '')

// Lo de «Contacto»: el teléfono principal (verificado al tipear, con «Tomar lead» y, desde la hoja, elegir el que ya lo tiene), el nombre y
// los teléfonos extra (sólo con `leads.telefonos_extra.editar` y un máximo mayor que 0).
export function ContactoDelAlta({ alta, contexto, campoActivo, alElegir }: Props) {
  const { valores, errores, enCurso, cambiar } = alta
  const extras = contexto.telefonosExtra
  return (
    <>
      <CampoTelefono
        id={idDelControl(CLAVE_DEL_ALTA.telefono)}
        valor={texto(valores[CLAVE_DEL_ALTA.telefono])}
        error={errores[CLAVE_DEL_ALTA.telefono]}
        telefono={alta.telefono}
        deshabilitado={enCurso}
        // El foco lo pone el alta en el campo que abre activo; el teléfono se enfoca solo sólo si es ése.
        autoFocus={campoActivo === CAMPO_ACTIVO_DE_FABRICA}
        alCambiar={(valor) => {
          cambiar(CLAVE_DEL_ALTA.telefono, valor)
        }}
        alSalir={alta.revisarTelefono}
        alTomar={alta.tomar}
        {...(alElegir ? { alElegir } : {})}
        pais={alta.pais}
        anuncio={alta.anuncioDelPais}
      />
      <Campo
        nombre={idDelControl(CLAVE_DEL_ALTA.nombre)}
        etiqueta="Nombre"
        autoComplete="off"
        value={texto(valores[CLAVE_DEL_ALTA.nombre])}
        onChange={(evento) => {
          cambiar(CLAVE_DEL_ALTA.nombre, evento.target.value)
        }}
        error={errores[CLAVE_DEL_ALTA.nombre]}
        disabled={enCurso}
      />
      {extras.puede && extras.maximo > 0 ? (
        <TelefonosExtraDelAlta
          extras={alta.extras}
          errores={errores}
          maximo={extras.maximo}
          deshabilitado={enCurso}
          agregar={alta.agregarExtra}
          cambiar={alta.cambiarExtra}
          quitar={alta.quitarExtra}
        />
      ) : null}
    </>
  )
}
