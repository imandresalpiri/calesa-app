'use client'

import { Campo } from '@/shared/ui/campo'
import { CampoSeleccion } from '@/shared/ui/campo-seleccion'
import {
  CAMPOS_DE_CATALOGO_DEL_ALTA,
  opcionesDelAlta,
  type EntradaDelAlta,
} from '../../../entities/items/alta'
import type { CatalogosDeLaHoja } from '../../../entities/items/hoja'
import { ALTA_DE } from '../hooks/use-alta-de-item'

type Props = {
  catalogos: CatalogosDeLaHoja
  entrada: EntradaDelAlta
  enCurso: boolean
  errorDe: (campo: keyof EntradaDelAlta) => string | undefined
  alCambiar: (campo: keyof EntradaDelAlta, valor: string) => void
}

// Los campos de «Agregar ítem», en una grilla de dos columnas (en una sola, angosto): la descripción a lo ancho, la cantidad y las cuatro elecciones. Una elección sin valores activos no se muestra.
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
    </div>
  )
}
