'use client'

import { useId } from 'react'
import { useLive } from '@/shared/ui/live'
import type { LecturaDeLaAyuda } from '../../../../entities/cotizador/ayuda'
import type { OrigenDeLaCifra } from '../../../../entities/cotizador/destino-de-la-cifra'
import type { SnapshotDelCotizador } from '../../../../entities/cotizador/snapshot'
import type { UsoDeLaCifra } from './cifra-de-la-ayuda'
import { SeccionDeCajas } from './seccion-de-cajas'
import { SeccionDeTramos } from './seccion-de-tramos'
import { TablasDeLaEmpresa } from './tablas-de-la-empresa'

// Lo que pone una cifra en la hoja editable. `alUsar` dice si escribió (el `Drawer` se cierra entonces); `apagada`: por qué no ahora.
export type UsoDelPanel = {
  alUsar: (origen: OrigenDeLaCifra, monto: string) => boolean
  celdaEnTexto: string
  apagada: string | null
}

export type PropsDelPanelDeAyuda = {
  moneda: string
  // Nulo: el snapshot de la cotización no se pudo leer (sólo en lectura).
  snapshot: SnapshotDelCotizador | null
  ayuda: LecturaDeLaAyuda
  puedeConfigurar: boolean
  // Nulo: la hoja de lectura (las cifras son texto).
  uso: UsoDelPanel | null
}

// El panel de la ayuda al cotizar (diferido): arriba la línea fija «Se pone en: …» (alto reservado: el panel no salta al elegir otra celda) y debajo,
// al mismo nivel, «Logística por tramo», «Cajas» y una sección por tabla de la empresa. En lectura y en el Modo Live las cifras son texto.
export function PanelDeAyuda({
  moneda,
  snapshot,
  ayuda,
  puedeConfigurar,
  uso,
}: PropsDelPanelDeAyuda) {
  const { live } = useLive()
  const idDeLaLinea = useId()
  const usoDeLaCifra: UsoDeLaCifra | null =
    uso === null || live ? null : { alUsar: uso.alUsar, apagada: uso.apagada, idDeLaLinea }
  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
      {usoDeLaCifra && uso ? (
        <p
          id={idDeLaLinea}
          data-se-pone-en=""
          className="sticky top-0 z-10 line-clamp-2 min-h-[2lh] bg-(--color-surface) text-(length:--text-sm) [overflow-wrap:anywhere]"
        >
          <span className="font-medium">Se pone en:</span> {uso.celdaEnTexto}
        </p>
      ) : null}
      <SeccionDeTramos tramos={snapshot?.tramos ?? null} moneda={moneda} uso={usoDeLaCifra} />
      <SeccionDeCajas
        cajas={snapshot ? snapshot.cajas.map((c) => c.monto) : null}
        moneda={moneda}
        uso={usoDeLaCifra}
      />
      <TablasDeLaEmpresa ayuda={ayuda} puedeConfigurar={puedeConfigurar} uso={usoDeLaCifra} />
    </div>
  )
}
