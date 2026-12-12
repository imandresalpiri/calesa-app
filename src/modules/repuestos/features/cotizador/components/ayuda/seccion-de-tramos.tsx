'use client'

import { useId } from 'react'
import { Monto } from '@/shared/ui/monto'
import type { TramoDeLogistica } from '../../../../entities/cotizador/snapshot'
import { CifraDeLaAyuda, type UsoDeLaCifra } from './cifra-de-la-ayuda'
import { SIN_SNAPSHOT, TITULO_DE_SECCION } from './textos'

type Props = {
  // Nulo: el snapshot de la cotización no se pudo leer.
  tramos: readonly TramoDeLogistica[] | null
  moneda: string
  uso: UsoDeLaCifra | null
}

// «Logística por tramo»: los tramos del snapshot de la cotización (los que dan la sugerida), «0,00 US$ – 101,00 US$ → 30,00 US$»; el último abierto dice
// «… en adelante». La cifra que se toca es el monto: va a la Logística de la línea elegida.
export function SeccionDeTramos({ tramos, moneda, uso }: Props) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2">
      <h3 id={id} className={TITULO_DE_SECCION}>
        Logística por tramo
      </h3>
      {tramos === null ? (
        <p className="text-(length:--text-sm) text-(--color-ink-soft)">{SIN_SNAPSHOT}</p>
      ) : tramos.length === 0 ? (
        <p className="text-(length:--text-sm) text-(--color-ink-soft)">
          Esta cotización no tiene tramos de logística: ninguna línea lleva una sugerida.
        </p>
      ) : (
        <ul className="grid grid-cols-[minmax(0,1fr)] text-(length:--text-sm)">
          {tramos.map((t) => (
            <li
              key={t.costo_min}
              className="flex min-w-0 flex-wrap items-center justify-between gap-x-2 rounded-(--radius-sm) px-2 even:bg-(--color-fila-alterna)"
            >
              <span className="min-w-0 text-(--color-ink-soft) tabular-nums">
                <Monto valor={Number(t.costo_min)} moneda={moneda} />
                {t.costo_max === null ? (
                  ' en adelante'
                ) : (
                  <>
                    {' – '}
                    <Monto valor={Number(t.costo_max)} moneda={moneda} />
                  </>
                )}
                <span aria-hidden> →</span>
              </span>
              <CifraDeLaAyuda monto={t.monto} moneda={moneda} origen="tramo" uso={uso} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
