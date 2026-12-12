'use client'

import { ArrowDownIcon, ArrowUpIcon, XIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/shared/ui/button'
import { Campo } from '@/shared/ui/campo'
import {
  claveDelError,
  type BorradorDeFila,
  type CampoDeFila,
} from '../../../../entities/cotizador/formulario-de-ayuda'

type Props = {
  fila: BorradorDeFila
  i: number
  ultima: boolean
  errores: Readonly<Record<string, string>>
  alEscribir: (cambios: Partial<Omit<BorradorDeFila, 'clave'>>) => void
  alQuitar: () => void
  alMover: (hacia: 'arriba' | 'abajo') => void
}

function Boton(props: {
  nombre: string
  motivo?: string | null
  alTocar: () => void
  children: ReactNode
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className="size-[44px] md:size-8"
      aria-label={props.nombre}
      disabled={Boolean(props.motivo)}
      title={props.motivo ?? undefined}
      onClick={props.alTocar}
    >
      {props.children}
    </Button>
  )
}

const ETIQUETAS: Record<CampoDeFila, string> = { texto: 'Texto', monto: 'Monto', hasta: 'Hasta' }

// Una fila de una tabla de ayuda: Texto, Monto y «Hasta» (vacío = una cifra sola), con Subir, Bajar y Quitar (44 px en el celular).
export function FilaDeLaTablaDeAyuda({
  fila,
  i,
  ultima,
  errores,
  alEscribir,
  alQuitar,
  alMover,
}: Props) {
  const n = String(i + 1)
  const campo = (c: CampoDeFila) => (
    <Campo
      nombre={`tabla-de-ayuda-fila-${fila.clave}-${c}`}
      etiqueta={ETIQUETAS[c]}
      autoComplete="off"
      inputMode={c === 'texto' ? undefined : 'decimal'}
      placeholder={c === 'hasta' ? 'Opcional' : undefined}
      value={fila[c]}
      onChange={(e) => {
        alEscribir({ [c]: e.target.value })
      }}
      error={errores[claveDelError(i, c)]}
    />
  )
  return (
    <li
      role="group"
      aria-label={`Fila ${n}`}
      className="grid min-w-0 gap-2 rounded-(--radius-md) border border-(--color-line) p-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] md:items-start"
    >
      {/* El texto es lo largo de la fila («Cubierta interior de comp. tras.»): en su propia línea, a lo ancho del modal; debajo, los montos y los botones. */}
      <div className="min-w-0 md:col-span-full">{campo('texto')}</div>
      {campo('monto')}
      {campo('hasta')}
      <div className="flex items-center gap-1 md:pt-6">
        <Boton
          nombre={`Subir la fila ${n}`}
          motivo={i === 0 ? 'Ya es la primera.' : null}
          alTocar={() => {
            alMover('arriba')
          }}
        >
          <ArrowUpIcon aria-hidden />
        </Boton>
        <Boton
          nombre={`Bajar la fila ${n}`}
          motivo={ultima ? 'Ya es la última.' : null}
          alTocar={() => {
            alMover('abajo')
          }}
        >
          <ArrowDownIcon aria-hidden />
        </Boton>
        <Boton nombre={`Quitar la fila ${n}`} alTocar={alQuitar}>
          <XIcon aria-hidden />
        </Boton>
      </div>
    </li>
  )
}
