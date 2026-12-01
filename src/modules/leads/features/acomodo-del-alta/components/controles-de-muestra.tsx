'use client'

import type { ReactNode } from 'react'
import { Campo } from '@/shared/ui/campo'
import { CampoDeFormulario } from '@/shared/ui/campos'
import { CONTROL_DEL_ALTA } from '../../../entities/acomodo-del-alta'
import { campoDelAlta, type ContextoDeAlta } from '../../../entities/alta'
import type { ControlColocado } from '../../../entities/aplicar-el-acomodo'
import { valorDeMuestra } from '../../../entities/muestra-del-acomodo'
import { OrigenDelAlta, TipoDelAlta } from '../../alta/components/controles'
import { TelefonosExtraDelAlta } from '../../alta/components/telefonos-extra-del-alta'
import { CampoTelefono, type EstadoDelTelefono } from '../../telefono/components/campo-telefono'

// Con qué se dibujan los controles fijos de la muestra: los tipos y orígenes activos de la empresa y el máximo de teléfonos extra.
export type MuestraDelAlta = Pick<ContextoDeAlta, 'tipos' | 'origenes'> & { maximoDeExtras: number }

const NADA = () => undefined
const NINGUNO = () => ''
const TELEFONO_QUIETO: EstadoDelTelefono = {
  verificando: false,
  verificacion: null,
  aviso: null,
  comoSeGuarda: null,
  adoptar: false,
}
// Los ids de la muestra son propios: los del alta (`lead-<clave>`, `atributos.<clave>`) los busca el foco del campo que abre activo.
const idDeMuestra = (clave: string) => `muestra-${clave}`

type Props = { control: ControlColocado; muestra: MuestraDelAlta }

const FIJOS: Readonly<Record<string, (muestra: MuestraDelAlta) => ReactNode>> = {
  [CONTROL_DEL_ALTA.telefono]: () => (
    <CampoTelefono
      id={idDeMuestra(CONTROL_DEL_ALTA.telefono)}
      valor="70012345"
      error={undefined}
      telefono={TELEFONO_QUIETO}
      deshabilitado={false}
      alCambiar={NADA}
    />
  ),
  [CONTROL_DEL_ALTA.nombre]: () => (
    <Campo
      nombre={idDeMuestra(CONTROL_DEL_ALTA.nombre)}
      etiqueta="Nombre"
      value="Ana Pérez"
      readOnly
    />
  ),
  // Siempre a la vista: en el alta lo ve quien carga teléfonos extra, y aquí se acomoda para todos.
  [CONTROL_DEL_ALTA.extras]: (muestra) => (
    <TelefonosExtraDelAlta
      extras={[]}
      errores={{}}
      maximo={Math.max(1, muestra.maximoDeExtras)}
      deshabilitado={false}
      agregar={NINGUNO}
      cambiar={NADA}
      quitar={NADA}
    />
  ),
  [CONTROL_DEL_ALTA.tipo]: (muestra) => (
    <TipoDelAlta
      id={idDeMuestra(CONTROL_DEL_ALTA.tipo)}
      tipos={muestra.tipos}
      valor={muestra.tipos[0]?.id ?? ''}
      alCambiar={NADA}
      error={undefined}
      deshabilitado={false}
    />
  ),
  [CONTROL_DEL_ALTA.origen]: (muestra) => (
    <OrigenDelAlta
      id={idDeMuestra(CONTROL_DEL_ALTA.origen)}
      origenes={muestra.origenes}
      valor={muestra.origenes[0]?.id ?? ''}
      alCambiar={NADA}
      error={undefined}
      deshabilitado={false}
      alGestionar={null}
    />
  ),
}

// Un control de «Nuevo lead» como lo dibuja el alta, con datos de prueba (`valorDeMuestra()`): lo pone el lienzo dentro de un `inert`, así que nada se
// enfoca ni cambia. Los ids llevan `muestra-` delante.
export function ControlDeMuestra({ control, muestra }: Props) {
  if (control.campo) {
    const campo = { ...campoDelAlta(control.campo), clave: idDeMuestra(control.campo.clave) }
    return (
      <CampoDeFormulario
        campo={campo}
        valor={valorDeMuestra(control.campo)}
        error={undefined}
        alCambiar={NADA}
        deshabilitado={false}
      />
    )
  }
  return FIJOS[control.clave]?.(muestra) ?? null
}
