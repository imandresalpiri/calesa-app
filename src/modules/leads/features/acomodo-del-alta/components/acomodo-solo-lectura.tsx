'use client'

import { useMemo } from 'react'
import { Aviso } from '@/shared/ui/aviso'
import { MarcoEscalado } from '@/shared/ui/rejilla/marco-escalado'
import { colocarLasTarjetas } from '../../../entities/aplicar-el-acomodo'
import { completarElAcomodo } from '../../../entities/completar-el-acomodo'
import { RejillaDelAlta } from '../../alta/components/rejilla-del-alta'
import { ANCHO_DE_LA_VISTA, SOLO_EN_PANTALLA_ANCHA } from '../hooks/use-vista-del-acomodo'
import type { DatosDelAcomodo } from './acomodo-del-alta'
import { ControlDeMuestra } from './controles-de-muestra'

// Por debajo de 1.024 px no se edita: el formulario como lo ve un celular (412 px, apilado), con datos de prueba e `inert`, y el aviso de dónde se edita.
export function AcomodoSoloLectura({ lectura, layout, muestra }: DatosDelAcomodo) {
  const tarjetas = useMemo(
    () => colocarLasTarjetas(completarElAcomodo(lectura, layout), layout, { telefonosExtra: true }),
    [lectura, layout],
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
          <RejillaDelAlta
            tarjetas={tarjetas}
            dibujarControl={(control) => <ControlDeMuestra control={control} muestra={muestra} />}
          />
        </div>
      </MarcoEscalado>
    </div>
  )
}
