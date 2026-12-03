'use client'

import { estadoDelBoton, type DestinoConVista } from '@/modules/flujos/client'
import { Aviso } from '@/shared/ui/aviso'
import { Button } from '@/shared/ui/button'
import { textoDeMoverA, tituloDeQueFalta } from '../../../../entities/mover/renglon-de-destino'
import type { UnidadAbierta } from '../../../../entities/nucleo/unidad'
import type { AccionesDeQueFalta } from '../../hooks/use-acciones-de-que-falta'
import type { BorradorDeMover } from '../../hooks/use-borrador-de-mover'
import type { MoverLaUnidad } from '../../hooks/use-mover-la-unidad'
import { renglonDe } from '../renglon-de'
import { RequisitosDeUnDestino } from '../requisitos-de-un-destino'
import { FormularioDeMover, PieDeMover } from './formulario-de-mover'

// Lo que el modal pone en su título, su cuerpo y su pie.
export type PartesDelModal = { titulo: string; cuerpo: React.ReactNode; pie: React.ReactNode }

type DeUnDestino = {
  unidad: UnidadAbierta
  destino: DestinoConVista
  puedeMover: boolean
  acciones: AccionesDeQueFalta
}

// Por qué no se puede mover, cuando no es un requisito: el permiso o el rol.
function motivoDelDestino({ unidad, destino, puedeMover }: Omit<DeUnDestino, 'acciones'>) {
  const renglon = renglonDe(destino, puedeMover)
  if (puedeMover && renglon.tipo !== 'impedido') return null
  return estadoDelBoton({ puedeMover, vista: destino.vista, nota: ' ', tipo: unidad.tipo }).motivo
}

// «Qué falta para «X»»: los requisitos del destino, cada uno con su única acción; con todo listo, el pie ofrece «Mover a «X»».
export function partesDeQueFalta({
  alCerrar,
  alMover,
  releer,
  ...pedido
}: DeUnDestino & {
  alCerrar: () => void
  alMover: () => void
  releer: () => void
}): PartesDelModal {
  const { unidad, destino, puedeMover, acciones } = pedido
  const motivo = motivoDelDestino({ unidad, destino, puedeMover })
  const nombre = textoDeMoverA(destino.nombre, unidad.faseId === null)
  return {
    titulo: tituloDeQueFalta(destino.nombre),
    cuerpo: (
      <>
        {motivo ? (
          <p className="text-(length:--text-sm) text-(--color-ink-soft)">{motivo}</p>
        ) : null}
        {destino.vista ? (
          <RequisitosDeUnDestino requisitos={destino.vista.requisitos} acciones={acciones} />
        ) : (
          <Aviso tono="peligro">
            <p>{destino.errorDeLaVista}</p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-2 min-h-11 md:min-h-8"
              onClick={releer}
            >
              Reintentar
            </Button>
          </Aviso>
        )}
      </>
    ),
    pie: (
      <>
        <Button type="button" variant="ghost" onClick={alCerrar}>
          Cerrar
        </Button>
        {renglonDe(destino, puedeMover).boton === 'mover' ? (
          <Button
            type="button"
            onClick={alMover}
            disabled={!acciones.enLinea}
            aria-describedby={acciones.enLinea ? undefined : acciones.idSinConexion}
          >
            {nombre}
          </Button>
        ) : null}
      </>
    ),
  }
}

// «Mover a «X»»: la nota y el botón de mover.
export function partesDeMover({
  unidad,
  destino,
  borrador,
  mover,
  acciones,
  alCancelar,
}: Omit<DeUnDestino, 'puedeMover'> & {
  borrador: BorradorDeMover
  mover: MoverLaUnidad
  alCancelar: () => void
}): PartesDelModal {
  return {
    titulo: textoDeMoverA(destino.nombre, unidad.faseId === null),
    cuerpo: (
      <FormularioDeMover unidad={unidad} destino={destino} borrador={borrador} mover={mover} />
    ),
    pie: (
      <PieDeMover
        unidad={unidad}
        destino={destino}
        mover={mover}
        enLinea={acciones.enLinea}
        idSinConexion={acciones.idSinConexion}
        alCancelar={alCancelar}
      />
    ),
  }
}
