'use client'

import type { LecturaDelAcomodo } from '../../../entities/acomodo-del-alta'
import type { CampoDeLead } from '../../../entities/campo'
import { useVistaDelAcomodo } from '../hooks/use-vista-del-acomodo'
import { AcomodoSoloLectura } from './acomodo-solo-lectura'
import type { MuestraDelAlta } from './controles-de-muestra'
import { EditorDelAcomodo } from './editor-del-acomodo'

// Lo que la página lee para el editor: el acomodo guardado y su versión, el layout de leads y lo de muestra (tipos, orígenes, cuántos teléfonos extra).
export type DatosDelAcomodo = {
  lectura: LecturaDelAcomodo
  actualizadoEn: string
  layout: readonly CampoDeLead[]
  muestra: MuestraDelAlta
}

// Configuración › Leads › Formulario de alta: desde 1.024 px, el editor; debajo, el formulario en sólo lectura. Lo que la página vuelve a leer tras guardar
// no rearma el editor: su versión y lo guardado los lleva el hook (recargar la página, sí).
export function AcomodoDelAlta(datos: DatosDelAcomodo) {
  const { vista, editable, elegir } = useVistaDelAcomodo()
  if (!editable) return <AcomodoSoloLectura {...datos} />
  return <EditorDelAcomodo {...datos} vista={vista} alElegirLaVista={elegir} />
}
