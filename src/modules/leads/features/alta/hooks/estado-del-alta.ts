import type { ValorDeFormulario, ValoresDeFormulario } from '@/shared/lib/campos'
import type { ErrorApp } from '@/shared/lib/errores'
import { CLAVE_DEL_ALTA } from '../../../entities/alta'
import {
  paisAlCambiarElTelefono,
  paisParaGuardar,
  type TelefonoResuelto,
} from '../../../entities/pais-del-telefono'
import { normalizarTelefono } from '../../../entities/telefono'
import type { TelefonoExtraDelAlta } from '../../../entities/telefonos-extra-del-alta'
import { avisoDeVerificacion, type Verificacion } from '../../../entities/verificacion'
import { conExtraAgregado, conExtraCambiado, sinElExtra } from './extras-del-alta'

// El estado del modal «Nuevo lead» y cómo cambia. Todo puro: el hook sólo lo guarda.

export type Estado = {
  // El del intento: lo genera el navegador y se conserva en cada reintento, así no duplica.
  id: string
  valores: ValoresDeFormulario
  // Los teléfonos extra escritos, en su orden (sus motivos van en `errores` con `telefonos_extra.<i>`).
  extras: readonly TelefonoExtraDelAlta[]
  errores: Record<string, string>
  // La persona aceptó «Tomar lead» (sólo vale mientras el teléfono siga sin dueño).
  adoptar: boolean
  aviso: string | null
  // Se pidió guardar y no llegó al servidor: sale solo al volver la conexión.
  pendiente: boolean
  // Los países que el sistema puso en «País» al tipear el teléfono, o que se eligieron con un botón:
  // mientras «País» tenga uno de ésos (o esté vacío) sigue al número.
  paisesPuestos: readonly string[]
}

export const nuevoId = () => crypto.randomUUID()

export const limpio = (id: string, valores: ValoresDeFormulario): Estado => ({
  id,
  valores,
  extras: [],
  errores: {},
  adoptar: false,
  aviso: null,
  pendiente: false,
  paisesPuestos: [],
})

export function conCambio(antes: Estado, clave: string, valor: ValorDeFormulario): Estado {
  const { [clave]: _resuelto, ...errores } = antes.errores
  return { ...antes, valores: { ...antes.valores, [clave]: valor }, errores, aviso: null }
}

// Lo que vuelve de un borrador: los valores sobre los de ahora y, si los trae, los teléfonos extra.
export function conBorradorRepuesto(
  antes: Estado,
  valores: ValoresDeFormulario,
  extras: readonly TelefonoExtraDelAlta[] | null,
): Estado {
  return { ...antes, valores: { ...antes.valores, ...valores }, extras: extras ?? antes.extras }
}

type EntradaDelPais = {
  // La clave de «País» en el formulario («atributos.pais»).
  clave: string
  // Con lo que nació el alta (el país de la empresa): también lo puso el sistema.
  inicial: string
  // El teléfono antes y después del cambio (`null` = todavía no es un teléfono).
  anterior: TelefonoResuelto | null
  ahora: TelefonoResuelto | null
}

// Tipear el teléfono lleva «País» al país del número, sin pisar lo que la persona escribió. Lo que
// vale como «puesto por el sistema» incluye el país del número anterior: un borrador repuesto, que no
// recuerda qué puso el sistema, sigue al número igual.
export function conPaisDelTelefono(antes: Estado, entrada: EntradaDelPais): Estado {
  const delAnterior = entrada.anterior ? paisParaGuardar(entrada.anterior) : null
  const sugeridos = [entrada.inicial, ...antes.paisesPuestos, delAnterior ?? ''].filter(
    (valor) => valor !== '',
  )
  const actual = String(antes.valores[entrada.clave] ?? '')
  const cambio = paisAlCambiarElTelefono({ actual, sugeridos, resuelto: entrada.ahora })
  if (!cambio.cambia) {
    return antes
  }
  const puestos = cambio.valor === '' ? antes.paisesPuestos : [...antes.paisesPuestos, cambio.valor]
  return {
    ...antes,
    valores: { ...antes.valores, [entrada.clave]: cambio.valor },
    paisesPuestos: puestos,
  }
}

// Un botón «Es de Canadá»: «País» queda con ese país y, mientras no lo toque la persona, sigue al
// número.
export function conPaisElegido(antes: Estado, clave: string, nombre: string): Estado {
  const conValor = conCambio(antes, clave, nombre)
  return { ...conValor, paisesPuestos: [...antes.paisesPuestos, nombre] }
}

// Lo escrito no pasó la validación del formulario.
export function trasValidacion(antes: Estado, errores: Record<string, string>): Estado {
  return { ...antes, errores, aviso: null }
}

// El servidor rechazó el guardado: cada motivo con su clave (la de un teléfono extra es la de su fila). Lo que ya se dice junto a un
// campo no se repite arriba.
export function trasRechazo(
  antes: Estado,
  error: ErrorApp,
  porCampo?: Record<string, string>,
): Estado {
  const errores = porCampo ?? {}
  const hayMotivos = Object.keys(errores).length > 0
  return { ...antes, pendiente: false, errores, aviso: hayMotivos ? null : error.mensaje }
}

const SIN_DUENO = 'Este teléfono está sin dueño: toma el lead para seguir.'

// Un teléfono con dueño, o sin dueño que todavía no se tomó: se dice junto al teléfono y no se sigue.
export function frenadoPorElTelefono(
  verificacion: Verificacion | null,
  adoptarElegido: boolean,
): string | null {
  if (!verificacion) {
    return null
  }
  const aviso = avisoDeVerificacion(verificacion)
  if (aviso.bloquea) {
    return `${aviso.texto} No se puede crear otro lead con este teléfono.`
  }
  return verificacion.estado === 'limbo' && !adoptarElegido ? SIN_DUENO : null
}

export function conTelefonoFrenado(antes: Estado, motivo: string): Estado {
  return { ...antes, errores: { [CLAVE_DEL_ALTA.telefono]: motivo }, aviso: null }
}

// El servidor contestó que no se creó nada: ya existe, es de otra persona o está sin dueño. Se dice
// junto al teléfono, con todo lo escrito.
export function trasDuplicado(antes: Estado, verificacion: Verificacion): Estado {
  const dicho = avisoDeVerificacion(verificacion)
  const motivo = verificacion.estado === 'limbo' ? SIN_DUENO : `${dicho.texto} No se creó nada.`
  return {
    ...antes,
    pendiente: false,
    adoptar: false,
    errores: { [CLAVE_DEL_ALTA.telefono]: motivo },
    aviso: null,
  }
}

// Al salir del campo: si lo escrito todavía no es un teléfono, se dice (sin esperar a guardar).
export function conTelefonoRevisado(antes: Estado, codigoDePais: string | null): Estado {
  const escrito = antes.valores[CLAVE_DEL_ALTA.telefono]
  if (typeof escrito !== 'string' || escrito.trim() === '') {
    return antes
  }
  const normalizado = normalizarTelefono(codigoDePais, escrito)
  if (normalizado.ok) {
    return antes
  }
  return { ...antes, errores: { ...antes.errores, [CLAVE_DEL_ALTA.telefono]: normalizado.motivo } }
}

// El origen elegido ya no se ofrece (se desactivó mientras se escribía): el campo queda sin elegir y
// lo demás escrito sigue donde estaba.
export function sinElOrigen(antes: Estado): Estado {
  return { ...antes, valores: { ...antes.valores, [CLAVE_DEL_ALTA.origen]: '' } }
}

// Lo mismo con el tipo: el elegido ya no se ofrece (se desactivó mientras se escribía) y el campo pide elegir otro.
export function sinElTipo(antes: Estado): Estado {
  return { ...antes, valores: { ...antes.valores, [CLAVE_DEL_ALTA.tipo]: '' } }
}

// Si el rechazo es de un origen o de un tipo que se desactivó (o se eliminó) mientras se escribía: cómo deja el campo (sin
// elegir, con lo demás intacto). Nulo si no es de eso: la página no tiene por qué volver a leer lo que ofrece.
export function sinLoQueSeDesactivo(
  porCampo: Record<string, string> | undefined,
): ((antes: Estado) => Estado) | null {
  const origen = Boolean(porCampo?.[CLAVE_DEL_ALTA.origen])
  const tipo = Boolean(porCampo?.[CLAVE_DEL_ALTA.tipo])
  if (!origen && !tipo) {
    return null
  }
  return (antes) => {
    const sinOrigen = origen ? sinElOrigen(antes) : antes
    return tipo ? sinElTipo(sinOrigen) : sinOrigen
  }
}

// Lo que el formulario del alta cambia en su estado sin pasar por el servidor: tomar o no el lead del limbo, revisar el teléfono al
// salir del campo y las filas de los teléfonos extra.
export function accionesDelEstado(
  setEstado: (cambio: (antes: Estado) => Estado) => void,
  codigoDePais: string | null,
) {
  return {
    tomar: (tomarlo: boolean) => {
      setEstado((antes) => ({ ...antes, adoptar: tomarlo }))
    },
    revisarTelefono: () => {
      setEstado((antes) => conTelefonoRevisado(antes, codigoDePais))
    },
    // Devuelve el id de la fila nueva: quien la agrega le lleva el foco.
    agregarExtra: (): string => {
      const id = nuevoId()
      setEstado((antes) => conExtraAgregado(antes, id))
      return id
    },
    cambiarExtra: (indice: number, telefono: string) => {
      setEstado((antes) => conExtraCambiado(antes, indice, telefono))
    },
    quitarExtra: (indice: number) => {
      setEstado((antes) => sinElExtra(antes, indice))
    },
  }
}
