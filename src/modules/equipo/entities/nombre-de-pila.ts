// El nombre con el que se saluda cuando la persona no eligió uno: sale del nombre de su perfil. Corre en el servidor: al navegador viaja
// sólo el resultado, no la lista de nombres.
import { NOMBRES_DE_PILA } from './nombres-de-pila-comunes'

// Una primera palabra más larga que esto es un nombre escrito todo junto.
const LARGO_DE_UN_NOMBRE_SUELTO = 12

const sinTildes = (texto: string) =>
  texto
    .normalize('NFD')
    .replaceAll(/\p{Mn}/gu, '')
    .toLocaleLowerCase('es')

const conMayusculaInicial = (texto: string) =>
  texto.charAt(0).toLocaleUpperCase('es') + texto.slice(1)

// La primera palabra del nombre. Si pasa de 12 letras («andreseduardorosasalpiri»), su prefijo más largo que sea un nombre de pila; sin
// ninguno, `null` (se saluda sin nombre). Nunca se corta una palabra que no se reconoce.
export function nombreDeSaludoDelPerfil(nombre: string): string | null {
  const [primera = ''] = nombre.normalize('NFC').trim().split(/\s+/u)
  const letras = Array.from(primera)
  if (letras.length <= LARGO_DE_UN_NOMBRE_SUELTO) {
    return primera === '' ? null : conMayusculaInicial(primera)
  }
  for (let largo = letras.length; largo > 0; largo -= 1) {
    const prefijo = letras.slice(0, largo).join('')
    if (NOMBRES_DE_PILA.has(sinTildes(prefijo))) {
      return conMayusculaInicial(prefijo.toLocaleLowerCase('es'))
    }
  }
  return null
}
