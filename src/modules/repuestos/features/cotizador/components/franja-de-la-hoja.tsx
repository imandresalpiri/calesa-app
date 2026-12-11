'use client'

import type { ReactNode } from 'react'
import type { CotizacionLeida } from '../../../entities/cotizador/hoja-de-lectura'
import { ConfiguracionEnUnaLinea } from './configuracion-en-una-linea'

type Props = {
  cotizacion: CotizacionLeida
  // Las notas: el campo en la borrador, el texto en las demás.
  children: ReactNode
}

// La franja del pie de las dos hojas, su única sección «Notas» más la línea de la configuración usada: una cotización de repuestos no guarda otras condiciones.
export function FranjaDeLaHoja({ cotizacion, children }: Props) {
  return (
    <section
      aria-labelledby="notas-de-la-cotizacion"
      className="grid min-w-0 gap-3 rounded-(--radius-card) border border-(--color-line) bg-(--color-surface) p-4"
    >
      <h2 id="notas-de-la-cotizacion" className="text-(length:--text-sm) font-semibold">
        Notas
      </h2>
      {children}
      <div className="border-t border-(--color-line) pt-2">
        <ConfiguracionEnUnaLinea cotizacion={cotizacion} />
      </div>
    </section>
  )
}
