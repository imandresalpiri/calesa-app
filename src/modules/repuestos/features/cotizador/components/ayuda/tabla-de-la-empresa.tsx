'use client'

import { useId } from 'react'
import { AvisoDeTope } from '@/shared/ui/aviso-de-tope'
import type { TablaDeAyuda } from '../../../../entities/cotizador/ayuda'
import { CifraDeLaAyuda, type UsoDeLaCifra } from './cifra-de-la-ayuda'
import { TITULO_DE_SECCION } from './textos'

type Props = {
  tabla: TablaDeAyuda
  uso: UsoDeLaCifra | null
}

// Una tabla de ayuda de la empresa, en su sección: dos columnas (texto · monto) con cebra. Un rango muestra dos cifras, «900,00 US$ – 2.500,00 US$», y
// cada una se puede tocar: va a la celda de monto elegida.
export function TablaDeLaEmpresa({ tabla, uso }: Props) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2">
      <h3 id={id} className={TITULO_DE_SECCION}>
        {tabla.titulo}
      </h3>
      {tabla.filas.length === 0 ? (
        <p className="text-(length:--text-sm) text-(--color-ink-soft)">Sin filas todavía.</p>
      ) : (
        <table className="w-full table-fixed text-(length:--text-sm)">
          <thead className="sr-only">
            <tr>
              <th scope="col">Texto</th>
              <th scope="col">Monto</th>
            </tr>
          </thead>
          <tbody>
            {tabla.filas.map((fila, i) => (
              <tr key={i} className="even:bg-(--color-fila-alterna)">
                <td className="px-2 py-1 align-middle [overflow-wrap:anywhere]">{fila.texto}</td>
                <td className="px-2 py-1 text-right align-middle whitespace-nowrap">
                  <span className="inline-flex flex-wrap items-center justify-end gap-x-1">
                    <CifraDeLaAyuda
                      monto={fila.monto}
                      moneda={tabla.moneda}
                      origen="empresa"
                      uso={uso}
                    />
                    {fila.hasta === null ? null : (
                      <>
                        <span aria-hidden>–</span>
                        <CifraDeLaAyuda
                          monto={fila.hasta}
                          moneda={tabla.moneda}
                          origen="empresa"
                          uso={uso}
                        />
                      </>
                    )}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {tabla.hayMasFilas ? <AvisoDeTope texto="Se muestran las primeras 100 filas." /> : null}
    </section>
  )
}
