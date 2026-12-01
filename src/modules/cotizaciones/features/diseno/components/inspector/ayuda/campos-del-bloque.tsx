'use client'

import type { BloqueDeAyuda } from '../../../../../entities/diseno'
import type { DondeDelBloque } from '../../../../../entities/diseno/edicion-de-la-ayuda'
import type { CeldaQueAceptaValor } from '../../../../../entities/diseno/tabla-del-bloque'
import type { ApoyoDelInspector } from '../apoyo-del-inspector'
import { CamposDeLosEnlaces } from './campos-de-los-enlaces'
import { CamposDelBloqueDeTabla } from './campos-del-bloque-de-tabla'
import { CamposDelTexto } from './campos-del-texto'
import { VisibleEnElLive } from './visible-en-el-live'

type Props = {
  nombre: string
  donde: DondeDelBloque
  bloque: BloqueDeAyuda
  // Las celdas que «Llena la celda» ofrece (`celdasQueAceptanValor()`, una vez por ayuda).
  celdas: readonly CeldaQueAceptaValor[]
  apoyo: ApoyoDelInspector
}

// Los campos de un título, un texto o unos enlaces según su tipo, atados a las ediciones de la ayuda en ese lugar.
function CamposDelTipo({ nombre, donde, bloque, apoyo }: Omit<Props, 'celdas'>) {
  const ayuda = apoyo.ediciones.ayuda
  const ocupado = apoyo.editor.ocupado
  if (bloque.tipo === 'titulo' || bloque.tipo === 'texto') {
    return (
      <CamposDelTexto
        nombre={nombre}
        tipo={bloque.tipo}
        texto={bloque.texto}
        ocupado={ocupado}
        alEscribir={(texto) => {
          ayuda.ponerTexto(donde, texto)
        }}
      />
    )
  }
  if (bloque.tipo !== 'enlaces') return null
  return (
    <CamposDeLosEnlaces
      base={nombre}
      enlaces={bloque.enlaces}
      ocupado={ocupado}
      acciones={{
        sumar: () => {
          ayuda.sumarEnlace(donde)
        },
        poner: (posicion, cambios) => {
          ayuda.ponerEnlace({ ...donde, posicion }, cambios)
        },
        quitar: (posicion) => {
          ayuda.quitarEnlace({ ...donde, posicion })
        },
      }}
    />
  )
}

// Los campos de un bloque según su tipo y, abajo, lo que esconde en el Modo Live: un título, un texto o unos enlaces enteros; de una tabla, columnas, filas
// y otro título.
export function CamposDelBloque({ nombre, donde, bloque, celdas, apoyo }: Props) {
  if (bloque.tipo === 'tabla') {
    return (
      <CamposDelBloqueDeTabla
        nombre={nombre}
        donde={donde}
        bloque={bloque}
        celdas={celdas}
        apoyo={apoyo}
      />
    )
  }
  return (
    <>
      <CamposDelTipo nombre={nombre} donde={donde} bloque={bloque} apoyo={apoyo} />
      <VisibleEnElLive
        nombre={nombre}
        visible={bloque.oculto_en_live !== true}
        ocupado={apoyo.editor.ocupado}
        alCambiar={(visible) => {
          apoyo.ediciones.ayuda.visibleEnElLive(donde, visible)
        }}
      />
    </>
  )
}
