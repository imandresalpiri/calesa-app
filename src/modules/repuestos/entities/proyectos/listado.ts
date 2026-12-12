import { z } from 'zod'
import type { EsquemaDeFiltros, ValoresDeFiltros } from '@/shared/lib/filtros'
import { cumpleElMinimo, ordenaDeVerdad, type MinimoDeBusqueda } from '@/shared/lib/filtros'
import { estadoDelProyecto, type EstadoDelProyecto } from './estado'

// El listado de `/repuestos` (8.09-1, C2): los proyectos por cursor `numero` (descendente), con sus filtros en la URL. Puro: la página lee la URL y este archivo la
// vuelve el pedido que entiende `repuestos_proyectos_listar()`. Sin «Anterior»: el cursor es un número que la base no sabe recorrer hacia atrás (D36).

// Lo que la RPC acota con `_acotar_pagina(p_tamano, 50, 100)`; `scripts/guardas/paginas.test.ts` lo exige.
export const MAXIMO_DE_PAGINA_DE_REPUESTOS = 100
export const CLAVE_DE_BUSQUEDA_DE_PROYECTOS = 'q'
export const CLAVE_DE_ESTADO_DE_PROYECTOS = 'estado'
export const CLAVE_DE_ORDEN_DE_PROYECTOS = 'orden'

// El orden de la lista: lo más nuevo primero (el número, de siempre) o «AP más próximo» (primero los que tienen vencimiento AP, el más cercano arriba; después los demás).
export const ORDENES_DEL_LISTADO = ['reciente', 'ap'] as const
export type OrdenDeLosProyectos = (typeof ORDENES_DEL_LISTADO)[number]
export const ORDEN_POR_DEFECTO_DEL_LISTADO: OrdenDeLosProyectos = 'reciente'
export const ETIQUETA_DE_ORDEN: Record<OrdenDeLosProyectos, string> = {
  reciente: 'Más nuevos primero',
  ap: 'AP más próximo',
}

export const ESTADOS_DEL_LISTADO = ['abiertos', 'cerrados', 'todos'] as const
export type EstadoDelListado = (typeof ESTADOS_DEL_LISTADO)[number]
export const ESTADO_POR_DEFECTO_DEL_LISTADO: EstadoDelListado = 'abiertos'

// Espejo de la RPC: con menos de 3 caracteres (salvo un número) se ignora, así que la interfaz ni lo manda.
export const MINIMO_DE_BUSQUEDA_DE_PROYECTOS: MinimoDeBusqueda = {
  letras: 3,
  numerosLibres: true,
  aviso: 'Escribe al menos 3 letras o un número para buscar.',
}

export function esquemaDelListado(): EsquemaDeFiltros {
  return {
    ordenable: true,
    busqueda: {
      clave: CLAVE_DE_BUSQUEDA_DE_PROYECTOS,
      etiqueta: 'Buscar por número, vehículo, VIN o cliente',
      marcador: 'Número, vehículo o cliente',
      minimo: MINIMO_DE_BUSQUEDA_DE_PROYECTOS,
    },
    filtros: [
      {
        tipo: 'eleccion',
        clave: CLAVE_DE_ESTADO_DE_PROYECTOS,
        etiqueta: 'Estado',
        porDefecto: ESTADO_POR_DEFECTO_DEL_LISTADO,
        // «Abiertos» también quita a los cerrados: con «Ordenar» los deja debajo, aunque no esté en la URL.
        porDefectoOrdena: true,
        opciones: [
          { valor: 'abiertos', etiqueta: 'Abiertos' },
          { valor: 'cerrados', etiqueta: 'Cerrados' },
          { valor: 'todos', etiqueta: 'Todos', noOrdena: true },
        ],
      },
      {
        tipo: 'eleccion',
        clave: CLAVE_DE_ORDEN_DE_PROYECTOS,
        etiqueta: 'Orden',
        porDefecto: ORDEN_POR_DEFECTO_DEL_LISTADO,
        // Elige cómo se ordena cada tramo: con «Ordenar» no separa a nadie.
        opciones: ORDENES_DEL_LISTADO.map((valor) => ({
          valor,
          etiqueta: ETIQUETA_DE_ORDEN[valor],
          noOrdena: true as const,
        })),
      },
    ],
  }
}

const CURSOR_NUMERICO = /^[1-9]\d{0,17}$/

/** `?cursor=`: de 1 a 18 dígitos (cabe en un `bigint` sin pasar de `Number.MAX_SAFE_INTEGER`); cualquier otra cosa es la primera página. */
export function leerCursorDeProyectos(texto: string | null | undefined): number | null {
  if (texto === null || texto === undefined || !CURSOR_NUMERICO.test(texto)) {
    return null
  }
  const numero = Number(texto)
  return Number.isSafeInteger(numero) ? numero : null
}

// Dónde sigue la lista: el `numero` de la última fila y, en «AP más próximo», su vencimiento (nulo si no tiene: sigue entre los que no tienen). En la URL: `N` o `AAAA-MM-DD.N`.
export type CursorDeProyectos = { numero: number; apVenceEl: string | null }

const CURSOR_CON_AP = /^(\d{4}-\d{2}-\d{2})\.(.+)$/

/** `?cursor=` de la lista de siempre: sólo el número, o con el día de AP delante en «AP más próximo»; cualquier otra cosa es la primera página. */
export function leerCursorDelListado(
  texto: string | null | undefined,
  orden: OrdenDeLosProyectos | null,
): CursorDeProyectos | null {
  const conAp = CURSOR_CON_AP.exec(texto ?? '')
  const numero = leerCursorDeProyectos(conAp ? conAp[2] : texto)
  if (numero === null) {
    return null
  }
  if (conAp === null) {
    return { numero, apVenceEl: null }
  }
  const dia = conAp[1] ?? ''
  return orden === 'ap' && z.iso.date().safeParse(dia).success ? { numero, apVenceEl: dia } : null
}

export function escribirCursorDelListado({ numero, apVenceEl }: CursorDeProyectos): string {
  return apVenceEl === null ? String(numero) : `${apVenceEl}.${String(numero)}`
}

export function estadoDelListadoDe(valores: ValoresDeFiltros): EstadoDelListado {
  const valor = valores.porClave[CLAVE_DE_ESTADO_DE_PROYECTOS]
  const elegido = ESTADOS_DEL_LISTADO.find((e) => valor?.tipo === 'eleccion' && e === valor.valor)
  return elegido ?? ESTADO_POR_DEFECTO_DEL_LISTADO
}

export function ordenDelListadoDe(valores: ValoresDeFiltros): OrdenDeLosProyectos {
  const valor = valores.porClave[CLAVE_DE_ORDEN_DE_PROYECTOS]
  const elegido = ORDENES_DEL_LISTADO.find((o) => valor?.tipo === 'eleccion' && o === valor.valor)
  return elegido ?? ORDEN_POR_DEFECTO_DEL_LISTADO
}

// Los argumentos de `repuestos_proyectos_listar()`. `flujo`: el del origen elegido; nulo, los de todos (sin orden: «AP más próximo» pide un origen).
export type PedidoDelListado = {
  flujo: string | null
  cursor: CursorDeProyectos | null
  tamano: number
  q: string | null
  estado: 'abiertos' | 'cerrados' | null
  orden: 'ap' | null
}

// Lo que pide la página: el `?cursor=` tal cual vino (su forma depende del modo: `pagina-ordenada.ts`) y si los filtros ordenan.
export type PedidoDeLaPagina = Omit<PedidoDelListado, 'cursor'> & {
  cursor: string | null
  ordena: boolean
}

export function pedidoDelListado(
  valores: ValoresDeFiltros,
  { cursor, tamano, flujo }: { cursor: string | null; tamano: number; flujo: string | null },
): PedidoDeLaPagina {
  const texto = valores.busqueda.trim()
  const estado = estadoDelListadoDe(valores)
  return {
    flujo,
    cursor,
    tamano,
    q: cumpleElMinimo(texto, MINIMO_DE_BUSQUEDA_DE_PROYECTOS) ? texto : null,
    estado: estado === 'todos' ? null : estado,
    orden: flujo !== null && ordenDelListadoDe(valores) === 'ap' ? 'ap' : null,
    ordena: ordenaDeVerdad(esquemaDelListado(), valores),
  }
}

// ——— Filas ———

// Cuántos ítems del proyecto hay en cada fase (los mismos ≤ 201 que cuenta la base; incluye los que están en stock), en el orden del flujo: los que no tienen fase, al final, con
// `faseId` nulo y sin nombre ni color.
export type ItemsEnLaFase = {
  faseId: string | null
  nombre: string | null
  color: string | null
  items: number
}

export type FilaDeProyecto = {
  id: string
  numero: number
  vehiculoId: string | null
  vehiculoTitulo: string | null
  vehiculoEtiqueta: string | null
  vin: string | null
  // Cómo se llama su vehículo en el inventario y su portada (la miniatura de Storage): sólo si quien mira ve el vehículo.
  vehiculoPortada: string | null
  clienteNombre: string | null
  // El cliente es un lead que quien mira no puede ver: sin nombre ni teléfono.
  clienteOculto: boolean
  // El teléfono como lo ve quien mira (completo en su cartera o por trabajo, enmascarado fuera de ella) y su código de país; nulos sin cliente o sin acceso.
  clienteTelefono: string | null
  clienteTelefonoCc: string | null
  cerradoEn: string | null
  items: number
  pendientes: number
  enStock: number
  terminados: number
  ultimaActividad: string
  actualizadoEn: string
  // El vencimiento AP del proyecto (ISO `AAAA-MM-DD`); nulo si no se cargó.
  apVenceEl: string | null
  resumenPorFase: ItemsEnLaFase[]
}

const esquemaDeFila = z.object({
  id: z.guid(),
  numero: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  vehiculo_id: z.guid().nullable(),
  vehiculo_titulo: z.string().nullable(),
  vehiculo_etiqueta: z.string().nullable(),
  vin: z.string().nullable(),
  vehiculo_portada: z.string().nullable(),
  cliente_nombre: z.string().nullable(),
  cliente_oculto: z.boolean(),
  cliente_telefono: z.string().nullable(),
  cliente_telefono_cc: z.string().nullable(),
  cerrado_en: z.string().nullable(),
  items: z.number().int().nonnegative(),
  pendientes: z.number().int(),
  en_stock: z.number().int().nonnegative(),
  terminados: z.number().int().nonnegative(),
  ultima_actividad: z.string(),
  actualizado_en: z.string(),
  ap_vence_el: z.iso.date().nullable(),
  fases: z.array(
    z.object({
      fase_id: z.guid().nullable(),
      nombre: z.string().nullable(),
      color: z.string().nullable(),
      items: z.number().int().nonnegative(),
    }),
  ),
})

/** Lo que devolvió `repuestos_proyectos_listar()` como filas; nulo si alguna no tiene la forma esperada (la infra lo vuelve un error: nunca se descarta en silencio). */
export function filasDeProyectoDesde(datos: unknown): FilaDeProyecto[] | null {
  const leido = z.array(esquemaDeFila).safeParse(datos)
  if (!leido.success) {
    return null
  }
  return leido.data.map((p) => ({
    id: p.id,
    numero: p.numero,
    vehiculoId: p.vehiculo_id,
    vehiculoTitulo: p.vehiculo_titulo,
    vehiculoEtiqueta: p.vehiculo_etiqueta,
    vin: p.vin,
    vehiculoPortada: p.vehiculo_portada,
    clienteNombre: p.cliente_nombre,
    clienteOculto: p.cliente_oculto,
    clienteTelefono: p.cliente_telefono,
    clienteTelefonoCc: p.cliente_telefono_cc,
    cerradoEn: p.cerrado_en,
    items: p.items,
    pendientes: Math.max(p.pendientes, 0),
    enStock: p.en_stock,
    terminados: p.terminados,
    ultimaActividad: p.ultima_actividad,
    actualizadoEn: p.actualizado_en,
    apVenceEl: p.ap_vence_el,
    resumenPorFase: p.fases.map((f) => ({
      faseId: f.fase_id,
      nombre: f.nombre,
      color: f.color,
      items: f.items,
    })),
  }))
}

export type PaginaDeProyectos = {
  filas: FilaDeProyecto[]
  // Dónde sigue, sólo si la base trajo una fila de más; nulo = no hay más.
  siguiente: CursorDeProyectos | null
}

/** Dónde sigue una lista después de `fila`: su número y, en «AP más próximo», el día de su AP. */
export function cursorDespuesDe(fila: FilaDeProyecto, orden: 'ap' | null): CursorDeProyectos {
  return { numero: fila.numero, apVenceEl: orden === 'ap' ? fila.apVenceEl : null }
}

/** Corta lo leído (la base trae `tamano + 1`) a `tamano` y dice desde dónde sigue. */
export function armarPaginaDeProyectos(
  leidas: readonly FilaDeProyecto[],
  tamano: number,
  orden: 'ap' | null = null,
): PaginaDeProyectos {
  const filas = leidas.slice(0, tamano)
  const ultima = filas[filas.length - 1]
  return {
    filas,
    siguiente: leidas.length > tamano && ultima ? cursorDespuesDe(ultima, orden) : null,
  }
}

/** El estado derivado de una fila. */
export function estadoDeLaFila(fila: FilaDeProyecto): EstadoDelProyecto {
  return estadoDelProyecto(fila)
}

/** Más de 200 ítems no se cuentan: la base lee como mucho 201 por proyecto (V3). */
export const TOPE_DE_ITEMS_CONTADOS = 200

/** «12» o «200+» (el conteo topado nunca es un total exacto). */
export function textoDeItems(items: number): string {
  return items > TOPE_DE_ITEMS_CONTADOS ? `${String(TOPE_DE_ITEMS_CONTADOS)}+` : String(items)
}

export const TEXTO_DE_VEHICULO_QUE_NO_SE_VE = 'Vehículo que no puedes ver'

/** Cómo se nombra el vehículo de una fila: el título si quien mira lo ve, «Externo · etiqueta» si no es del inventario; el VIN de un externo va aparte. */
export function vehiculoDeLaFila(fila: FilaDeProyecto): { titulo: string; detalle: string | null } {
  if (fila.vehiculoId !== null) {
    return { titulo: fila.vehiculoTitulo ?? TEXTO_DE_VEHICULO_QUE_NO_SE_VE, detalle: null }
  }
  return { titulo: `Externo · ${fila.vehiculoEtiqueta ?? '—'}`, detalle: fila.vin }
}
