'use client'

import { Aviso } from '@/shared/ui/aviso'
import type { ErrorApp } from '@/shared/lib/errores'
import {
  AVISO_DE_OTRA_CON_COMPROBANTE,
  frasesDeMarcar,
  type EfectosConNombres,
} from '../../../entities/final/efectos'
import { useAyudasDeLaFinal, type ElegidoParaLaFinal } from './ayudas-de-la-final'
import { LoQueFalta } from './lo-que-falta'
import { LoQuePasara } from './lo-que-pasara'

export type Elegidos = { lead?: ElegidoParaLaFinal; vehiculo?: ElegidoParaLaFinal }

type Lectura = {
  efectos: EfectosConNombres | null
  error: ErrorApp | null
  leyendo: boolean
  reintentar: () => void
}

// «Marcar final» se enciende cuando no falta nada: es una preventa con lead y vehículo, y ninguna otra del vehículo tiene un comprobante vigente.
export function sePuedeMarcar(efectos: EfectosConNombres | null): boolean {
  return (
    efectos?.clase === 'preventa' &&
    efectos.leadId !== null &&
    efectos.vehiculoId !== null &&
    !efectos.otraConComprobante
  )
}

type Props = {
  lectura: Lectura
  elegidos: Elegidos
  // El rechazo de marcar: el de un dato elegido se dice en su campo.
  rechazo: ErrorApp | null
  alElegir: (cual: keyof Elegidos, elegido: ElegidoParaLaFinal | undefined) => void
}

// Por qué lo elegido en un campo no sirve: lo dijo la base al marcar, o al releer ya no se puede usar.
function errorDelCampo(
  cual: 'lead' | 'vehiculo',
  { lectura, elegidos, rechazo }: Omit<Props, 'alElegir'>,
): string | null {
  if (rechazo?.causa === cual) {
    return rechazo.mensaje
  }
  const sinUso =
    elegidos[cual] !== undefined &&
    !lectura.leyendo &&
    lectura.efectos !== null &&
    (cual === 'lead' ? lectura.efectos.leadId : lectura.efectos.vehiculoId) === null
  return sinUso ? 'Ya no se puede usar: elige otro.' : null
}

// Los campos que le faltan a la cotización, cada uno con su buscador en línea (nunca otro modal).
function LosQueFaltan(props: Props) {
  const { lectura, elegidos, alElegir } = props
  const { BuscadorDeLead, BuscadorDeVehiculo } = useAyudasDeLaFinal()
  const { efectos } = lectura
  if (efectos === null) {
    return null
  }
  return (
    <>
      {elegidos.vehiculo !== undefined || efectos.vehiculoId === null ? (
        <LoQueFalta
          nombre="Vehículo"
          elegido={elegidos.vehiculo}
          error={errorDelCampo('vehiculo', props)}
          alCambiar={() => {
            alElegir('vehiculo', undefined)
          }}
          buscador={
            <BuscadorDeVehiculo
              origenId={efectos.origenId}
              alElegir={(elegido) => {
                alElegir('vehiculo', elegido)
              }}
            />
          }
        />
      ) : null}
      {elegidos.lead !== undefined || efectos.leadId === null ? (
        <LoQueFalta
          nombre="Cliente"
          elegido={elegidos.lead}
          error={errorDelCampo('lead', props)}
          alCambiar={() => {
            alElegir('lead', undefined)
          }}
          buscador={
            <BuscadorDeLead
              alElegir={(elegido) => {
                alElegir('lead', elegido)
              }}
            />
          }
        />
      ) : null}
    </>
  )
}

// El cuerpo de «Marcar final»: qué pasará, lo que falta elegir y lo que lo impide.
export function CuerpoDeMarcar(props: Props) {
  const { efectos, error, reintentar } = props.lectura
  if (efectos?.clase === 'final') {
    return <Aviso tono="aviso">Esta cotización ya es la final. Recarga para verla.</Aviso>
  }
  return (
    <>
      <LoQuePasara
        frases={efectos === null ? null : frasesDeMarcar(efectos)}
        error={error}
        alReintentar={reintentar}
      />
      {efectos?.otraConComprobante === true ? (
        <Aviso tono="aviso">{AVISO_DE_OTRA_CON_COMPROBANTE}</Aviso>
      ) : null}
      <LosQueFaltan {...props} />
    </>
  )
}
