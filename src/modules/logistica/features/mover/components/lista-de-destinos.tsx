'use client'

import { useEnLinea } from '@/shared/ui/use-en-linea'
import { useId } from 'react'
import {
  DIALOGO_MOVER,
  DIALOGO_QUE_FALTA,
  type TipoDeDialogo,
} from '../../../entities/mover/dialogo-de-que-falta'
import { NOMBRE_SIN_FASE } from '../../../entities/mover/cadena'
import type { CaminoQueSigue } from '../../../entities/mover/camino-que-sigue'
import type { listaDeDestinos } from '../../../entities/mover/ganada'
import { HAY_MAS_DESTINOS } from '../../../entities/mover/textos'
import type { UnidadAbierta } from '../../../entities/nucleo/unidad'
import type { QueFalta } from '../actions/leer-que-falta'
import type { useParaMover } from '../hooks/use-para-mover'
import { EstadoDeLaLectura } from './estado-de-la-lectura'
import { AvisosDeLaLista, NOTA_DE_QUE_FALTA } from './avisos-de-la-lista'
import { LineaDeAhora } from './linea-de-ahora'
import { LoQueSigue } from './lo-que-sigue'
import { renglonDe } from './renglon-de'
import { RenglonDeUnDestino } from './renglon-de-un-destino'

export type ListaDeQueFalta = ReturnType<typeof listaDeDestinos<QueFalta['destinos'][number]>>

// Lo que recibe quien dibuja lo leído de «Qué falta»: la lista de un vehículo o el renglón «Paso» de un ítem de repuesto.
export type PropsDeLaLista = {
  unidad: UnidadAbierta
  paraMover: ReturnType<typeof useParaMover>
  // Nula mientras la lectura no está.
  lista: ListaDeQueFalta | null
  // Nulo fuera de la página de la unidad o sin nada por delante.
  camino: CaminoQueSigue | null
  alElegir: (tipo: TipoDeDialogo, faseId: string) => void
  alGanar: () => void
}

// Lo que se ve de «Qué falta»: dónde está, lo que pasa con la fase actual, un renglón por destino y, si sobra lugar, el camino que sigue. En «La ganamos», sólo las fases que
// no son la subasta.
export function ListaDeDestinos({
  unidad,
  paraMover,
  lista,
  camino,
  alElegir,
  alGanar,
}: PropsDeLaLista) {
  const { lectura, actualizando, releer, reintentar } = paraMover
  const enLinea = useEnLinea()
  const idSinConexion = useId()
  if (lectura.tipo !== 'listo' || lista === null) {
    return lectura.tipo === 'listo' ? null : (
      <EstadoDeLaLectura lectura={lectura} reintentar={reintentar} />
    )
  }
  const { dato } = lectura
  const { vista } = lista
  const actual = dato.faseActual ?? { nombre: NOMBRE_SIN_FASE, color: null }
  // `minmax(0,1fr)`: un nombre de fase largo se corta con «…» en vez de ensanchar la columna.
  return (
    <div
      className="grid grid-cols-[minmax(0,1fr)] gap-2"
      data-hueco="que-falta"
      data-estado="listo"
    >
      <LineaDeAhora
        fase={actual}
        desde={unidad.faseDesde}
        idSinConexion={idSinConexion}
        enLinea={enLinea}
        actualizando={actualizando}
      />
      <AvisosDeLaLista dato={dato} lista={lista} alGanar={alGanar} />
      {vista.destinos.length > 0 ? (
        <ul className="grid grid-cols-[minmax(0,1fr)] gap-2" aria-label="A dónde puede pasar">
          {vista.destinos.map((destino) => (
            <RenglonDeUnDestino
              key={destino.faseId}
              destino={destino}
              desde={actual}
              renglon={renglonDe(destino, dato.puedeMover)}
              enLinea={enLinea}
              idSinConexion={idSinConexion}
              alVer={() => {
                alElegir(DIALOGO_QUE_FALTA, destino.faseId)
              }}
              alMover={() => {
                alElegir(DIALOGO_MOVER, destino.faseId)
              }}
              releer={releer}
            />
          ))}
        </ul>
      ) : null}
      {dato.hayMasDestinos ? <p className={NOTA_DE_QUE_FALTA}>{HAY_MAS_DESTINOS}</p> : null}
      {camino && vista.destinos.length > 0 ? (
        <LoQueSigue camino={camino} renglones={vista.destinos.length} />
      ) : null}
    </div>
  )
}
