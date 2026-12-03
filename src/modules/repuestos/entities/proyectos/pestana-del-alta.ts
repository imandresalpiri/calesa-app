import { ORIGEN_SIN_VEHICULO } from '@/shared/lib/rutas'
import type { OrigenDelProyecto } from './borrador'
import type { EstadoDelFormulario } from './cliente-del-formulario'

// La pestaña de `/repuestos` desde la que se abre «Nuevo proyecto»: con qué empieza el formulario y qué avisa si el proyecto va a quedar en otra. Puro.

export type PestanaDelAlta = {
  // El origen de la pestaña; nulo en «Sin vehículo».
  origenId: string | null
  // Si ahí se crea un proyecto de un vehículo: un origen que usa repuestos.
  deVehiculo: boolean
  // Los orígenes que usan repuestos, para nombrar el de un vehículo de otra pestaña.
  origenes: readonly { origenId: string; nombre: string }[]
}

export function origenInicialDelProyecto(pestana: PestanaDelAlta): OrigenDelProyecto {
  return pestana.deVehiculo ? 'vehiculo' : 'externo'
}

type DeLoEscrito = Pick<EstadoDelFormulario, 'origen' | 'vehiculoId' | 'vehiculoOrigenId'>

/** El `?origen=` de la pestaña donde queda el proyecto que se está llenando; nulo mientras no se sabe (de un vehículo sin elegir). */
export function claveDondeQueda(valores: DeLoEscrito): string | null {
  if (valores.origen === 'externo') return ORIGEN_SIN_VEHICULO
  return valores.vehiculoId !== '' && valores.vehiculoOrigenId !== ''
    ? valores.vehiculoOrigenId
    : null
}

/** Lo que se avisa antes de guardar un proyecto que queda en otra pestaña. De un origen sin repuestos no avisa: la base lo rechaza y dice por qué. */
export function avisoDeOtraPestana(pestana: PestanaDelAlta, valores: DeLoEscrito): string | null {
  const clave = claveDondeQueda(valores)
  if (clave === null || clave === (pestana.origenId ?? ORIGEN_SIN_VEHICULO)) return null
  if (clave === ORIGEN_SIN_VEHICULO) {
    return 'Un proyecto externo queda en «Sin vehículo»: al guardar pasas a esa pestaña.'
  }
  const origen = pestana.origenes.find((cada) => cada.origenId === clave)
  return origen ? `Ese vehículo es de ${origen.nombre}: al guardar pasas a esa pestaña.` : null
}
