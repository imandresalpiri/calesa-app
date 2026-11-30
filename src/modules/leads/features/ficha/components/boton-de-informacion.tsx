'use client'

import { InfoIcon } from 'lucide-react'
import { useRef } from 'react'
import { Button } from '@/shared/ui/button'
import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import { PANEL_INFORMACION_DEL_LEAD } from '../../../entities/bloques-de-la-ficha'
import type { PersonaDeCartera } from '../../../entities/cartera'
import type { LeadDeFicha } from '../../../entities/ficha'
import { ModalDeInformacionDelLeadDiferido } from './diferidos'

type Props = {
  ficha: LeadDeFicha
  // El dueño en la cartera viva (`duenoDe()`).
  dueno: PersonaDeCartera | null
}

// El ⓘ junto al título de «Datos»: abre «Información del lead» por la URL (`?panel=informacion-del-lead`). El modal y su código llegan recién
// al abrirlo; al cerrar, el foco vuelve al ⓘ.
export function BotonDeInformacion({ ficha, dueno }: Props) {
  const info = usePanelPorUrl(PANEL_INFORMACION_DEL_LEAD)
  const montado = useAbiertoAlgunaVez(info.abierto)
  const boton = useRef<HTMLButtonElement>(null)
  return (
    <>
      <Button
        ref={boton}
        type="button"
        variant="ghost"
        size="icon"
        className="-my-1 min-h-11 min-w-11 md:min-h-8 md:min-w-8"
        aria-label="Información del lead"
        title="Información del lead"
        aria-haspopup="dialog"
        onClick={() => {
          info.abrir()
        }}
      >
        <InfoIcon aria-hidden />
      </Button>
      {montado ? (
        <ModalDeInformacionDelLeadDiferido
          abierto={info.abierto}
          alCerrar={info.cerrar}
          ficha={ficha}
          dueno={dueno}
          focoAlCerrar={boton}
        />
      ) : null}
    </>
  )
}
