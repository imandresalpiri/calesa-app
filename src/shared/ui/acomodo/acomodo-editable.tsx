'use client'

import type { ReactNode } from 'react'
import type { LecturaDelAcomodo } from '@/shared/lib/acomodo/forma'
import type { CampoDelModelo, ControlColocado, ModeloDelAcomodo } from '@/shared/lib/acomodo/modelo'
import { AcomodoSoloLectura } from './acomodo-solo-lectura'
import { EditorDelAcomodo } from './editor-del-acomodo'
import type { ComoSeGuarda } from './use-guardar-acomodo'
import { useVistaDelAcomodo } from './use-vista-del-acomodo'

// Un control como lo dibuja el alta, con datos de prueba e ids propios (`muestra-<clave>`, nunca los del alta): el lienzo lo pone dentro de un `inert`.
export type DibujarMuestra = (control: ControlColocado) => ReactNode

// Lo que cada alta le pasa al editor de su acomodo: lo leído y su versión, su modelo (campos, fijos, obligatorios, fábrica), cómo se dibuja un
// control de muestra y cómo se guarda.
export type DatosDelEditor<C extends CampoDelModelo = CampoDelModelo> = {
  lectura: LecturaDelAcomodo
  actualizadoEn: string
  modelo: ModeloDelAcomodo<C>
  dibujarMuestra: (control: ControlColocado<C>) => ReactNode
  comoSeGuarda: ComoSeGuarda
}

// El acomodo de un alta en su página de Configuración: desde 1.024 px, el editor; debajo, el formulario en sólo lectura. Lo que la página vuelve a leer
// tras guardar no rearma el editor: su versión y lo guardado los lleva el hook (recargar la página, sí).
export function AcomodoEditable<C extends CampoDelModelo>({
  dibujarMuestra,
  ...datos
}: DatosDelEditor<C>) {
  const { vista, editable, elegir } = useVistaDelAcomodo()
  // Los controles que dibuja el lienzo salen de `colocarLasTarjetas()` con este mismo modelo: su campo es de `C`.
  const muestra = dibujarMuestra as DibujarMuestra
  if (!editable) return <AcomodoSoloLectura {...datos} dibujarMuestra={muestra} />
  return (
    <EditorDelAcomodo {...datos} dibujarMuestra={muestra} vista={vista} alElegirLaVista={elegir} />
  )
}
