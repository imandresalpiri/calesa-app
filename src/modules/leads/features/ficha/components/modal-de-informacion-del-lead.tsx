'use client'

import type { RefObject } from 'react'
import { formatearFechaHora } from '@/shared/lib/fechas'
import { Button } from '@/shared/ui/button'
import { Dato } from '@/shared/ui/campos'
import { Modal } from '@/shared/ui/modal'
import { useGlobalEnFrase } from '@/shared/ui/numero-de-lead'
import { useRegional } from '@/shared/ui/regional'
import { nombreConTu, type PersonaDeCartera } from '../../../entities/cartera'
import type { LeadDeFicha } from '../../../entities/ficha'

type Props = {
  abierto: boolean
  alCerrar: () => void
  ficha: LeadDeFicha
  // El dueño en la cartera viva (`duenoDe()`): si sale mientras se mira, «—».
  dueno: PersonaDeCartera | null
  // El ⓘ: el foco vuelve ahí al cerrar.
  focoAlCerrar: RefObject<HTMLButtonElement | null>
}

// «Información del lead» (`?panel=informacion-del-lead`): lo que identifica al lead y no hace falta a la vista. El dueño, el número global
// («N.º 124 en toda la empresa», sólo si la base lo mandó: sin `leads.numero_global.ver` no llega y la fila no está), cuándo se creó y por
// quién (sin creador, sin fila). Sólo lectura; nunca un teléfono ni un dato de contacto.
export function ModalDeInformacionDelLead({
  abierto,
  alCerrar,
  ficha,
  dueno,
  focoAlCerrar,
}: Props) {
  const { zonaHoraria } = useRegional()
  const global = useGlobalEnFrase(ficha.numeros)
  return (
    <Modal
      abierto={abierto}
      alCerrar={alCerrar}
      titulo="Información del lead"
      ancho="normal"
      focoAlCerrar={focoAlCerrar}
      pie={
        <Button type="button" variant="outline" onClick={alCerrar}>
          Cerrar
        </Button>
      }
    >
      <dl className="grid gap-3">
        <Dato etiqueta="Dueño">{dueno ? nombreConTu(dueno) : '—'}</Dato>
        {global === null ? null : (
          <Dato etiqueta="N.º global">
            <span className="tabular-nums">{global}</span>
          </Dato>
        )}
        <Dato etiqueta="Creado">{formatearFechaHora(ficha.creadoEn, { zona: zonaHoraria })}</Dato>
        {ficha.creadoPor === null ? null : (
          <Dato etiqueta="Creado por">{nombreConTu(ficha.creadoPor)}</Dato>
        )}
      </dl>
    </Modal>
  )
}
