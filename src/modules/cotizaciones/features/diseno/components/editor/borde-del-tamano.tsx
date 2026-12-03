'use client'

import { COLUMNAS_DE_LA_REJILLA } from '../../../../entities/diseno'
import { textoDeLasColumnas } from '../../../../entities/diseno/ancho-de-la-pieza'
import { EN_LA_VISTA_APILADA_NO_CAMBIA } from '../../../../entities/diseno/anuncios-de-la-rejilla'
import { enFilas } from '../../../../entities/diseno/anuncios-del-tamano'
import type { Tamano } from '../../../../entities/diseno/lugar-en-la-rejilla'
import type { PiezaDeLaHoja } from '../../../../entities/diseno/pieza-de-la-hoja'
import { MAXIMO_DE_FILAS, type PiezaEnLaRejilla } from '../../../../entities/rejilla-de-la-hoja'
import type { ApoyoDelLienzo } from '../../hooks/use-apoyo-del-lienzo'
import { useTamanoConBorde, type LadoDelBorde } from '@/shared/ui/rejilla/use-tamano-con-borde'

type Props = {
  nombre: string
  lado: LadoDelBorde
  lugar: PiezaEnLaRejilla
  ocupado: boolean
  topar: (pedido: Partial<Tamano>) => Tamano | null
  alCambiar: (pedido: Partial<Tamano>) => void
  alApilar: () => void
}

const rotulo = (lado: LadoDelBorde, nombre: string, t: Tamano) =>
  lado === 'derecho'
    ? `Ancho de ${nombre}: ${String(t.ancho)} de ${String(COLUMNAS_DE_LA_REJILLA)} columnas`
    : `Alto de ${nombre}: ${enFilas(t.alto)}`

const loQueMide = (lado: LadoDelBorde, t: Tamano) =>
  lado === 'derecho' ? textoDeLasColumnas(t.ancho) : enFilas(t.alto)

// Cada borde con un blanco de 44 px sobre su lado: el derecho a todo el alto; el inferior junto a la esquina de la izquierda, lejos del «+». La mitad de adentro
// es a lo sumo un cuarto de la pieza: en una celda angosta, el centro queda para arrastrarla. El tirador va sobre el borde, no en el medio del blanco.
const CLASES: Readonly<Record<LadoDelBorde, { boton: string; tirador: string; medida: string }>> = {
  derecho: {
    boton: 'inset-y-0 -right-[22px] w-[calc(22px+min(22px,25%))] cursor-ew-resize',
    tirador: 'top-1/2 right-[22px] h-8 w-1.5 translate-x-1/2 -translate-y-1/2 group-hover:h-10',
    medida: '-top-7',
  },
  inferior: {
    boton: '-bottom-[22px] left-0 h-[calc(22px+min(22px,25%))] w-[min(44px,100%)] cursor-ns-resize',
    tirador: 'bottom-[22px] left-1/2 h-1.5 w-8 -translate-x-1/2 translate-y-1/2 group-hover:w-10',
    medida: 'left-full ml-1',
  },
}

// Un borde de la pieza elegida (el derecho, el ancho en columnas; el inferior, el alto en filas): se arrastra y, mientras, se ve lo que quedaría («6/12»,
// «2 filas»).
function BordeDelTamano({ nombre, lado, lugar, ocupado, topar, alCambiar, alApilar }: Props) {
  const borde = useTamanoConBorde(lado, lugar, {
    altoMaximo: MAXIMO_DE_FILAS,
    topar,
    alCambiar,
    alApilar,
  })
  const clases = CLASES[lado]
  return (
    <button
      type="button"
      tabIndex={-1}
      aria-label={rotulo(lado, nombre, lugar)}
      data-borde-del-tamano={lado}
      disabled={ocupado}
      onPointerDown={borde.alBajar}
      onPointerMove={borde.alMover}
      onPointerUp={borde.alSubir}
      onPointerCancel={borde.cancelar}
      onKeyDown={borde.alTeclear}
      className={`group absolute z-20 flex touch-none items-center justify-center outline-none disabled:cursor-wait ${clases.boton}`}
    >
      <span aria-hidden className={`absolute rounded-full bg-(--color-accent) ${clases.tirador}`} />
      {borde.tamano === null ? null : (
        <span
          role="status"
          data-tamano-del-borde=""
          className={`absolute rounded-(--radius-sm) bg-(--color-ink) px-1.5 py-0.5 text-(length:--text-xs) whitespace-nowrap text-(--color-paper) tabular-nums ${clases.medida}`}
        >
          {loQueMide(lado, borde.tamano)}
        </span>
      )}
    </button>
  )
}

// Los dos bordes de la pieza elegida sobre su lugar de la rejilla: el que cambia su ancho y el que cambia su alto, hasta donde entra (lo dice el anuncio). Fuera
// del orden del Tab: con el teclado, Alt+Shift+flechas sobre la pieza. `fila` es la dibujada, si su sección tiene dos grupos de filas: el borde inferior se
// mide desde ella.
export function BordesDelTamano({
  pieza,
  nombre,
  apoyo,
  fila,
}: {
  pieza: PiezaDeLaHoja
  nombre: string
  apoyo: ApoyoDelLienzo
  fila?: number | undefined
}) {
  const lugar = apoyo.lugarDe(pieza)
  if (lugar === null) return null
  const comun = {
    nombre,
    lugar: fila === undefined ? lugar : { ...lugar, posicion: { ...lugar.posicion, fila } },
    ocupado: apoyo.ocupado,
    topar: (pedido: Partial<Tamano>) => apoyo.tamanoQueEntra(pieza, pedido),
    alCambiar: (pedido: Partial<Tamano>) => {
      apoyo.cambiarTamano(pieza, pedido)
    },
    alApilar: () => {
      apoyo.anunciar(EN_LA_VISTA_APILADA_NO_CAMBIA)
    },
  }
  return (
    <>
      <BordeDelTamano lado="derecho" {...comun} />
      <BordeDelTamano lado="inferior" {...comun} />
    </>
  )
}
