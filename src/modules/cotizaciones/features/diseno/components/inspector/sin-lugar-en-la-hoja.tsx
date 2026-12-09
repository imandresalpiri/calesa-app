'use client'

import { useMemo, type ReactNode } from 'react'
import { Button } from '@/shared/ui/button'
import {
  hayLugarParaOtraPieza,
  MOTIVO_DEL_TOPE_DE_PIEZAS,
} from '../../../../entities/diseno/insercion-del-diseno'
import { ETIQUETAS_PARA_SUMAR } from '../../../../entities/diseno/ofertas-para-sumar'
import {
  cuantosSinLugar,
  filasSinLugar,
  vehiculoSinLugar,
  type FilaSinLugar,
} from '../../../../entities/diseno/sin-lugar'
import { esPrincipalSinNivel } from '../../../../entities/diseno/total-de-la-hoja'
import type { EditorDelDiseno } from '../../hooks/use-editor-del-diseno'
import { SIN_SECCION_PARA_LA_TARJETA } from './ubicar-en-la-hoja'

export const tituloSinLugar = (n: number) => `Sin lugar en la hoja (${String(n)})`
export const TODAS_CON_LUGAR = 'Todas las filas de la fórmula tienen su pieza en la hoja.'
export const TEXTO_SIN_LUGAR =
  'Filas de la fórmula que la hoja tiene que dibujar y todavía no tienen pieza: sin ellas no se publica. «Agregar» la suma al final de la primera sección principal.'
export const VEHICULO_SIN_LUGAR =
  'Va suelta arriba de las secciones. «Agregar» la pone en la primera sección principal sin nivel.'

export type SinLugar = { filas: readonly FilaSinLugar[]; vehiculo: boolean; cuantos: number }

// Lo que no tiene lugar en el diseño de trabajo: la tarjeta del vehículo (si no está en una sección) y las filas (`filasSinLugar()`, en el orden de la fórmula).
export function useSinLugar(editor: EditorDelDiseno): SinLugar {
  const { definicion, trabajo } = editor
  return useMemo(() => {
    const filas = filasSinLugar(definicion, trabajo)
    const vehiculo = vehiculoSinLugar(trabajo)
    return { filas, vehiculo, cuantos: cuantosSinLugar(filas, vehiculo) }
  }, [definicion, trabajo])
}

const RENGLON =
  'flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-(--radius-md) border border-(--color-line) px-3 py-2'

function Renglon({
  marca,
  nombre,
  apoyo,
  apagado,
  alAgregar,
}: {
  marca: Record<string, string>
  nombre: string
  apoyo: ReactNode
  apagado: boolean
  alAgregar: () => void
}) {
  return (
    <li {...marca} className={RENGLON}>
      <span className="min-w-0 break-words">
        <span className="block text-(length:--text-sm) text-(--color-ink)">{nombre}</span>
        <span className="block text-(length:--text-xs) text-(--color-ink-soft)">{apoyo}</span>
      </span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-label={`Agregar «${nombre}»`}
        disabled={apagado}
        onClick={alAgregar}
      >
        Agregar
      </Button>
    </li>
  )
}

type Props = {
  sinLugar: SinLugar
  editor: EditorDelDiseno
  alAgregar: (fila: FilaSinLugar) => void
  alAgregarElVehiculo: () => void
}

// El cuerpo del drawer «Sin lugar en la hoja (N)» (su título es el del drawer): primero la tarjeta del vehículo, si no está en una sección (no frena publicar), y
// después cada fila con la pieza que la dibuja. «Agregar», apagado en el tope de piezas; el del vehículo, también sin una sección que la admita.
export function SinLugarEnLaHoja({ sinLugar, editor, alAgregar, alAgregarElVehiculo }: Props) {
  const { filas, vehiculo } = sinLugar
  if (filas.length === 0 && !vehiculo)
    return <p className="text-(length:--text-sm) text-(--color-ink-soft)">{TODAS_CON_LUGAR}</p>
  const hayLugar = hayLugarParaOtraPieza(editor.trabajo)
  const hayDonde = editor.trabajo.secciones.some(esPrincipalSinNivel)
  const explicacion = !hayLugar
    ? MOTIVO_DEL_TOPE_DE_PIEZAS
    : filas.length > 0
      ? TEXTO_SIN_LUGAR
      : null
  return (
    <div data-sin-lugar="" className="grid min-w-0 gap-2">
      {explicacion === null ? null : (
        <p className="text-(length:--text-sm) text-(--color-ink-soft)">{explicacion}</p>
      )}
      <ul className="grid grid-cols-[minmax(0,1fr)] gap-1">
        {vehiculo ? (
          <Renglon
            marca={{ 'data-vehiculo-sin-lugar': '' }}
            nombre={ETIQUETAS_PARA_SUMAR.vehiculo}
            apoyo={hayDonde ? VEHICULO_SIN_LUGAR : SIN_SECCION_PARA_LA_TARJETA}
            apagado={editor.ocupado || !hayLugar || !hayDonde}
            alAgregar={alAgregarElVehiculo}
          />
        ) : null}
        {filas.map((fila) => (
          <Renglon
            key={fila.nodo}
            marca={{ 'data-fila-sin-lugar': fila.nodo }}
            nombre={fila.etiqueta}
            apoyo={ETIQUETAS_PARA_SUMAR[fila.tipo]}
            apagado={editor.ocupado || !hayLugar}
            alAgregar={() => {
              alAgregar(fila)
            }}
          />
        ))}
      </ul>
    </div>
  )
}
