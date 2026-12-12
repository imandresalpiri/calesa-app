'use client'

import { useId } from 'react'
import { CifraDeLaAyuda, type UsoDeLaCifra } from './cifra-de-la-ayuda'
import { SIN_SNAPSHOT, TITULO_DE_SECCION } from './textos'

type Props = {
  // Los montos de las cajas del snapshot; nulo: no se pudo leer.
  cajas: readonly string[] | null
  moneda: string
  uso: UsoDeLaCifra | null
}

// «Cajas»: las del snapshot de la cotización (las únicas que acepta una línea). Cada monto es una cifra: va a la Caja de la línea elegida.
export function SeccionDeCajas({ cajas, moneda, uso }: Props) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2">
      <h3 id={id} className={TITULO_DE_SECCION}>
        Cajas
      </h3>
      {cajas === null ? (
        <p className="text-(length:--text-sm) text-(--color-ink-soft)">{SIN_SNAPSHOT}</p>
      ) : cajas.length === 0 ? (
        <p className="text-(length:--text-sm) text-(--color-ink-soft)">
          Esta cotización no tiene cajas.
        </p>
      ) : (
        <ul className="flex min-w-0 flex-wrap gap-x-4 text-(length:--text-sm)">
          {cajas.map((monto) => (
            <li key={monto} className="px-2">
              <CifraDeLaAyuda monto={monto} moneda={moneda} origen="caja" uso={uso} />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
