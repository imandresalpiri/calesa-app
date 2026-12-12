'use client'

import { PlusIcon } from 'lucide-react'
import { Button } from '@/shared/ui/button'
import { TOPE_DE_FILAS_DE_AYUDA } from '../../../../entities/cotizador/ayuda'
import type { BorradorDeFila } from '../../../../entities/cotizador/formulario-de-ayuda'
import { FilaDeLaTablaDeAyuda } from './fila-de-la-tabla-de-ayuda'

type Props = {
  filas: readonly BorradorDeFila[]
  errores: Readonly<Record<string, string>>
  alEscribir: (i: number, cambios: Partial<Omit<BorradorDeFila, 'clave'>>) => void
  alAgregar: () => void
  alQuitar: (i: number) => void
  alMover: (i: number, hacia: 'arriba' | 'abajo') => void
}

// Las filas de una tabla de ayuda y «Agregar fila». Cada error va en su campo; el foco al primero lo lleva el modal (`aria-invalid`). Las filas vacías
// del todo no se guardan.
export function FilasDeLaTablaDeAyuda({
  filas,
  errores,
  alEscribir,
  alAgregar,
  alQuitar,
  alMover,
}: Props) {
  const llena = filas.length >= TOPE_DE_FILAS_DE_AYUDA
  return (
    <div role="group" aria-labelledby="filas-de-la-tabla-de-ayuda" className="grid gap-3">
      <p
        id="filas-de-la-tabla-de-ayuda"
        className="text-(length:--text-sm) font-medium text-(--color-ink)"
      >
        Filas
      </p>
      {errores['filas'] ? (
        <p className="text-(length:--text-sm) text-(--color-peligro-ink)">{errores['filas']}</p>
      ) : null}
      {filas.length === 0 ? (
        <p className="text-(length:--text-sm) text-(--color-ink-soft)">Sin filas todavía.</p>
      ) : (
        <ol className="grid grid-cols-[minmax(0,1fr)] gap-3">
          {filas.map((fila, i) => (
            <FilaDeLaTablaDeAyuda
              key={fila.clave}
              fila={fila}
              i={i}
              ultima={i === filas.length - 1}
              errores={errores}
              alEscribir={(cambios) => {
                alEscribir(i, cambios)
              }}
              alQuitar={() => {
                alQuitar(i)
              }}
              alMover={(hacia) => {
                alMover(i, hacia)
              }}
            />
          ))}
        </ol>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          className="h-11 md:h-8"
          disabled={llena}
          onClick={alAgregar}
        >
          <PlusIcon aria-hidden />
          Agregar fila
        </Button>
        {llena ? (
          <span className="text-(length:--text-sm) text-(--color-ink-soft)">
            {`Una tabla de ayuda lleva como mucho ${String(TOPE_DE_FILAS_DE_AYUDA)} filas.`}
          </span>
        ) : null}
      </div>
    </div>
  )
}
