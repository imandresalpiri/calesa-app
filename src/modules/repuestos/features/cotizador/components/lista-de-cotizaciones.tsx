'use client'

import type { Route } from 'next'
import { useRouter } from 'next/navigation'
import { parseAsString, useQueryState } from 'nuqs'
import { textoDelTope } from '@/shared/lib/conteo'
import { AvisoDeTope } from '@/shared/ui/aviso-de-tope'
import { EstadoVacio } from '@/shared/ui/estados'
import { useEnLinea } from '@/shared/ui/use-en-linea'
import { motivoParaElegir } from '../../../entities/cotizador/acciones-de-la-tarjeta'
import { TOPE_DE_COTIZACIONES, rutaDeLaCotizacion } from '../../../entities/cotizador/cotizacion'
import { repartirLaLista, type FilaDeLaLista } from '../../../entities/cotizador/lista-del-proyecto'
import { CLAVE_DE_COTIZACION } from '../../../entities/cotizador/paneles'
import { useAceptarPorUrl, useAnularPorUrl } from '../hooks/use-confirmacion-de-cotizacion-por-url'
import { ConfirmacionesDeCotizacion } from './confirmaciones-de-cotizacion'
import { menuDeLaCotizacion } from './menu-de-la-cotizacion'
import { TarjetaDeCotizacion } from './tarjeta-de-cotizacion'
import { TarjetaDeLaAceptada } from './tarjeta-de-la-aceptada'

type Props = {
  proyectoId: string
  filas: readonly FilaDeLaLista[]
  hayMas: boolean
  // `repuestos.editar`: aceptar fija el precio de los ítems.
  puedeEditarItems: boolean
  cerrado: boolean
}

// Las cotizaciones de un proyecto (8.12-3, C11; T930): la aceptada arriba, sola y a todo el ancho (sin aceptada no se reserva el lugar), y debajo las demás en una
// grilla de filas iguales, la más nueva primero y las anuladas al final. Tocar una abre su hoja; el «⋯» de su esquina ofrece lo que la entidad permite («Abrir»,
// «Aceptar», «Anular») sin leer nada al abrirse: sale de la fila y de lo que la página ya sabe de quien mira y del proyecto. Las confirmaciones están en la URL
// con la cotización elegida (`?cotizacion=`) y se montan una vez, acá. Columnas `minmax(0, 1fr)`: con el texto al 200 % nada ensancha la página.
export function ListaDeCotizaciones({
  proyectoId,
  filas,
  hayMas,
  puedeEditarItems,
  cerrado,
}: Props) {
  const router = useRouter()
  const enLinea = useEnLinea()
  const [elegida] = useQueryState(CLAVE_DE_COTIZACION, parseAsString)
  const entradaDe = (f: FilaDeLaLista) => ({
    estado: f.estado,
    total: f.total,
    puedeEditarItems,
    cerrado,
    enLinea,
  })
  const fila = filas.find((f) => f.id === elegida) ?? null
  const aceptar = useAceptarPorUrl(motivoParaElegir('aceptar', fila && entradaDe(fila)))
  const anular = useAnularPorUrl(motivoParaElegir('anular', fila && entradaDe(fila)))
  if (filas.length === 0) {
    return <EstadoVacio titulo="Todavía no hay cotizaciones en este proyecto." compacto />
  }
  const abrir = (c: FilaDeLaLista) => {
    router.push(rutaDeLaCotizacion(proyectoId, c.id) as Route)
  }
  const { aceptada, demas } = repartirLaLista(filas)
  const accionesDe = (c: FilaDeLaLista) =>
    menuDeLaCotizacion(entradaDe(c), (clave) => {
      if (clave === 'abrir') abrir(c)
      else if (clave === 'aceptar') aceptar.abrir(c.id)
      else anular.abrir(c.id)
    })
  return (
    <div className="grid gap-3">
      {aceptada ? (
        <ul className="grid grid-cols-[minmax(0,1fr)]" aria-label="Cotización aceptada">
          <TarjetaDeLaAceptada
            fila={aceptada}
            alAbrir={() => {
              abrir(aceptada)
            }}
            acciones={accionesDe(aceptada)}
          />
        </ul>
      ) : null}
      {demas.length > 0 ? (
        <ul
          className="grid auto-rows-fr grid-cols-[minmax(0,1fr)] gap-3 sm:grid-cols-[repeat(2,minmax(0,1fr))] xl:grid-cols-[repeat(3,minmax(0,1fr))]"
          aria-label="Cotizaciones del proyecto"
        >
          {demas.map((c) => (
            <TarjetaDeCotizacion
              key={c.id}
              fila={c}
              alAbrir={() => {
                abrir(c)
              }}
              acciones={accionesDe(c)}
            />
          ))}
        </ul>
      ) : null}
      {hayMas ? (
        <AvisoDeTope
          texto={textoDelTope(TOPE_DE_COTIZACIONES, {
            sustantivo: 'cotizaciones',
            articulo: 'las',
          })}
        />
      ) : null}
      <ConfirmacionesDeCotizacion
        proyectoId={proyectoId}
        cotizacion={fila}
        aceptar={aceptar}
        anular={anular}
      />
    </div>
  )
}
