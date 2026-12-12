'use client'

import { formatearFecha } from '@/shared/lib/fechas'
import type { FilaDeLaHoja } from '../../../entities/items/hoja'
import type { ApoyoDeLaLista } from './apoyo-de-la-tabla'

export type CampoDeTransporte = 'contenedor' | 'salida' | 'llegada_estimada'

const ETIQUETA: Record<CampoDeTransporte, string> = {
  contenedor: 'N.º de contenedor',
  salida: 'Salida',
  llegada_estimada: 'Llegada estimada',
}

export function valorDeTransporte(fila: FilaDeLaHoja, campo: CampoDeTransporte): string | null {
  const t = fila.transporte
  if (!t) return null
  if (campo === 'contenedor') return t.contenedor?.numero ?? null
  const fecha = campo === 'salida' ? t.zarpeEl : t.etaEl
  return fecha === null ? null : formatearFecha(fecha)
}

// Una celda del transporte del repuesto (contenedor, salida o llegada estimada): su valor o «—» y, si se puede abrir, un botón que abre «Transporte del repuesto» pegado a ella. Va con el
// vehículo: sin dato propio, lo dice. El texto largo se corta; el valor entero va en `title`.
export function CeldaDeTransporte({
  fila,
  campo,
  apoyo,
}: {
  fila: FilaDeLaHoja
  campo: CampoDeTransporte
  apoyo: Pick<ApoyoDeLaLista, 'alAbrirTransporte'>
}) {
  const valor = valorDeTransporte(fila, campo)
  const conElVehiculo = fila.transporte?.sigueAlVehiculo === true
  const texto = valor ?? (conElVehiculo ? 'Con el vehículo' : '—')
  const abrir = apoyo.alAbrirTransporte
  if (abrir === null) {
    return (
      <span className={valor === null ? 'text-(--color-ink-faint)' : 'whitespace-nowrap'}>
        {texto}
      </span>
    )
  }
  return (
    <button
      type="button"
      aria-label={`${ETIQUETA[campo]} del ítem ${fila.descripcion}: ${texto}. Abrir transporte`}
      title={valor ?? undefined}
      data-celda-de-transporte={campo}
      className={`min-h-11 w-full min-w-0 truncate rounded-lg border border-transparent px-2 text-left text-(length:--text-sm) outline-none hover:border-(--color-line-strong) focus-visible:shadow-(--shadow-focus) md:min-h-9 ${valor === null ? 'text-(--color-ink-faint)' : ''}`}
      onClick={(evento) => {
        abrir(fila, evento.currentTarget)
      }}
    >
      {texto}
    </button>
  )
}
