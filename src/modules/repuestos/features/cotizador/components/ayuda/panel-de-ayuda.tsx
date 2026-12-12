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
        // Pegada arriba al desplazar. El `<aside>` y el cuerpo del drawer llevan `p-4`, y `sticky` respeta ese relleno: sube 1 rem (`-top-4`) y lo
        // cubre con su fondo (`-mt-4 pt-4`), o lo de abajo asomaría por encima. Dos líneas reservadas: nada salta al cambiar de celda.
        <p
          id={idDeLaLinea}
          data-se-pone-en=""
          className="sticky -top-4 z-10 -mt-4 bg-(--color-surface) pt-4 pb-2 text-(length:--text-sm)"
        >
          <span className="line-clamp-2 min-h-[2lh] [overflow-wrap:anywhere]">
            <span className="font-medium">Se pone en:</span> {uso.celdaEnTexto}
          </span>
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
