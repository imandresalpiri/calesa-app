// La ayuda de `con_ayuda` del recorrido del Modo Live (glosario: «Ayuda en el Live»): un título, un texto interno y la tabla `ch_tabla` con sus tres columnas, el factor
// llenando «Pública». `ayudaEnElLive()` es lo que el inspector escribe al apagar el texto, «Tipo de vehículo» y la fila de 2020 y poner otro título; la hoja la prepara así
// por SQL (`publicarConAyudaEnBloques(…, ayudaEnElLive(base))`): el inspector y la hoja prueban la misma forma.
import { filasDePrueba, TITULO_DE_LA_AYUDA } from './cotizar-ayuda-tabla'

export const TEXTO_INTERNO = 'El margen de la casa sale del factor.'
export const TITULO_EN_EL_LIVE = 'Factores del año'
// La fila que el Live esconde: la de 2020 (la tercera de `filasDePrueba`).
export const ANIO_OCULTO = 2020

const TITULO = { tipo: 'titulo', texto: TITULO_DE_LA_AYUDA }
const TEXTO = { tipo: 'texto', texto: TEXTO_INTERNO }
const TABLA = {
  tipo: 'tabla',
  tabla: 'ch_tabla',
  columnas: [{ columna: 'anio' }, { columna: 'tipo' }, { columna: 'factor', llena: 'pub' }],
}

// La ayuda sin nada escondido: lo que el inspector recibe.
export const AYUDA_SIN_LIVE = [TITULO, TEXTO, TABLA]

// La misma ayuda con lo que esconde en el Live.
export const ayudaEnElLive = (base: number) => [
  TITULO,
  { ...TEXTO, oculto_en_live: true },
  {
    ...TABLA,
    columnas_ocultas_en_live: ['tipo'],
    filas_ocultas_en_live: filasDePrueba(base).filter((f) => f.anio === ANIO_OCULTO),
    titulo_en_live: TITULO_EN_EL_LIVE,
  },
]
