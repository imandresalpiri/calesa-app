'use client'

import type { CSSProperties, KeyboardEvent, RefObject } from 'react'
import {
  BOTON_CHICO,
  BOTON_CHICO_BLOQUEADO,
  BOTON_DEL_VALOR,
  BOTON_GRANDE_BLOQUEADO,
  type Lugar,
} from './clases'
import { ID_DEL_ATAJO } from './simbolos-de-xcell'
import { TextoDeValor } from './texto-de-valor'
import type { DatosDeLado, Lado } from './use-edicion'

type Props = {
  lado: Lado
  datos: DatosDeLado
  // El lado que se lee primero, grande; el otro, chico (`clases.ts`).
  grande: boolean
  // Su lugar en la rejilla de la celda (`data-lugar`: `a` el primero que se ve, `b` el otro).
  lugar: Lugar
  // Cuántos caracteres tiene su cifra (`--xcell-cifras`): con ellos la letra baja si en una celda angosta no entra.
  estilo: CSSProperties
  // Su lugar entre los valores: 0 el primero que se ve (recibe el foco al volver de ↺ y es el que busca la hoja).
  parada: number
  moneda: string | undefined
  // Los ids que lo nombran: la etiqueta de la celda y él mismo.
  idDelBoton: string
  idDeLaEtiqueta: string
  // Las notas que lo describen (el aviso o el error, y su candado), separadas por espacio.
  idDeLaNota: string | undefined
  bloqueada: boolean
  // El lado que abre un toque en el fondo de la celda: se ilumina al pasar el puntero por ella (`data-blanco`).
  blanco: boolean
  // Bloqueado sólo este lado del par: va en la tinta suave (con la celda entera bloqueada, la celda va apagada y con borde discontinuo).
  soloEsteLado: boolean
  conAtajo: boolean
  // Al cerrar con Enter o Esc este botón se monta de nuevo y, si es el lado marcado, recibe el foco una vez.
  volverARef: RefObject<Lado | null>
  principalRef: RefObject<HTMLElement | null>
  alAbrir: (lado: Lado) => void
  // Tocar (con el puntero) este lado bloqueado: muestra el motivo de su candado. Con Enter o Espacio no: el lector ya lo lee en la descripción.
  alBloqueado: (lado: Lado) => void
  alTeclear: (lado: Lado, evento: KeyboardEvent<HTMLButtonElement>) => void
  // Lo que mide el botón al abrirse la edición: la entrada toma ese ancho y abrir no mueve nada.
  alMedir: (ancho: number) => void
}

// El lado grande, en la monoespaciada y en negrita; el chico, en la letra de la hoja y gris. Bloqueado sólo este lado, en la tinta suave.
const claseDelBoton = (grande: boolean, soloEsteLado: boolean) =>
  grande
    ? soloEsteLado
      ? BOTON_GRANDE_BLOQUEADO
      : BOTON_DEL_VALOR
    : soloEsteLado
      ? BOTON_CHICO_BLOQUEADO
      : BOTON_CHICO

// El valor de un lado de la celda cuando no se edita. Deshabilitado es `aria-disabled`, no `disabled`: se alcanza con Tab y se lee.
export function BotonDelValor(props: Props) {
  const { lado, datos, moneda, idDelBoton, idDeLaEtiqueta, idDeLaNota, bloqueada, conAtajo } = props
  const { volverARef, principalRef, alAbrir, alTeclear } = props
  return (
    <button
      id={idDelBoton}
      type="button"
      data-parada={props.parada}
      // Qué lado de la celda es: quien lleva el foco a un lado (la ayuda, tras usar un valor) lo busca por aquí.
      data-lado={lado}
      data-vacio={datos.valor === null ? '' : undefined}
      data-blanco={props.blanco ? '' : undefined}
      data-lugar={props.lugar}
      style={props.estilo}
      className={claseDelBoton(props.grande, props.soloEsteLado)}
      aria-labelledby={`${idDeLaEtiqueta} ${idDelBoton}`}
      aria-describedby={
        conAtajo
          ? idDeLaNota === undefined
            ? ID_DEL_ATAJO
            : `${idDeLaNota} ${ID_DEL_ATAJO}`
          : idDeLaNota
      }
      aria-disabled={bloqueada || undefined}
      aria-keyshortcuts={conAtajo ? 'ArrowRight' : undefined}
      ref={(elemento) => {
        if (props.parada === 0) {
          principalRef.current = elemento
        }
        if (elemento && volverARef.current === lado) {
          volverARef.current = null
          elemento.focus()
        }
      }}
      onClick={(evento) => {
        if (bloqueada) {
          // `detail` es 0 en el clic que hace el teclado (Enter, Espacio) y en `.click()`.
          if (evento.detail > 0) props.alBloqueado(lado)
          return
        }
        props.alMedir(evento.currentTarget.offsetWidth)
        alAbrir(lado)
      }}
      onKeyDown={(evento) => {
        props.alMedir(evento.currentTarget.offsetWidth)
        alTeclear(lado, evento)
      }}
    >
      <TextoDeValor
        valor={datos.valor}
        formato={datos.formato}
        moneda={moneda}
        decimales={datos.decimales}
      />
    </button>
  )
}
