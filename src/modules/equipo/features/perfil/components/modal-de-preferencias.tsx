'use client'

import type { ReactNode } from 'react'
import { Button } from '@/shared/ui/button'
import { Modal } from '@/shared/ui/modal'
import { ControlesDeVistos } from '../../vistos/components/vistos-del-perfil'
import { ControlesDePreferencias } from './preferencias-perfil'
import {
  CampoDeVistaDeCompartir,
  type VistaDeCompartirDelPerfil,
} from './vista-de-compartir-del-perfil'
import { CampoDeZonaHoraria } from './zona-del-perfil'

type Props = {
  abierto: boolean
  alCerrar: () => void
  // La zona horaria elegida (`null` = la de la empresa).
  zonaElegida: string | null
  vistaDeCompartir: VistaDeCompartirDelPerfil
  campoActivo?: CampoActivoEnElPerfil | undefined
}

// El campo que abre activo en «Nuevo lead»: lo pone `src/app` con `leads.crear` (equipo no conoce el alta). `resumen` es la fila «Nuevo lead
// abre en» de la tarjeta; `control`, su selector en este modal.
export type CampoActivoEnElPerfil = { resumen: string; control: ReactNode }

// «Preferencias» (`?panel=preferencias`): cada cambio se aplica y se guarda al elegirlo, así que no hay «Guardar»: sólo «Listo».
export function ModalDePreferencias({
  abierto,
  alCerrar,
  zonaElegida,
  vistaDeCompartir,
  campoActivo,
}: Props) {
  return (
    <Modal
      abierto={abierto}
      alCerrar={alCerrar}
      titulo="Preferencias"
      descripcion="Valen para tu cuenta, en cualquier dispositivo. Se guardan al elegirlas."
      pie={<Button onClick={alCerrar}>Listo</Button>}
    >
      <ControlesDePreferencias />
      <CampoDeZonaHoraria elegida={zonaElegida} />
      <CampoDeVistaDeCompartir {...vistaDeCompartir} />
      {campoActivo?.control}
      <ControlesDeVistos />
    </Modal>
  )
}
