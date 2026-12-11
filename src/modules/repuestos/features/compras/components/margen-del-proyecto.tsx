'use client'

import { Monto } from '@/shared/ui/monto'
import {
  TEXTO_SIN_MARGEN,
  textoSinPrecio,
  type MargenDelProyecto as Margen,
  type MargenEnMoneda,
} from '../../../entities/compras/margen'

// Lo comprado y el margen del proyecto, por moneda, tal como los da la base (`repuestos_proyecto_margen`): nada se suma en el navegador. **Nulo no es 0:** con ítems sin precio el margen
// es «Sin margen · faltan precios» (el detalle, en su `title`); un margen 0 se dibuja como monto. El Modo Live oculta los montos (`<Monto>`). Va a la derecha de «Registrar compra».
export function MargenDelProyecto({ margen }: { margen: Margen }) {
  return (
    <section
      aria-label="Margen del proyecto"
      className="grid min-w-0 justify-items-start gap-1 text-(length:--text-sm) sm:justify-items-end"
    >
      {margen.monedas.length === 0 ? (
        <p className="text-(--color-ink-soft)">Todavía no hay precios ni compras.</p>
      ) : (
        margen.monedas.map((m) => <EnMoneda key={m.moneda} m={m} margen={margen} />)
      )}
    </section>
  )
}

function EnMoneda({ m, margen }: { m: MargenEnMoneda; margen: Margen }) {
  return (
    <dl className="flex min-w-0 flex-wrap items-baseline gap-x-5 gap-y-0.5">
      <div className="flex min-w-0 items-baseline gap-1.5">
        <dt className="text-(--color-ink-soft)">Comprado</dt>
        <dd className="font-medium">
          <Monto valor={m.compras} moneda={m.moneda} />
        </dd>
      </div>
      <div className="flex min-w-0 items-baseline gap-1.5">
        <dt className="text-(--color-ink-soft)">Margen</dt>
        <dd className="font-medium break-words">
          {m.margen === null ? (
            <span title={textoSinPrecio(margen.sinPrecio)}>{TEXTO_SIN_MARGEN}</span>
          ) : (
            <Monto valor={m.margen} moneda={m.moneda} />
          )}
        </dd>
      </div>
    </dl>
  )
}
