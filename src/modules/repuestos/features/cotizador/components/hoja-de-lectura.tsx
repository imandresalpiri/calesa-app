'use client'

import type { ReactNode } from 'react'
import type { LecturaDeLaAyuda } from '../../../entities/cotizador/ayuda'
import {
  lineasPorBloque,
  type CotizacionConLineas,
} from '../../../entities/cotizador/hoja-de-lectura'
import { useAyudaAbierta } from '../hooks/use-ayuda-abierta'
import { BotonDeAyuda, LugarDeLaAyuda } from './ayuda'
import { BloqueDeLectura } from './bloque-de-lectura'
import { CabeceraDeCotizacion, type QueSeCotiza } from './cabecera-de-cotizacion'
import { FranjaDeLaHoja } from './franja-de-la-hoja'
import { MigasDeCotizacion } from './migas-de-cotizacion'
import { TotalDeLaHoja } from './total-de-la-hoja'

type Props = CotizacionConLineas & {
  proyecto: { id: string; numero: number }
  queSeCotiza: QueSeCotiza
  // El cliente del proyecto, ya dibujado por `src/app`.
  cliente: ReactNode
  // El «⋯» con «Anular» de una borrador o aceptada con el proyecto abierto.
  acciones?: ReactNode
  // Por qué una borrador se ve en sólo lectura (el proyecto cerrado).
  nota?: string
  // La ayuda al cotizar, la misma que en la editable pero con las cifras como texto.
  ayuda: LecturaDeLaAyuda
  ayudaAbierta: boolean
  puedeConfigurar: boolean
  alRecordarLaAyuda?: (abierta: boolean) => void
}

// La hoja de una cotización de repuestos en sólo lectura: las migas, la misma cabecera que la editable (con el total que guardó la base: nada se recalcula y nulo es
// «Sin total»), los bloques «Importado» y «Local» como tablas de planilla, el TOTAL y la franja de notas y configuración. Es la de una aceptada, una anulada o una
// borrador que no se puede editar; la editable es `hoja-editable.tsx`.
export function HojaDeLectura({
  cotizacion,
  lineas,
  proyecto,
  queSeCotiza,
  cliente,
  acciones,
  nota,
  ayuda,
  ayudaAbierta,
  puedeConfigurar,
  alRecordarLaAyuda,
}: Props) {
  const { importado, local } = lineasPorBloque(lineas)
  const snapshot = cotizacion.snapshot.ok ? cotizacion.snapshot.snapshot : null
  const a = useAyudaAbierta(ayudaAbierta, alRecordarLaAyuda)
  return (
    <LugarDeLaAyuda
      abierta={a.abierta}
      alCerrar={a.cerrar}
      alCerrarTrasUsar={a.cerrarSinRecordar}
      panel={{ moneda: cotizacion.moneda, snapshot, ayuda, puedeConfigurar, uso: null }}
    >
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
        <MigasDeCotizacion proyecto={proyecto} numero={cotizacion.numero} />
        <CabeceraDeCotizacion
          cotizacion={cotizacion}
          queSeCotiza={queSeCotiza}
          cliente={cliente}
          total={cotizacion.total}
          acciones={acciones}
          ayuda={<BotonDeAyuda abierta={a.abierta} alternar={a.alternar} />}
        />
        {nota ? (
          <p role="status" className="text-(length:--text-sm) text-(--color-ink-soft)">
            {nota}
          </p>
        ) : null}
        <BloqueDeLectura
          id="bloque-importado"
          bloque="importado"
          titulo="Importado"
          lineas={importado}
          moneda={cotizacion.moneda}
          snapshot={snapshot}
        />
        <BloqueDeLectura
          id="bloque-local"
          bloque="local"
          titulo="Local"
          lineas={local}
          moneda={cotizacion.moneda}
          snapshot={snapshot}
        />
        <TotalDeLaHoja total={cotizacion.total} moneda={cotizacion.moneda} />
        <FranjaDeLaHoja cotizacion={cotizacion}>
          <p className="min-h-10 text-(length:--text-sm) whitespace-pre-line text-(--color-ink-soft)">
            {cotizacion.notas ?? 'Sin notas.'}
          </p>
        </FranjaDeLaHoja>
      </div>
    </LugarDeLaAyuda>
  )
}
