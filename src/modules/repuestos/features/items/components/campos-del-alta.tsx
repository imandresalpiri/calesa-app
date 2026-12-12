'use client'

import { Campo } from '@/shared/ui/campo'
import { CampoSeleccion } from '@/shared/ui/campo-seleccion'
import {
  CAMPOS_DE_CATALOGO_DEL_ALTA,
  opcionesDelAlta,
  type EntradaDelAlta,
} from '../../../entities/items/alta'
import type { CatalogosDeLaHoja } from '../../../entities/items/hoja'
import {
  LARGO_MAXIMO_DE_NUMERO_DE_ORDEN,
  LARGO_MAXIMO_DE_TRACKING,
} from '../../../entities/items/celda'
import { ALTA_DE } from '../hooks/use-alta-de-item'

type Props = {
  catalogos: CatalogosDeLaHoja
  entrada: EntradaDelAlta
  enCurso: boolean
  errorDe: (campo: keyof EntradaDelAlta) => string | undefined
  alCambiar: (campo: keyof EntradaDelAlta, valor: string) => void
}

// Lo que sigue al pedido, todo opcional: la fecha de pedido, el N.º de orden y el tracking. Van dentro de la grilla de los campos.
function CamposDelPedido({ entrada, enCurso, errorDe, alCambiar }: Omit<Props, 'catalogos'>) {
  return (
    <>
      <Campo
        nombre={ALTA_DE('pedidoEl')}
        etiqueta="Fecha de pedido"
        type="date"
        value={entrada.pedidoEl}
        readOnly={enCurso}
        error={errorDe('pedidoEl')}
        onChange={(evento) => {
          alCambiar('pedidoEl', evento.target.value)
        }}
      />
      <Campo
        nombre={ALTA_DE('numeroDeOrden')}
        etiqueta="N.º de orden"
        autoComplete="off"
        maxLength={LARGO_MAXIMO_DE_NUMERO_DE_ORDEN}
        value={entrada.numeroDeOrden}
        readOnly={enCurso}
        error={errorDe('numeroDeOrden')}
        onChange={(evento) => {
          alCambiar('numeroDeOrden', evento.target.value)
        }}
      />
      <div className="min-w-0 sm:col-span-2">
        <Campo
          nombre={ALTA_DE('tracking')}
          etiqueta="Tracking"
          autoComplete="off"
          maxLength={LARGO_MAXIMO_DE_TRACKING}
          value={entrada.tracking}
          readOnly={enCurso}
          error={errorDe('tracking')}
          onChange={(evento) => {
            alCambiar('tracking', evento.target.value)
          }}
        />
      </div>
    </>
  )
}

// Los campos de «Agregar ítem», en una grilla de dos columnas (en una sola, angosto): la descripción a lo ancho, la cantidad, las cinco elecciones (una sin valores activos no se muestra) y la fecha de
// pedido, el N.º de orden y el tracking, todos opcionales.
export function CamposDelAlta({ catalogos, entrada, enCurso, errorDe, alCambiar }: Props) {
  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-2">
      <div className="min-w-0 sm:col-span-2">
        <Campo
          nombre={ALTA_DE('descripcion')}
          etiqueta="Descripción"
          placeholder="Ej.: faro delantero izquierdo"
          autoComplete="off"
          value={entrada.descripcion}
          readOnly={enCurso}
          error={errorDe('descripcion')}
          onChange={(evento) => {
            alCambiar('descripcion', evento.target.value)
          }}
        />
      </div>
      <Campo
        nombre={ALTA_DE('cantidad')}
        etiqueta="Cantidad"
        inputMode="numeric"
        autoComplete="off"
        value={entrada.cantidad}
        readOnly={enCurso}
        error={errorDe('cantidad')}
        onChange={(evento) => {
          alCambiar('cantidad', evento.target.value)
        }}
      />
      {CAMPOS_DE_CATALOGO_DEL_ALTA.map(({ catalogo, campo, etiqueta }) => {
        const opciones = opcionesDelAlta(catalogos, catalogo)
        return opciones.length === 0 ? null : (
          <CampoSeleccion
            key={campo}
            nombre={ALTA_DE(campo)}
            etiqueta={etiqueta}
            opciones={[{ valor: '', etiqueta: 'Sin definir' }, ...opciones]}
            value={entrada[campo]}
            disabled={enCurso}
            error={errorDe(campo)}
            onChange={(evento) => {
              alCambiar(campo, evento.target.value)
            }}
          />
        )
      })}
      <CamposDelPedido
        entrada={entrada}
        enCurso={enCurso}
        errorDe={errorDe}
        alCambiar={alCambiar}
      />
    </div>
  )
}
