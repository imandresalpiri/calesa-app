import { fallo, type ErrorApp, type Resultado } from './errores'

// Ningún formulario pierde lo tipeado: si el envío falla, los valores quedan y el foco va al
// primer campo con error (.claude/rules/ui.md).

// Cuántos cuadros espera (≈ medio segundo) a que haya un campo con error y se pueda enfocar.
const CUADROS_PARA_ENFOCAR = 30

// `formulario` es el <form> o, si va dentro de otro (que no admite anidarlos), la caja que lo reemplaza.
export function enfocarPrimerError(formulario: HTMLElement | null): void {
  if (!formulario) {
    return
  }
  let espera = 0
  const intentar = () => {
    const campo = formulario.querySelector<HTMLElement>('[aria-invalid="true"]')
    campo?.focus()
    // Hay que insistir: los `aria-invalid` de este intento se pintan cuando React termina de
    // dibujar la respuesta, y un formulario que se deshabilita mientras guarda (un <fieldset
    // disabled>) no deja enfocar hasta que vuelve a editarse. Con la CPU ocupada eso tarda más de
    // un cuadro. Se insiste un rato, no para siempre: sin errores (un fallo de red) no hay a qué.
    if (document.activeElement !== campo && espera++ < CUADROS_PARA_ENFOCAR) {
      requestAnimationFrame(intentar)
    }
  }
  requestAnimationFrame(intentar)
}

// Lee los campos de texto de un formulario por nombre. Lo que no es texto (un archivo) se ignora.
export function valoresDe<Clave extends string>(
  formulario: HTMLFormElement,
  claves: readonly Clave[],
): Record<Clave, string> {
  const datos = new FormData(formulario)
  const valores = {} as Record<Clave, string>
  for (const clave of claves) {
    const valor = datos.get(clave)
    valores[clave] = typeof valor === 'string' ? valor : ''
  }
  return valores
}

// Los tipos de <input> que no son texto: `valoresDe()` no los lee, y acá tampoco.
const ENTRADAS_QUE_NO_SON_TEXTO = new Set([
  'button',
  'checkbox',
  'file',
  'image',
  'radio',
  'reset',
  'submit',
])

// Los atributos que cambian cómo el navegador normaliza el valor de un <input> de ese tipo.
const ATRIBUTOS_DE_NORMALIZACION = ['min', 'max', 'step', 'multiple']

// El valor por defecto de un <input> como lo mostraría el navegador: un color sin valor es
// «#000000», un número inválido queda vacío, un correo pierde los espacios de los bordes. Se
// arma una entrada nueva porque clonar una existente copia también lo que se escribió.
function valorPorDefectoNormalizado(campo: HTMLInputElement): string {
  const nueva = campo.ownerDocument.createElement('input')
  nueva.type = campo.type
  for (const atributo of ATRIBUTOS_DE_NORMALIZACION) {
    const valor = campo.getAttribute(atributo)
    if (valor !== null) {
      nueva.setAttribute(atributo, valor)
    }
  }
  nueva.setAttribute('value', campo.defaultValue)
  return nueva.value
}

// Lo que el servidor mandó a un campo: su valor por defecto (`defaultValue`, y la opción marcada de
// un `<select>`), no lo que la persona lleva escrito. Se lee igual que `valoresDe()` para que los
// dos sean comparables: un campo deshabilitado no se envía, así que acá también queda vacío.
function guardadoDe(campo: Element | RadioNodeList | null): string {
  if (!(campo instanceof Element) || campo.matches(':disabled')) {
    return ''
  }
  if (campo instanceof HTMLTextAreaElement) {
    return campo.defaultValue
  }
  if (campo instanceof HTMLSelectElement) {
    const opciones = Array.from(campo.options).filter((opcion) => !opcion.disabled)
    // Sin ninguna marcada, el navegador muestra la primera.
    return (opciones.find((opcion) => opcion.defaultSelected) ?? opciones[0])?.value ?? ''
  }
  if (campo instanceof HTMLInputElement && !ENTRADAS_QUE_NO_SON_TEXTO.has(campo.type)) {
    return valorPorDefectoNormalizado(campo)
  }
  return ''
}

// Lo guardado en los campos de texto de un formulario, tal como llegó del servidor y por nombre.
// Sirve de base para medir qué cambió la persona, incluso si ya había escrito antes de que quien
// lo pide pudiera enterarse (antes de hidratar, o entre dibujar y enganchar).
export function valoresGuardadosDe<Clave extends string>(
  formulario: HTMLFormElement,
  claves: readonly Clave[],
): Record<Clave, string> {
  const valores = {} as Record<Clave, string>
  for (const clave of claves) {
    valores[clave] = guardadoDe(formulario.elements.namedItem(clave))
  }
  return valores
}

// Lo que devuelve una action de next-safe-action, visto desde el formulario: o falló antes de
// ejecutar (`serverError`: sin sesión, algo inesperado) o ejecutó y devolvió un `Resultado`.
type ResultadoDeAccion = { serverError?: ErrorApp; data?: Resultado<unknown> }

export function errorDeAccion(resultado: ResultadoDeAccion): ErrorApp | null {
  if (resultado.serverError) {
    return resultado.serverError
  }
  return resultado.data && !resultado.data.ok ? resultado.data.error : null
}

// La respuesta de una action como un `Resultado`, para encadenarla con otros pasos. Si no ejecutó
// por un error de validación, los campos ya lo dicen: acá queda un error sin más detalle.
export function resultadoDeAccion<Dato>(respuesta: {
  serverError?: ErrorApp
  data?: Resultado<Dato>
}): Resultado<Dato> {
  if (respuesta.serverError) {
    return { ok: false, error: respuesta.serverError }
  }
  return respuesta.data ?? fallo('validacion', 'Revisa los campos marcados.')
}

// El primer mensaje de un campo entre los errores de validación de una action (los que
// next-safe-action devuelve «planos»: `fieldErrors`).
export function errorDeCampo<Campo extends string>(
  errores: Partial<Record<Campo, string[]>> | undefined,
  campo: Campo,
): string | undefined {
  const mensajes: string[] | undefined = errores?.[campo]
  return mensajes?.[0]
}

// Una action que no llega al servidor no responde con un resultado: su promesa falla. Esto lo
// convierte en un error como cualquier otro, para que el formulario lo muestre y siga abierto con
// lo tipeado.
export async function conRed<Respuesta extends object>(
  envio: Promise<Respuesta | undefined>,
): Promise<Respuesta | { serverError: ErrorApp; data?: undefined }> {
  try {
    return (await envio) ?? { serverError: errorDeRed() }
  } catch {
    return { serverError: errorDeRed() }
  }
}

function errorDeRed(): ErrorApp {
  const sinConexion = typeof navigator !== 'undefined' && !navigator.onLine
  return {
    codigo: 'inesperado',
    mensaje: sinConexion
      ? 'No hay conexión. Lo que escribiste sigue acá: vuelve a guardar cuando vuelva.'
      : 'No pudimos llegar al servidor. Lo que escribiste sigue acá: vuelve a intentar.',
  }
}
