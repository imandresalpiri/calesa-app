'use client'

import { diferido } from '@/shared/ui/diferido'
import {
  LO_DE_LA_EMPRESA,
  opcionesConocidas,
  type CampoActivoDelPerfil as Perfil,
} from '../../../entities/campo-activo-del-perfil'
import { SelectDelCampoActivo } from './select-del-campo-activo'

type Props = { perfil: Perfil }

// Mientras llega el código: el mismo selector con lo que ya sabe la página, apagado.
function EnFrio({ perfil }: Props) {
  return (
    <SelectDelCampoActivo
      opciones={opcionesConocidas(perfil)}
      value={perfil.elegido?.valor ?? LO_DE_LA_EMPRESA}
      disabled
      onChange={() => undefined}
    />
  )
}

// El selector del perfil (`/perfil` › Preferencias) se pide al abrir el modal: la página no paga en frío la lectura del alta ni sus
// entidades.
export const CampoActivoDelPerfil = diferido<Props>(
  () => import('./campo-activo-del-perfil').then((m) => m.SelectorDelCampoActivo),
  { aviso: 'aqui', enFrio: EnFrio },
)
