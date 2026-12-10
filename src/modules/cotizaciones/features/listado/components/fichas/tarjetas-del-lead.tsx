'use client'

import { useEffect, useEffectEvent } from 'react'
import { ResultadoDeLaBusqueda } from '@/shared/ui/ficha-en-bloques/resultado-de-la-busqueda'
import type { BusquedaDelBloque } from '@/shared/ui/ficha-en-bloques/use-busqueda-del-bloque'
import { finalesDeMas } from '../../../../entities/listado/destacadas-del-lead'
import { rutaDelListado } from '../../../../entities/ruta-de-la-hoja'
import { EsqueletoDeLasTarjetas } from '../../../fichas/components/esqueleto-de-las-tarjetas'
import { useTarjetasBuscadasDelLead } from '../../hooks/use-tarjetas-buscadas-del-lead'
import { useTarjetasDelLead } from '../../hooks/use-tarjetas-del-lead'
import { FinalesDeMas } from './finales-de-mas'
import { TarjetasDeLaFicha, type PropsDeTarjetasDeLaFicha } from './tarjetas-de-la-ficha'

export type PropsDeLasTarjetasDelLead = Pick<
  PropsDeTarjetasDeLaFicha,
  'Imagen' | 'compartir' | 'dialogos' | 'usarMenus' | 'vacio'
> & {
  leadId: string
  // La lupa del título del bloque (`useBusquedaDeLasCotizacionesDelLead()`): con un término, las tarjetas son las que coinciden.
  busqueda?: BusquedaDelBloque | undefined
  // Lo que dice la lectura de siempre, para la pastilla de la cabecera del bloque: las leídas y si hay más.
  alContar?: ((leidas: number, hayMas: boolean) => void) | undefined
}

const ETIQUETA = 'Cotizaciones del lead'

// Las cotizaciones de la ficha del lead: 10 de las que quien mira ve (la RLS recorta), con sus finales y aprobadas primero (la destacada en la ranura fija) y después las más
// recientes, en una fila de tarjetas con «Ver más» a `/cotizaciones?lead=` si hay más. Se lee al montarse, desde el navegador. Quien la monta pone `key={leadId}`. Con un término en la lupa, las 10 más recientes que
// coinciden (`ResultadoDeLaBusqueda`: atenuadas mientras llega otra, «No se pudo buscar», «Nada con «…»») y «Ver todas en Cotizaciones» a `/cotizaciones?lead=&q=`; la
// lectura de siempre corre recién sin término.
export function TarjetasDelLead({
  leadId,
  busqueda,
  alContar,
  ...resto
}: PropsDeLasTarjetasDelLead) {
  const termino = busqueda?.termino ?? null
  const lectura = useTarjetasDelLead(leadId)
  const buscada = useTarjetasBuscadasDelLead(leadId, termino)
  const leerLaPrimera = useEffectEvent(lectura.leerLaPrimera)
  const sinTermino = termino === null
  useEffect(() => {
    if (sinTermino) {
      leerLaPrimera()
    }
  }, [sinTermino])
  const { leido } = lectura
  const contar = useEffectEvent((leidas: number, hayMas: boolean) => alContar?.(leidas, hayMas))
  useEffect(() => {
    if (leido !== null) {
      contar(leido.filas.length, leido.hayMas)
    }
  }, [leido])
  if (termino !== null && busqueda) {
    return (
      <ResultadoDeLaBusqueda
        lectura={buscada}
        termino={termino}
        vacio={(datos) => datos.filas.length === 0}
        esqueleto={<EsqueletoDeLasTarjetas sinPie sinRanura />}
        alLimpiar={busqueda.limpiar}
      >
        {(datos) => (
          <TarjetasDeLaFicha
            {...resto}
            etiqueta={ETIQUETA}
            tituloDelError="No se pudo buscar"
            lectura={{
              leida: true,
              fallo: false,
              alReintentar: buscada.reintentar,
              // Un cambio en una tarjeta mientras se busca: la búsqueda se repite y lo de siempre también, si ya se había leído (cerrar la lupa no muestra lo viejo).
              alReleer: () => {
                buscada.reintentar()
                if (leido !== null) {
                  lectura.reintentar()
                }
              },
            }}
            filas={datos.filas}
            verMas={datos.hayMas ? rutaDelListado({ lead: leadId, q: termino }) : null}
            textoDeVerMas="Ver todas en Cotizaciones"
          />
        )}
      </ResultadoDeLaBusqueda>
    )
  }
  const demas = finalesDeMas(leido?.finales ?? 0, leadId)
  return (
    <TarjetasDeLaFicha
      {...resto}
      etiqueta={ETIQUETA}
      etiquetaDeLaDestacada="Cotización destacada del lead"
      bajoLaDestacada={demas === null ? null : <FinalesDeMas {...demas} />}
      tituloDelError="No pudimos cargar las cotizaciones."
      lectura={{
        leida: leido !== null,
        fallo: lectura.error !== null,
        alReintentar: lectura.reintentar,
        alReleer: lectura.reintentar,
      }}
      filas={leido?.filas ?? []}
      verMas={leido?.hayMas === true ? rutaDelListado({ lead: leadId }) : null}
    />
  )
}
