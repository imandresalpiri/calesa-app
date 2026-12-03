// «Usa repuestos» de un origen (docs/GLOSARIO.md), el interruptor de su pestaña Fases. Apagarlo con proyectos abiertos pide confirmar y dice cuántos: siguen
// visibles hasta cerrarse y no se crean nuevos. Puro; la regla la vuelve a comprobar `origen_usa_repuestos_guardar()`.
import { conteoAcotado, conteoCorto } from '@/shared/lib/conteo'

// La confirmación de apagar, en la URL de la pestaña (`?panel=apagar-repuestos`).
export const PANEL_APAGAR_REPUESTOS = 'apagar-repuestos'

// La base cuenta hasta uno más (`origen_repuestos_abiertos`): más que el tope se dice «200+».
export const TOPE_DE_PROYECTOS_ABIERTOS = 200

export const AYUDA_DE_USA_REPUESTOS = 'Apagado, no se crean proyectos para sus vehículos.'
export const MOTIVO_SIN_CAMBIAR_USA_REPUESTOS = 'Lo cambia quien gestiona los orígenes.'

// Lo que el interruptor necesita del origen; `actualizadoEn` es la versión que manda la escritura.
export type OrigenQueUsaRepuestos = {
  id: string
  nombre: string
  usaRepuestos: boolean
  actualizadoEn: string
}

// Lo que se confirma al apagar, con los abiertos tal como los devolvió la base (hasta el tope + 1).
export function confirmacionDeApagar(nombre: string, abiertos: number) {
  const conteo = conteoAcotado(abiertos, TOPE_DE_PROYECTOS_ABIERTOS)
  const uno = conteo.n === 1 && !conteo.hayMas
  return {
    titulo: `¿Apagar repuestos en ${nombre}?`,
    descripcion: uno
      ? 'Tiene 1 proyecto abierto. Sigue visible hasta cerrarse y no se crean nuevos.'
      : `Tiene ${conteoCorto(conteo)} proyectos abiertos. Siguen visibles hasta cerrarse y no se crean nuevos.`,
  }
}

// Por qué `?panel=apagar-repuestos` no abre la confirmación, o null si la abre. `abiertos` es nulo para quien no gestiona los orígenes (no los cuenta).
export function motivoParaNoConfirmarApagar(
  origen: Pick<OrigenQueUsaRepuestos, 'nombre' | 'usaRepuestos'>,
  abiertos: number | null,
): string | null {
  if (abiertos === null) {
    return MOTIVO_SIN_CAMBIAR_USA_REPUESTOS
  }
  if (!origen.usaRepuestos) {
    return `${origen.nombre} ya no usa repuestos.`
  }
  return abiertos === 0
    ? `${origen.nombre} no tiene proyectos de repuestos abiertos: se apaga sin confirmar.`
    : null
}
