'use client'

import { useMemo } from 'react'
import { AcomodoEditable } from '@/shared/ui/acomodo/acomodo-editable'
import type { ComoSeGuarda } from '@/shared/ui/acomodo/use-guardar-acomodo'
import { olvidarDatosDelAlta } from '../../../composicion.client'
import type { LecturaDelAcomodo } from '../../../entities/acomodo-del-alta'
import type { CampoDeLead } from '../../../entities/campo'
import { modeloDelAltaDeLeads } from '../../../entities/modelo-del-acomodo'
import { guardarAcomodoDelAlta } from '../actions/guardar-acomodo-del-alta'
import { ControlDeMuestra, type MuestraDelAlta } from './controles-de-muestra'

// Lo que la página lee para el editor: el acomodo guardado y su versión, el layout de leads y lo de muestra (tipos, orígenes, cuántos teléfonos extra).
export type DatosDelAcomodo = {
  lectura: LecturaDelAcomodo
  actualizadoEn: string
  layout: readonly CampoDeLead[]
  muestra: MuestraDelAlta
}

// Lo guardado lo lee el próximo «Nuevo lead» (`olvidarDatosDelAlta()`); lo cambiado en la pestaña, por versión.
const COMO_SE_GUARDA: ComoSeGuarda = {
  guardar: guardarAcomodoDelAlta,
  claveDelBorrador: 'acomodo-del-alta',
  alGuardar: olvidarDatosDelAlta,
}

// Configuración › Leads › Formulario de alta: el editor compartido del acomodo (`@/shared/ui/acomodo`) con el modelo de «Nuevo lead» y sus controles
// de muestra.
export function AcomodoDelAlta({ lectura, actualizadoEn, layout, muestra }: DatosDelAcomodo) {
  const modelo = useMemo(() => modeloDelAltaDeLeads(layout), [layout])
  return (
    <AcomodoEditable
      lectura={lectura}
      actualizadoEn={actualizadoEn}
      modelo={modelo}
      dibujarMuestra={(control) => <ControlDeMuestra control={control} muestra={muestra} />}
      comoSeGuarda={COMO_SE_GUARDA}
    />
  )
}
