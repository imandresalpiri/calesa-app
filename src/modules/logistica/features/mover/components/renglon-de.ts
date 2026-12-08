import { etiquetaDeRequisito, type DestinoConVista } from '@/modules/flujos/client'
import { renglonDeDestino, type RenglonDeDestino } from '../../../entities/mover/renglon-de-destino'

// La vista previa de un destino, resumida para su renglón. Sin `flujos.mover` la base responde además «tu rol no puede»: eso es el permiso, no un impedimento del destino.
export function renglonDe(destino: DestinoConVista, puedeMover: boolean): RenglonDeDestino {
  const { vista } = destino
  if (vista === null) return renglonDeDestino({ vista: null, puedeMover })
  const otros = vista.codigos.filter(
    (c) => c !== 'requisitos' && c !== 'nota' && (puedeMover || c !== 'rol'),
  )
  return renglonDeDestino({
    vista: {
      faltan: vista.faltan.map(etiquetaDeRequisito),
      impedido: !vista.ok && (vista.codigos.length === 0 || otros.length > 0),
    },
    puedeMover,
  })
}
