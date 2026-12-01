import { claveDeTelefonoExtra } from '../../../entities/telefonos-extra-del-alta'
import type { Estado } from './estado-del-alta'

// Las filas de los teléfonos extra de «Nuevo lead» y sus motivos. Un motivo va por el índice de la fila (`telefonos_extra.<i>`, la clave
// del `hint` de la base): quitar una fila corre los de abajo, así cada motivo sigue junto a su teléfono. Todo puro.

const PREFIJO = 'telefonos_extra.'

const indiceDe = (clave: string): number | null => {
  if (!clave.startsWith(PREFIJO)) {
    return null
  }
  const resto = clave.slice(PREFIJO.length)
  return /^\d+$/.test(resto) ? Number(resto) : null
}

// Una fila nueva, vacía, al final. El id lo pone quien llama: el de la fila que guardará la base.
export function conExtraAgregado(antes: Estado, id: string): Estado {
  return { ...antes, extras: [...antes.extras, { id, telefono: '' }], aviso: null }
}

// Lo escrito en una fila: su motivo ya no vale y el aviso general tampoco.
export function conExtraCambiado(antes: Estado, indice: number, telefono: string): Estado {
  const { [claveDeTelefonoExtra(indice)]: _resuelto, ...errores } = antes.errores
  return {
    ...antes,
    extras: antes.extras.map((extra, i) => (i === indice ? { ...extra, telefono } : extra)),
    errores,
    aviso: null,
  }
}

// Sin la fila: su motivo se va y los de las filas de abajo suben un lugar, con ellas.
export function sinElExtra(antes: Estado, indice: number): Estado {
  const errores: Record<string, string> = {}
  for (const [clave, motivo] of Object.entries(antes.errores)) {
    const i = indiceDe(clave)
    if (i === null || i < indice) {
      errores[clave] = motivo
    } else if (i > indice) {
      errores[claveDeTelefonoExtra(i - 1)] = motivo
    }
  }
  return { ...antes, extras: antes.extras.filter((_, i) => i !== indice), errores, aviso: null }
}
