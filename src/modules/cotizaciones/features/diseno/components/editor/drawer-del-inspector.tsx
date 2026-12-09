'use client'

import { useState } from 'react'
import { Drawer } from '@/shared/ui/drawer'
import type { ClaveDePieza, ItemSinNodo } from '../../../../entities/diseno'
import { textoDeLaPieza, type PiezaDeLaHoja } from '../../../../entities/diseno/pieza-de-la-hoja'
import { enfocarLaPieza } from '../../hooks/use-apoyo-del-lienzo'
import type { ApoyoDelInspector } from '../inspector/apoyo-del-inspector'
import { InspectorDeLaHoja } from '../inspector/inspector-de-la-hoja'
import { tituloDelInspector } from '../inspector/titulo-del-inspector'

type Props = {
  elegida: PiezaDeLaHoja | null
  apoyo: ApoyoDelInspector
  elegir: (pieza: PiezaDeLaHoja | null) => void
  alQuitar: (clave: ClaveDePieza) => void
  alUbicar: (pieza: ItemSinNodo['tipo']) => void
}

// La última pieza elegida: el drawer se va con su animación mostrando todavía lo que mostraba, no un cuerpo vacío.
function useUltimaElegida(elegida: PiezaDeLaHoja | null): PiezaDeLaHoja | null {
  const [ultima, setUltima] = useState(elegida)
  if (elegida !== null && (ultima === null || textoDeLaPieza(ultima) !== textoDeLaPieza(elegida))) {
    setUltima(elegida)
  }
  return elegida ?? ultima
}

// El inspector de la pieza elegida en un drawer al costado (`?pieza=`), como el panel del editor de la tarjeta: elegir una pieza lo abre, cerrarlo (✕, Esc) suelta la pieza y
// devuelve el foco a ella. No es modal: el lienzo sigue a la mano y elegir otra pieza cambia lo que muestra. Con el rótulo a medio escribir, cerrar pregunta en el mismo
// drawer (`CamposDelNodo`, con `useCambiosSinGuardar()`).
export function DrawerDelInspector({ elegida, apoyo, elegir, alQuitar, alUbicar }: Props) {
  const mostrada = useUltimaElegida(elegida)
  const { trabajo, nombresDeNodos } = apoyo.editor
  return (
    <Drawer
      abierto={elegida !== null}
      alCerrar={() => {
        if (elegida !== null) enfocarLaPieza(textoDeLaPieza(elegida))
        elegir(null)
      }}
      titulo={mostrada === null ? '' : tituloDelInspector(mostrada, trabajo, nombresDeNodos)}
      alCostado
      focoAlAbrir={false}
      ancho="estrecho"
    >
      {mostrada === null ? null : (
        <InspectorDeLaHoja
          elegida={mostrada}
          apoyo={apoyo}
          alQuitar={alQuitar}
          alUbicar={alUbicar}
        />
      )}
    </Drawer>
  )
}
