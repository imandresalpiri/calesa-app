// La forma de la ayuda de una celda en el diseño de la hoja (docs/GLOSARIO.md › «Ayuda (de una celda)», «Bloque de la ayuda» y «Ayuda en el Live»).
// `diseno.ts` la reexporta: se importa de ahí. `_diseno_forma_item()` copia estas comprobaciones en el mismo orden (D86–D99 y D111–D114).
import { z } from 'zod'
import { esquemaId } from './nodos'

// Se cuenta en caracteres, como `char_length` de `validar_diseno()` (y como Zod 4: un emoji es uno).
const texto = (max: number) => z.string().min(1).max(max)

// Cuántos enlaces lleva un bloque de enlaces de la ayuda de una celda, y el largo de un título y de una URL (en caracteres, como `char_length`).
export const MAXIMO_DE_ENLACES = 5
export const MAXIMO_DEL_TITULO_DEL_ENLACE = 60
export const MAXIMO_DE_LA_URL_DEL_ENLACE = 2000
// La URL de un enlace: `https://` y ASCII imprimible sin espacios. `[!-~]` (de `!` a `~`) y sin la bandera `u`: la misma clase en JS y en
// Postgres (`\S` difiere con Unicode). La usan `revisarAyudas()` y el esquema de la hoja: un `href` nunca recibe algo que no sea `https://`.
export const URL_DE_ENLACE = /^https:\/\/[!-~]+$/
// Un enlace de la ayuda: que la URL sea `https://` no es la forma sino la regla `ayuda_enlace_no_https` (`validar-diseno-ayudas.ts`).
export const esquemaEnlace = z.strictObject({
  titulo: texto(MAXIMO_DEL_TITULO_DEL_ENLACE),
  url: z.string().min(1).max(MAXIMO_DE_LA_URL_DEL_ENLACE),
})

// La ayuda de una celda (docs/GLOSARIO.md › «Ayuda (de una celda)») es una lista de bloques («Bloque de la ayuda»): títulos, textos (con `**negrita**`),
// enlaces y hasta 3 tablas de referencia. Los topes son de forma, como el largo de un texto; el texto se cuenta en caracteres (`char_length`).
export const MAXIMO_DE_BLOQUES = 8
export const MAXIMO_DE_TABLAS_EN_LA_AYUDA = 3
export const MAXIMO_DEL_TITULO_DE_LA_AYUDA = 80
export const MAXIMO_DEL_TEXTO_DE_LA_AYUDA = 1000
// Las columnas que muestra un bloque de tabla: el tope de columnas de una tabla de referencia (`TOPE_DE_COLUMNAS` del área `tablas`, que el núcleo no
// importa; un test del área los compara).
export const MAXIMO_DE_COLUMNAS_EN_LA_AYUDA = 20
// El largo del texto de la ayuda de antes (`{texto, enlaces?}`), que se sigue aceptando.
export const MAXIMO_DE_LA_AYUDA_DE_ANTES = 300
export const TIPOS_DE_BLOQUE = ['titulo', 'texto', 'enlaces', 'tabla'] as const

// Lo que un bloque de tabla esconde en el Modo Live (docs/GLOSARIO.md › «Ayuda en el Live»). Las columnas, hasta las de una tabla de referencia; las
// filas, hasta 500 por bloque (el diseño se lee al abrir cada hoja: no se infla); el título, como el de un bloque. Las filas se eligen en el inspector
// entre las primeras 2.000 de la tabla (`TOPE_DE_FILAS` del área `tablas`; un test del área los compara): con más, se ocultan en su configuración.
export const MAXIMO_DE_COLUMNAS_OCULTAS_EN_EL_LIVE = MAXIMO_DE_COLUMNAS_EN_LA_AYUDA
export const MAXIMO_DE_FILAS_OCULTAS_EN_EL_LIVE = 500
export const MAXIMO_DEL_TITULO_EN_EL_LIVE = MAXIMO_DEL_TITULO_DE_LA_AYUDA
export const MAXIMO_DE_FILAS_PARA_EL_LIVE = 2000
// Una fila oculta en el Live es la fila entera, por sus valores: una fila de una tabla de referencia no tiene id que sobreviva a publicarla ni a su
// copia congelada. Lo mismo que guarda una fila (`valores` sin nulos): hasta 20 columnas, cada una un texto de hasta 200 caracteres, un número o un sí/no.
export const MAXIMO_DEL_VALOR_DE_UNA_FILA_OCULTA = 200
export const esquemaFilaOculta = z
  .record(
    esquemaId,
    z.union([z.string().max(MAXIMO_DEL_VALOR_DE_UNA_FILA_OCULTA), z.number(), z.boolean()]),
  )
  .refine((f) => Object.keys(f).length <= MAXIMO_DE_COLUMNAS_EN_LA_AYUDA, {
    error: 'Una fila con demasiadas columnas.',
  })
// Un título, un texto o unos enlaces se ocultan enteros en el Live: sólo `true` (el editor quita la clave para mostrarlos).
const ocultoEnLive = z.literal(true).optional()

// Una columna que muestra un bloque de tabla y, si la tiene, la celda que llena (el id de un nodo: la regla `ayuda_llena_no_acepta_valor`).
export const esquemaColumnaDeLaAyuda = z.strictObject({
  columna: esquemaId,
  llena: esquemaId.optional(),
})
export const esquemaBloqueDeAyuda = z.discriminatedUnion('tipo', [
  z.strictObject({
    tipo: z.literal('titulo'),
    texto: texto(MAXIMO_DEL_TITULO_DE_LA_AYUDA),
    oculto_en_live: ocultoEnLive,
  }),
  z.strictObject({
    tipo: z.literal('texto'),
    texto: texto(MAXIMO_DEL_TEXTO_DE_LA_AYUDA),
    oculto_en_live: ocultoEnLive,
  }),
  z.strictObject({
    tipo: z.literal('enlaces'),
    enlaces: z.array(esquemaEnlace).min(1).max(MAXIMO_DE_ENLACES),
    oculto_en_live: ocultoEnLive,
  }),
  // Sin `columnas`, todas las de la tabla. Que la tabla y sus columnas existan lo dice el catálogo (`ayuda_tabla_inexistente`, `ayuda_columna_inexistente`).
  // Una tabla no se oculta entera en el Live: se ocultan sus columnas y sus filas (un arreglo vacío no se guarda: el editor quita la clave).
  z.strictObject({
    tipo: z.literal('tabla'),
    tabla: esquemaId,
    columnas: z
      .array(esquemaColumnaDeLaAyuda)
      .min(1)
      .max(MAXIMO_DE_COLUMNAS_EN_LA_AYUDA)
      .optional(),
    resaltar: z.boolean().optional(),
    columnas_ocultas_en_live: z
      .array(esquemaId)
      .min(1)
      .max(MAXIMO_DE_COLUMNAS_OCULTAS_EN_EL_LIVE)
      .optional(),
    filas_ocultas_en_live: z
      .array(esquemaFilaOculta)
      .min(1)
      .max(MAXIMO_DE_FILAS_OCULTAS_EN_EL_LIVE)
      .optional(),
    titulo_en_live: texto(MAXIMO_DEL_TITULO_EN_EL_LIVE).optional(),
  }),
])

const repetidas = (lista: readonly string[]) => new Set(lista).size !== lista.length

export const esquemaBloques = z
  .array(esquemaBloqueDeAyuda)
  .min(1)
  .max(MAXIMO_DE_BLOQUES)
  .superRefine((bloques, ctx) => {
    if (bloques.filter((b) => b.tipo === 'tabla').length > MAXIMO_DE_TABLAS_EN_LA_AYUDA) {
      ctx.addIssue({ code: 'custom', message: 'Hasta 3 tablas por ayuda.' })
    }
    bloques.forEach((b, i) => {
      if (b.tipo !== 'tabla') return
      if (b.columnas !== undefined && repetidas(b.columnas.map((c) => c.columna))) {
        ctx.addIssue({ code: 'custom', message: 'Una columna repetida.', path: [i, 'columnas'] })
      }
      if (b.columnas_ocultas_en_live !== undefined && repetidas(b.columnas_ocultas_en_live)) {
        ctx.addIssue({
          code: 'custom',
          message: 'Una columna repetida.',
          path: [i, 'columnas_ocultas_en_live'],
        })
      }
    })
  })

// La ayuda: la lista de bloques o, como se guardaba antes y se sigue aceptando (la N+1 de una tabla vuelve a validar diseños guardados), la tabla
// de referencia que se abre o un texto (con hasta 5 enlaces). La de antes se lee como bloques (`ayudaEnBloques()`); el editor sólo escribe bloques.
export const esquemaAyuda = z.union([
  esquemaBloques,
  z.strictObject({ tabla: esquemaId }),
  z.strictObject({
    texto: texto(MAXIMO_DE_LA_AYUDA_DE_ANTES),
    enlaces: z.array(esquemaEnlace).min(1).max(MAXIMO_DE_ENLACES).optional(),
  }),
])
