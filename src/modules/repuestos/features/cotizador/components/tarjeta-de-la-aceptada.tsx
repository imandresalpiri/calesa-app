'use client'

import { formatearFecha } from '@/shared/lib/fechas'
import { Button } from '@/shared/ui/button'
import { AbrirResumen, MasAcciones, TarjetaDeLista, type AccionDeMenu } from '@/shared/ui/lista'
import { Monto } from '@/shared/ui/monto'
import { useRegional } from '@/shared/ui/regional'
import {
  textoDeLosRepuestos,
  totalDeRepuestos,
  type FilaDeLaLista,
} from '../../../entities/cotizador/lista-del-proyecto'
import { EstadoDeCotizacion } from './estado-de-cotizacion'
import { tituloDeLaCotizacion } from './tarjeta-de-cotizacion'

type Props = {
  fila: FilaDeLaLista
  acciones: readonly AccionDeMenu[]
  alAbrir: () => void
}

// La cotización aceptada del proyecto, a todo el ancho y arriba de las demás (T930): «Cotización N.º 3» con su insignia «Aceptada», el total grande (nulo es «Sin
// total», nunca 0), cuántos repuestos y en qué bloques, cuándo se aceptó y quién la creó. «Abrir» y el «⋯» (los mismos que los de cualquier tarjeta) están siempre a la vista. El borde
// de éxito va con el texto «Aceptada»: el color nunca es lo único que lo dice.
export function TarjetaDeLaAceptada({ fila: c, acciones, alAbrir }: Props) {
  const { zonaHoraria } = useRegional()
  const titulo = tituloDeLaCotizacion(c.numero)
  return (
    <TarjetaDeLista
      conBordeDeExito
      alAbrir={alAbrir}
      acciones={<MasAcciones nombre={titulo} id={`cotizacion-${c.id}-mas`} acciones={acciones} />}
    >
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
        <AbrirResumen nombre={titulo} className="min-w-0 font-semibold break-words">
          {titulo}
        </AbrirResumen>
        <EstadoDeCotizacion estado={c.estado} />
      </div>
      <div className="flex min-w-0 flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="grid min-w-0 gap-1">
          <p
            className="inline-flex min-h-10 items-center tabular-nums"
            data-total-de-la-aceptada=""
          >
            {c.total === null ? (
              <span className="text-(length:--text-lg) text-(--color-ink-soft)">Sin total</span>
            ) : (
              <Monto
                valor={Number(c.total)}
                moneda={c.moneda}
                className="text-(length:--text-2xl) font-bold"
              />
            )}
          </p>
          <p className="min-w-0 text-(length:--text-sm) break-words">
            {totalDeRepuestos(c.importados, c.locales)}
            {c.importados + c.locales > 0
              ? ` · ${textoDeLosRepuestos(c.importados, c.locales)}`
              : null}
          </p>
          <p className="min-w-0 text-(length:--text-sm) break-words text-(--color-ink-soft)">
            {c.aceptadaEn
              ? `Aceptada el ${formatearFecha(c.aceptadaEn, { zona: zonaHoraria })}`
              : 'Aceptada'}
            {` · Creada el ${formatearFecha(c.creadoEn, { zona: zonaHoraria })}`}
            {c.creadaPor ? ` por ${c.creadaPor}` : null}
          </p>
        </div>
        <Button variant="outline" onClick={alAbrir}>
          Abrir
        </Button>
      </div>
    </TarjetaDeLista>
  )
}
