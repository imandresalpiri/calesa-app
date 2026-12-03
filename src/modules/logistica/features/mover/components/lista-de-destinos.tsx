'use client'

import { MOTIVO_SIN_PERMISO_DE_MOVER_UN_REPUESTO } from '@/modules/flujos/client'
import { useEnLinea } from '@/shared/ui/use-en-linea'
import { useId } from 'react'
import {
  DIALOGO_MOVER,
  DIALOGO_QUE_FALTA,
  type TipoDeDialogo,
} from '../../../entities/mover/dialogo-de-que-falta'
import type { listaDeDestinos } from '../../../entities/mover/ganada'
import { HAY_MAS_DESTINOS, SIN_DESTINOS, SIN_FASE } from '../../../entities/mover/textos'
import type { UnidadAbierta } from '../../../entities/nucleo/unidad'
import type { QueFalta } from '../actions/leer-que-falta'
import type { useParaMover } from '../hooks/use-para-mover'
import { EstadoDeLaLectura } from './estado-de-la-lectura'
import { FueraDeRegla } from './fuera-de-regla'
import { LineaDeEstado } from './linea-de-estado'
import { LineaDeGanada } from './linea-de-ganada'
import { renglonDe } from './renglon-de'
import { RenglonDeUnDestino } from './renglon-de-un-destino'

export type ListaDeQueFalta = ReturnType<typeof listaDeDestinos<QueFalta['destinos'][number]>>

type Props = {
  unidad: UnidadAbierta
  paraMover: ReturnType<typeof useParaMover>
  // Nula mientras la lectura no está.
  lista: ListaDeQueFalta | null
  alElegir: (tipo: TipoDeDialogo, faseId: string) => void
  alGanar: () => void
}

const NOTA = 'text-(length:--text-sm) text-(--color-ink-soft)'

// Lo que se ve de «Qué falta»: la línea de estado, lo que pasa con la fase actual y un renglón por destino. En «La ganamos», sólo las fases que no son la subasta.
export function ListaDeDestinos({ unidad, paraMover, lista, alElegir, alGanar }: Props) {
  const { lectura, actualizando, releer, reintentar } = paraMover
  const enLinea = useEnLinea()
  const idSinConexion = useId()
  if (lectura.tipo !== 'listo' || lista === null) {
    return lectura.tipo === 'listo' ? null : (
      <EstadoDeLaLectura lectura={lectura} reintentar={reintentar} />
    )
  }
  const { dato } = lectura
  const { modo, vista, ofrecer } = lista
  return (
    <div className="grid gap-2" data-hueco="que-falta" data-estado="listo">
      <LineaDeEstado id={idSinConexion} enLinea={enLinea} actualizando={actualizando} />
      {dato.faseActualId === null ? <p className={NOTA}>{SIN_FASE}</p> : null}
      {dato.fueraDeRegla.length > 0 ? <FueraDeRegla faltan={dato.fueraDeRegla} /> : null}
      <LineaDeGanada modo={modo} ofrecer={ofrecer} alGanar={alGanar} />
      {!dato.puedeMover && unidad.tipo === 'repuesto' && vista.destinos.length > 0 ? (
        <p className={NOTA}>{MOTIVO_SIN_PERMISO_DE_MOVER_UN_REPUESTO}</p>
      ) : null}
      {vista.diceSinDestinos ? <p className={NOTA}>{SIN_DESTINOS}</p> : null}
      {vista.destinos.length > 0 ? (
        <ul className="grid gap-2" aria-label="A dónde puede pasar">
          {vista.destinos.map((destino) => (
            <RenglonDeUnDestino
              key={destino.faseId}
              destino={destino}
              renglon={renglonDe(destino, dato.puedeMover)}
              sinFase={unidad.faseId === null}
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
      {dato.hayMasDestinos ? <p className={NOTA}>{HAY_MAS_DESTINOS}</p> : null}
    </div>
  )
}
