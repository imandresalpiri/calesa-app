'use client'

import { useMemo } from 'react'
import { Aviso } from '@/shared/ui/aviso'
import { MarcoEscalado } from '@/shared/ui/rejilla/marco-escalado'
import { colocarLasTarjetas, completarElAcomodo } from '@/shared/lib/acomodo/modelo'
import { RejillaDelAlta } from './rejilla-del-alta'
import { ANCHO_DE_LA_VISTA, SOLO_EN_PANTALLA_ANCHA } from './use-vista-del-acomodo'
import type { DatosDelEditor } from './acomodo-editable'

// Por debajo de 1.024 px no se edita: el formulario como lo ve un celular (412 px, apilado), con datos de prueba e `inert`, y el aviso de dónde se edita.
export function AcomodoSoloLectura({
  lectura,
  modelo,
  dibujarMuestra,
}: Pick<DatosDelEditor, 'lectura' | 'modelo' | 'dibujarMuestra'>) {
  const tarjetas = useMemo(
    () => colocarLasTarjetas(completarElAcomodo(lectura, modelo), modelo),
    [lectura, modelo],
  )
  return (
    <div className="grid min-w-0 gap-3" data-acomodo-solo-lectura="">
      <Aviso>
        <p>{SOLO_EN_PANTALLA_ANCHA}</p>
      </Aviso>
      <MarcoEscalado
        ancho={ANCHO_DE_LA_VISTA.celular}
        vista="celular"
        marca="lienzo-del-acomodo"
        etiqueta="Formulario de alta"
      >
        <div inert className="@container/alta grid min-w-0 p-4">
          <RejillaDelAlta tarjetas={tarjetas} dibujarControl={dibujarMuestra} />
        </div>
      </MarcoEscalado>
    </div>
  )
}
