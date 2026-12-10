// El diseño de la hoja (D7; docs/COTIZADOR.md › «El diseño de la hoja»): cómo se ve y se maneja la hoja de un origen. Es declarativo:
// objetos estrictos, un enum para cada decisión visual y un id para cada referencia; nada de CSS, clases, HTML ni hex. Ninguna colección
// es un `z.record` (la clave de cada modo y de cada bucket va adentro): así una clave `__proto__` sólo puede ser una clave desconocida de
// un objeto estricto, y la rechazan igual Zod y `validar_diseno()`. Lo que cruza el diseño con la fórmula vive en `validar-diseno*.ts`.
import { z } from 'zod'
import { disenoEnRejilla } from './diseno-en-rejilla'
import {
  esquemaAyuda,
  type esquemaBloqueDeAyuda,
  type esquemaColumnaDeLaAyuda,
  type esquemaEnlace,
  type esquemaFilaOculta,
} from './esquema-de-la-ayuda'
import { esquemaId } from './nodos'
import {
  COLUMNAS_DE_LA_REJILLA,
  FILAS_DE_LA_REJILLA,
  MAXIMO_DE_FILAS,
  type Posicion,
} from './rejilla-de-la-hoja'

export const ANCHOS = ['completo', 'mitad', 'tercio'] as const
// El aspecto (docs/GLOSARIO.md › «Aspecto»): cómo se ve cada pieza en la rejilla de la hoja. Todo es opcional y su ausencia dibuja lo de siempre; los
// valores salen de escalas cerradas (nada de px, CSS ni hex). Las claves no se llaman `estilo`, `clase`, `css`, `color` ni `html`: esas las rechaza el juego.
// La rejilla de cada sección y la de las secciones tienen 12 columnas (`rejilla-de-la-hoja.ts`); `completo`, `mitad` y `tercio` de una celda son 12, 6 y 4.
export { COLUMNAS_DE_LA_REJILLA, FILAS_DE_LA_REJILLA, MAXIMO_DE_FILAS }
export type { Posicion }
// El relleno `minimo` y la letra `muy-chica` son el tamaño más chico (van primero: los selects se leen de menor a mayor). El relleno mínimo de una sección
// también lleva sus celdas al mínimo (`clases-de-la-rejilla.ts`).
export const RELLENOS = ['minimo', 'chico', 'medio', 'grande'] as const
export const SEPARACIONES = ['chica', 'media', 'grande'] as const
export const DENSIDADES_DE_SECCION = ['compacta', 'comoda'] as const
export const LETRAS = ['muy-chica', 'chica', 'normal', 'grande'] as const
export const ENFASIS = ['normal', 'fuerte'] as const
// Dónde se pegan las piezas de una sección más alta que ellas (docs/GLOSARIO.md › «Alineación (de la sección)»).
export const ALINEACIONES_DE_SECCION = ['arriba', 'abajo'] as const
// Lo que dibuja una pieza sin esa clave: el editor no la escribe, la quita.
export const ASPECTO_POR_DEFECTO = {
  relleno: 'medio',
  separacion: 'media',
  densidad: 'comoda',
  letra: 'normal',
  enfasis: 'normal',
  alineacion: 'arriba',
} as const
export const PRESENTACIONES = ['principal', 'avanzado'] as const
export const SECUNDARIOS = ['porcentaje', 'monto'] as const
export const EFECTOS_DE_INTERRUPTOR = ['habilita', 'muestra'] as const
// Cuántas filas de una tabla se ofrecen como chips (los años del factor de depreciación).
export const MAXIMO_DE_ATAJOS = 12
// Cuántos ítems lleva un diseño publicable, sumando todas sus secciones (4-30): la hoja de 40 ítems queda en el techo de nodos
// (docs/RENDIMIENTO.md › «Cotizador»). `validar_diseno()` lo lee de `_diseno_maximo_de_items()`.
export const MAXIMO_DE_ITEMS_DEL_DISENO = 40
// El nivel que todos tienen: no se crea, no se retira y no genera permisos (D7).
export const NIVEL_TODOS = 'todos'

// Se cuenta en caracteres, como `char_length` de `validar_diseno()` (y como Zod 4: un emoji es uno).
const texto = (max: number) => z.string().min(1).max(max)

// Un entero como lo lee JS (`0.99999999999999999` es 1); la base copia esa lectura (D55–D58 y las marcas del aspecto).
export const esquemaColumnas = z.int().min(1).max(COLUMNAS_DE_LA_REJILLA)
export const esquemaFilas = z.int().min(1).max(MAXIMO_DE_FILAS)
export const esquemaFila = z.int().min(1).max(FILAS_DE_LA_REJILLA)
const columnas = esquemaColumnas
const filas = esquemaFilas
// Dónde empieza una pieza en su rejilla (docs/GLOSARIO.md › «Posición (en la rejilla)»): un objeto, porque `columna` ya es una clave de los atajos.
// Va en toda sección y en todo ítem: un diseño de flujo la recibe al leerse (`disenoEnRejilla()`, el preproceso de `esquemaDiseno`).
export const esquemaPosicion = z.strictObject({ columna: columnas, fila: esquemaFila })
// El aspecto que lleva todo ítem, además del ancho (obligatorio en la celda, opcional en los demás), y su posición en la rejilla de su sección.
const aspectoDeItem = {
  alto: filas.optional(),
  letra: z.enum(LETRAS).optional(),
  enfasis: z.enum(ENFASIS).optional(),
  // De qué lado de su sección va la pieza; sin la clave, del de la sección (docs/GLOSARIO.md › «Alineación (de la sección)»).
  alineacion: z.enum(ALINEACIONES_DE_SECCION).optional(),
  posicion: esquemaPosicion,
}
const anchoDeItem = { ancho: columnas.optional(), ...aspectoDeItem }

// Un modo de tipo de cambio: la misma forma que `buckets` y `total_en` de la fórmula, con la clave y el nombre adentro.
const esquemaModo = z.strictObject({
  clave: esquemaId,
  nombre: texto(40),
  buckets: z.array(z.strictObject({ bucket: esquemaId, nodo: esquemaId })).min(1),
  total_en: esquemaId,
})
// La cabecera (los modos de tipo de cambio) va sola en su fila, encima de la rejilla: no lleva ancho ni alto. Lo que trae por defecto
// (docs/GLOSARIO.md › «Modo por defecto», «Modos visibles») es opcional: sin eso, el primer modo, «Ver total» apagado y todos los modos a la vista.
// Cómo se cruza con los modos lo dice `validar-diseno-cabecera.ts`.
const esquemaCabecera = z.strictObject({
  modos: z.array(esquemaModo),
  ver_total_bs: z.boolean(),
  tono: esquemaId.optional(),
  relleno: z.enum(RELLENOS).optional(),
  letra: z.enum(LETRAS).optional(),
  enfasis: z.enum(ENFASIS).optional(),
  modo_por_defecto: esquemaId.optional(),
  ver_total_bs_por_defecto: z.boolean().optional(),
  modos_visibles: z.array(esquemaId).optional(),
})

// La forma de la ayuda de una celda (sus bloques, sus topes y lo que esconde en el Modo Live) vive en `esquema-de-la-ayuda.ts`.
export * from './esquema-de-la-ayuda'

const esquemaCelda = z.strictObject({
  tipo: z.literal('celda'),
  nodo: esquemaId,
  // Los anchos con nombre de los diseños guardados siguen valiendo: son 12, 6 y 4 columnas.
  ancho: z.union([z.enum(ANCHOS), columnas]),
  secundario: z.enum(SECUNDARIOS).optional(),
  ayuda: esquemaAyuda.optional(),
  nivel_ver: esquemaId.optional(),
  nivel_editar: esquemaId.optional(),
  // El color propio de la celda (docs/GLOSARIO.md › «Color (del catálogo)»): pisa al de su grupo sólo en la hoja; sin él, el de su grupo.
  tono: esquemaId.optional(),
  ...aspectoDeItem,
})
const esquemaAtajos = z.strictObject({
  tipo: z.literal('atajos'),
  nodo: esquemaId,
  columna: esquemaId,
  filas: z.int().min(1).max(MAXIMO_DE_ATAJOS),
  ...anchoDeItem,
})
const esquemaVariante = z.strictObject({
  tipo: z.literal('variante'),
  nodo: esquemaId,
  ...anchoDeItem,
})
const esquemaInterruptor = z.strictObject({
  tipo: z.literal('interruptor'),
  nodo: esquemaId,
  efecto: z.enum(EFECTOS_DE_INTERRUPTOR),
  ...anchoDeItem,
})
const esquemaSubtotal = z.strictObject({
  tipo: z.literal('subtotal'),
  nodo: esquemaId,
  ...anchoDeItem,
})
// La tarjeta del total como pieza (docs/GLOSARIO.md › «Tarjeta del total»): dice dónde se dibuja y su aspecto. No lleva `nodo`: el nodo del total y
// sus secundarios siguen en `tarjeta_total` (una sola fuente). A lo sumo una por diseño, en una sección principal y sin nivel (las reglas
// `total_repetido`, `total_en_avanzado` y `total_con_nivel`). Sin la pieza, el total se dibuja solo arriba de «Avanzado».
const esquemaTotal = z.strictObject({
  tipo: z.literal('total'),
  ...anchoDeItem,
})
// La tarjeta del vehículo como pieza (docs/GLOSARIO.md › «Lugar del vehículo»): dice dónde se dibuja la tarjeta del vehículo de la hoja de cotizar. No lleva
// `nodo` (no es de la fórmula) ni letra ni énfasis (la tarjeta no los usa). A lo sumo una por diseño, en una sección principal y sin nivel (las reglas
// `vehiculo_repetido`, `vehiculo_en_avanzado` y `vehiculo_con_nivel`). Sin la pieza, la hoja la dibuja arriba de las secciones, a todo el ancho.
const esquemaVehiculo = z.strictObject({
  tipo: z.literal('vehiculo'),
  ancho: columnas.optional(),
  alto: filas.optional(),
  alineacion: z.enum(ALINEACIONES_DE_SECCION).optional(),
  posicion: esquemaPosicion,
})

const esquemaItem = z.discriminatedUnion('tipo', [
  esquemaCelda,
  esquemaAtajos,
  esquemaVariante,
  esquemaInterruptor,
  esquemaSubtotal,
  esquemaTotal,
  esquemaVehiculo,
])

// Una sección va en la rejilla de las secciones (las principales) o en la lista de su bloque «Avanzado» (las avanzadas, en su propio espacio). El orden
// del DOM, de lectura y del `Tab` es el de su posición (fila y luego columna); el editor guarda la lista en ese orden (`ordenarPorLectura()`). Sin
// `ancho`, la sección es «Automática» (toda la fila o, con lugar, la mitad).
const esquemaSeccion = z.strictObject({
  id: esquemaId,
  titulo: texto(80).optional(),
  presentacion: z.enum(PRESENTACIONES),
  nivel_ver: esquemaId.optional(),
  nivel_editar: esquemaId.optional(),
  ancho: columnas.optional(),
  alto: filas.optional(),
  posicion: esquemaPosicion,
  relleno: z.enum(RELLENOS).optional(),
  separacion: z.enum(SEPARACIONES).optional(),
  densidad: z.enum(DENSIDADES_DE_SECCION).optional(),
  letra: z.enum(LETRAS).optional(),
  enfasis: z.enum(ENFASIS).optional(),
  tono: esquemaId.optional(),
  alineacion: z.enum(ALINEACIONES_DE_SECCION).optional(),
  items: z.array(esquemaItem).min(1),
})

// Lo que muestra la tarjeta del total: su nodo y sus secundarios. Dónde se dibuja lo dice la pieza `{ tipo: 'total' }` de una sección; sin ella, va
// sola arriba de «Avanzado».
const esquemaTarjeta = z.strictObject({ nodo: esquemaId, secundarios: z.array(esquemaId) })

// Dónde va el bloque «Avanzado» (el total suelto, el botón «Avanzado» y el cierre: docs/GLOSARIO.md › «Bloque del avanzado»): una fila entera de la
// rejilla de las secciones. Sin la clave, debajo de la última fila.
const esquemaAvanzado = z.strictObject({ fila: esquemaFila })

// El orden de las claves es el que Zod recorre para dar su primer error: cabecera, secciones, tarjeta, avanzado (`validar_diseno()` lo copia).
export const esquemaDeLaRejilla = z.strictObject({
  cabecera: esquemaCabecera,
  secciones: z.array(esquemaSeccion).min(1),
  tarjeta_total: esquemaTarjeta,
  avanzado: esquemaAvanzado.optional(),
})
// Todo lector del diseño lo recibe en rejilla: uno de flujo se convierte al leerse, sin reescribir ninguna versión guardada.
export const esquemaDiseno = z.preprocess(disenoEnRejilla, esquemaDeLaRejilla)

export type Diseno = z.output<typeof esquemaDeLaRejilla>
export type AvanzadoDeDiseno = NonNullable<Diseno['avanzado']>
export type ModoDeTipoDeCambio = Diseno['cabecera']['modos'][number]
export type SeccionDeDiseno = Diseno['secciones'][number]
export type ItemDeDiseno = SeccionDeDiseno['items'][number]
export type CeldaDeDiseno = Extract<ItemDeDiseno, { tipo: 'celda' }>
export type TotalDeDiseno = Extract<ItemDeDiseno, { tipo: 'total' }>
export type VehiculoDeDiseno = Extract<ItemDeDiseno, { tipo: 'vehiculo' }>
// Las piezas sin nodo: la tarjeta del total (su nodo es el de `tarjeta_total`) y la del vehículo.
export type ItemSinNodo = TotalDeDiseno | VehiculoDeDiseno
// Un ítem que dibuja un nodo de la fórmula (todos menos las tarjetas del total y del vehículo).
export type ItemConNodo = Exclude<ItemDeDiseno, ItemSinNodo>
export type CabeceraDeDiseno = Diseno['cabecera']
export type AyudaDeDiseno = NonNullable<CeldaDeDiseno['ayuda']>
export type EnlaceDeAyuda = z.infer<typeof esquemaEnlace>
export type BloqueDeAyuda = z.infer<typeof esquemaBloqueDeAyuda>
export type ColumnaDeLaAyuda = z.infer<typeof esquemaColumnaDeLaAyuda>
// Una fila que un bloque de tabla esconde en el Modo Live: sus valores (docs/GLOSARIO.md › «Ayuda en el Live»).
export type FilaOculta = z.infer<typeof esquemaFilaOculta>
export type TipoDeBloque = BloqueDeAyuda['tipo']
export type AnchoDeCelda = CeldaDeDiseno['ancho']
export type Relleno = (typeof RELLENOS)[number]
export type Separacion = (typeof SEPARACIONES)[number]
export type DensidadDeSeccion = (typeof DENSIDADES_DE_SECCION)[number]
export type Letra = (typeof LETRAS)[number]
export type Enfasis = (typeof ENFASIS)[number]
export type AlineacionDeSeccion = (typeof ALINEACIONES_DE_SECCION)[number]

export const esItemSinNodo = (item: { tipo: ItemDeDiseno['tipo'] }): item is ItemSinNodo =>
  item.tipo === 'total' || item.tipo === 'vehiculo'

// El nodo que dibuja un ítem, o nada si es la tarjeta del total (su nodo es el de `tarjeta_total`) o la del vehículo.
export function nodoDelItem(item: ItemDeDiseno): string | null {
  return esItemSinNodo(item) ? null : item.nodo
}

export const esItemConNodo = (item: ItemDeDiseno): item is ItemConNodo => !esItemSinNodo(item)

// Una pieza dentro de su sección: la de un nodo (con su tipo: unos atajos y su celda comparten el nodo), la tarjeta del total o la del vehículo. Las
// ediciones la buscan así; el nodo de los ítems que no son atajos no se repite en un diseño válido (`nodo_repetido`), y en uno que no lo es gana el primero.
export type PiezaEnLaSeccion =
  { tipo: ItemConNodo['tipo']; nodo: string } | { tipo: 'total' } | { tipo: 'vehiculo' }
export type ClaveDePieza = PiezaEnLaSeccion & { seccion: string }

export function esLaPieza(item: ItemDeDiseno, pieza: PiezaEnLaSeccion): boolean {
  if (item.tipo !== pieza.tipo) return false
  return esItemSinNodo(item) || ('nodo' in pieza && item.nodo === pieza.nodo)
}

// La pieza de un ítem, sin la sección.
export const piezaDelItem = (item: ItemDeDiseno): PiezaEnLaSeccion =>
  esItemSinNodo(item) ? { tipo: item.tipo } : { tipo: item.tipo, nodo: item.nodo }
