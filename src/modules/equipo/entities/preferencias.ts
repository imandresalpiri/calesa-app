// Preferencias de interfaz de la persona (`preferencias_usuario`: una fila por clave, valor jsonb).
// Privadas: sólo las lee y las escribe su dueña.
import { z } from 'zod'
import {
  CLAVE_DEL_CAMPO_ACTIVO_DEL_ALTA,
  FORMA_DE_CLAVE_DE_CAMPO,
  esClaveDelCampoActivoDeVehiculos,
  origenDeLaClaveDeVehiculos,
  type ClaveDelCampoActivoDeVehiculos,
} from '@/shared/lib/campo-activo-del-alta'
import { CLAVES_DE_NUEVO, type ClaveDeNuevo } from '@/shared/lib/claves-de-nuevo'
import { ORIGEN_SIN_VEHICULO } from '@/shared/lib/rutas'
import {
  CLAVE_DE_PREFERENCIA_POR_PAGINA,
  esTamanoDePagina,
  type TamanoDePagina,
} from '@/shared/lib/paginacion'
import { VISTAS_DE_COMPARTIR, type VistaDeCompartir } from '@/shared/lib/vista-de-compartir'
import { VISTAS_DE_LISTA, type VistaDeLista } from '@/shared/lib/vista-de-lista'
import type { Densidad } from '@/shared/ui/densidad'
import { CLAVE_DEL_NOMBRE_DE_SALUDO, LARGO_DEL_NOMBRE_DE_SALUDO } from './saludo'
import {
  CLAVE_DE_VISTOS,
  esquemaPreferenciaDeVistos,
  preferenciaDeVistosDesde,
  type PreferenciaDeVistos,
} from './vistos'

// Los mismos valores que entiende next-themes, para no traducir en el borde.
export const TEMAS = ['light', 'dark', 'system'] as const
export type Tema = (typeof TEMAS)[number]

export const DENSIDADES = ['compacta', 'comoda'] as const satisfies readonly Densidad[]

export const CLAVE_WIDGETS_DEL_TABLERO = 'tablero.widgets'

// `orden`: las claves de los widgets en el orden de la persona; `ocultos`: las que no quiere ver. Los límites sólo
// acotan lo que entra; qué claves existen lo decide el catálogo del tablero al leerlas.
export const esquemaWidgetsDelTablero = z.object({
  orden: z.array(z.string().max(60)).max(60),
  ocultos: z.array(z.string().max(60)).max(60),
})
export type WidgetsDelTablero = z.infer<typeof esquemaWidgetsDelTablero>

export const CLAVE_DE_LOS_BLOQUES_DE_INICIO = 'inicio.bloques'

// Los bloques de Inicio en el orden de la persona, cada uno con si lo ve y de qué ancho. Los límites sólo acotan lo que entra; qué claves
// existen lo decide el catálogo de la bandeja al leerlas.
export const esquemaBloquesDeInicio = z
  .array(
    z.object({
      clave: z.string().max(60),
      visible: z.boolean(),
      ancho: z.enum(['normal', 'doble']),
    }),
  )
  .max(60)
export type BloquesDeInicio = z.infer<typeof esquemaBloquesDeInicio>

export type Preferencias = {
  // null = automática: compacta en escritorio, cómoda en táctil.
  densidad: Densidad | null
  // null = nunca eligió: manda lo que tenga el dispositivo.
  tema: Tema | null
  // De a cuántos ítems ve las listas con «Anterior» y «Siguiente» (10, 25, 50 o 100): `listas.por_pagina`. null = nunca
  // eligió: manda el de fábrica (`TAMANO_DE_PAGINA_POR_DEFECTO`). La base rechaza cualquier otro valor.
  porPagina: TamanoDePagina | null
  // Cuáles widgets del tablero ve y en qué orden (`tablero.widgets`). null = nunca personalizó: el tablero como viene.
  widgetsDelTablero: WidgetsDelTablero | null
  // Qué bloques de Inicio ve, en qué orden y de qué ancho (`inicio.bloques`). null = nunca personalizó: Inicio como viene.
  bloquesDeInicio: BloquesDeInicio | null
  // «Vistos» (`vistos`): encendido, cuántos días y si se marca el último. Sin elegir, lo de fábrica (encendido, 7 días, con «último visto»).
  vistos: PreferenciaDeVistos
  // En qué zona ve las fechas de subasta (`zona_horaria`). null = la de la empresa.
  zonaHoraria: string | null
  // Cómo ve el inventario en escritorio, tabla o tarjetas (`vehiculos.vista`). null = nunca eligió: la tabla.
  vistaDeVehiculos: VistaDeLista | null
  // Cómo ve la lista de cotizaciones en escritorio (`cotizaciones.vista`). null = nunca eligió: las tarjetas.
  vistaDeCotizaciones: VistaDeLista | null
  // Cómo ve la lista de embarques y contenedores de Logística en escritorio (`embarques.vista`). null = nunca eligió: la tabla.
  vistaDeEmbarques: VistaDeLista | null
  // Cómo ve el stock de repuestos en escritorio (`repuestos.stock_vista`). null = nunca eligió: la tabla.
  vistaDeStock: VistaDeLista | null
  // Cómo ve los repuestos de un proyecto en escritorio (`repuestos.items_vista`). null = nunca eligió: la tabla.
  vistaDeItems: VistaDeLista | null
  // Cómo ve la lista de proyectos de /repuestos (`repuestos.proyectos_vista`). null = nunca eligió: las tarjetas.
  vistaDeProyectosDeRepuestos: VistaDeLista | null
  // Cómo ve la lista de leads en escritorio, tabla o tarjetas (`leads.vista`). null = nunca eligió: la tabla.
  vistaDeLeads: VistaDeLista | null
  // Si ve la lista de cotizaciones agrupada por vehículo (`cotizaciones.agrupar`). null = nunca eligió: agrupada.
  agruparCotizaciones: boolean | null
  // El embudo que dejó a la vista en el bloque «Oportunidades» de la ficha de un lead (`leads.embudo_de_la_ficha`): su id. null = nunca eligió: el por defecto.
  embudoDeLaFicha: string | null
  // Si ve el menú lateral plegado a sólo íconos en escritorio (`menu.plegado`). null = nunca eligió: desplegado.
  menuPlegado: boolean | null
  // La acción del botón de arriba del menú lateral (`menu.accion_rapida`, docs/GLOSARIO.md › «Acción rápida»): una clave de «Nuevo». null = nunca eligió: la primera
  // que puede. Que la persona todavía pueda hacerla lo decide el shell al dibujarla (una guardada que ya no puede se ignora, sin borrarla).
  accionRapida: ClaveDeNuevo | null
  // El último origen de logística (`logistica.ultimo_origen`, docs/GLOSARIO.md › «Último origen»): el que eligió por última vez en Logística. null = nunca eligió:
  // Logística abre el primero que ve. Que siga siendo válido (activo, con la logística encendida, que lo vea) lo decide Logística al leerlo.
  ultimoOrigenDeLogistica: string | null
  // El último origen de Repuestos (`repuestos.ultimo_origen`, docs/GLOSARIO.md › «Último origen»): el id de un origen o «sin-vehiculo». null = nunca eligió:
  // Repuestos abre el primero que ve. Que siga ofreciéndose lo decide Repuestos al leerlo.
  ultimoOrigenDeRepuestos: string | null
  // En qué vista abre «Compartir la cotización» (`compartir.vista`, docs/GLOSARIO.md › «Vista por defecto de compartir»). null = la de la empresa.
  vistaDeCompartir: VistaDeCompartir | null
  // El campo que abre activo en «Nuevo lead» (`leads.alta.campo_activo`, docs/GLOSARIO.md › «Campo que abre activo»): la clave de un control del alta.
  // null = lo de la empresa. Que siga en el alta lo decide `leads` al abrirlo (uno que ya no está se salta, sin borrarlo).
  campoActivoDelAlta: string | null
  // El campo que abre activo en el alta de vehículo de cada origen (`vehiculos.alta.campo_activo.<id del origen>`): por id del origen, la clave
  // de un control del alta. Un origen que falta = lo del origen. Que siga en su alta lo decide `vehiculos` al abrirla (uno que ya no está se
  // salta, sin borrarlo; la de un origen borrado sobra y no molesta).
  campoActivoDeVehiculos: Readonly<Record<string, string>>
  // Con qué nombre la saluda la barra superior (`saludo.nombre`, docs/GLOSARIO.md › «Nombre de saludo»). null = el que sale de su perfil.
  nombreDeSaludo: string | null
  // Si deja abierta la ayuda al cotizar repuestos junto a la hoja (`repuestos.cotizar.ayuda`). null = nunca eligió: cerrada. Manda sólo sin `?ayuda=`.
  ayudaAlCotizarRepuestos: boolean | null
}

export const CLAVE_DE_VISTA_DE_VEHICULOS = 'vehiculos.vista'
export const CLAVE_DE_VISTA_DE_COTIZACIONES = 'cotizaciones.vista'
export const CLAVE_DE_VISTA_DE_EMBARQUES = 'embarques.vista'
export const CLAVE_DE_VISTA_DE_STOCK = 'repuestos.stock_vista'
export const CLAVE_DE_VISTA_DE_ITEMS = 'repuestos.items_vista'
export const CLAVE_DE_VISTA_DE_PROYECTOS_DE_REPUESTOS = 'repuestos.proyectos_vista'
export const CLAVE_DE_VISTA_DE_LEADS = 'leads.vista'
export const CLAVE_DE_AGRUPAR_COTIZACIONES = 'cotizaciones.agrupar'
export const CLAVE_DE_EMBUDO_DE_LA_FICHA = 'leads.embudo_de_la_ficha'
export const CLAVE_DEL_MENU_PLEGADO = 'menu.plegado'
export const CLAVE_DE_LA_ACCION_RAPIDA = 'menu.accion_rapida'
export const CLAVE_DEL_ULTIMO_ORIGEN_DE_LOGISTICA = 'logistica.ultimo_origen'
export const CLAVE_DEL_ULTIMO_ORIGEN_DE_REPUESTOS = 'repuestos.ultimo_origen'
export const CLAVE_DE_VISTA_DE_COMPARTIR = 'compartir.vista'
export const CLAVE_DE_LA_AYUDA_AL_COTIZAR_REPUESTOS = 'repuestos.cotizar.ayuda'

export const CLAVE_DE_ZONA_HORARIA = 'zona_horaria'

// Una zona que `Intl` conoce («America/New_York»); otra, como si no hubiera elegido.
export const esquemaZonaHoraria = z
  .string()
  .max(64)
  .refine((zona) => {
    try {
      new Intl.DateTimeFormat('es', { timeZone: zona })
      return true
    } catch {
      return false
    }
  })

const esquemaDensidad = z.enum(DENSIDADES)
const esquemaVistaDeLista = z.enum(VISTAS_DE_LISTA)
const esquemaVistaDeCompartir = z.enum(VISTAS_DE_COMPARTIR)
const esquemaTema = z.enum(TEMAS)
const esquemaAccionRapida = z.enum(CLAVES_DE_NUEVO)
const esquemaCampoActivoDelAlta = z.string().regex(FORMA_DE_CLAVE_DE_CAMPO)
const esquemaNombreDeSaludo = z.string().trim().min(1).max(LARGO_DEL_NOMBRE_DE_SALUDO)
const esquemaOrigenDeRepuestos = z.union([z.guid(), z.literal(ORIGEN_SIN_VEHICULO)])
// Un número de la lista del selector: ni «50» como texto, ni 7, ni 1000.
const esquemaPorPagina = z.custom<TamanoDePagina>(esTamanoDePagina)

// Lo elegido si el esquema lo admite; si no, sin elegir.
function elegido<T>(esquema: z.ZodType<T>, valor: unknown): T | null {
  const leido = esquema.safeParse(valor)
  return leido.success ? leido.data : null
}

// Las preferencias del alta de vehículo, una por origen: las de clave y valor bien formados.
function camposActivosDeVehiculos(valores: Record<string, unknown>): Record<string, string> {
  const elegidos: Record<string, string> = {}
  for (const [clave, valor] of Object.entries(valores)) {
    const campo = elegido(esquemaCampoActivoDelAlta, valor)
    if (esClaveDelCampoActivoDeVehiculos(clave) && campo !== null) {
      elegidos[origenDeLaClaveDeVehiculos(clave)] = campo
    }
  }
  return elegidos
}

// Lee el objeto `{ clave: valor }` que arma `mi_sesion()`. Una clave que falta, que no se conoce
// o que trae un valor viejo no rompe nada: esa preferencia queda sin elegir.
export function preferenciasDesde(crudo: unknown): Preferencias {
  const objeto = z.record(z.string(), z.unknown()).safeParse(crudo)
  const valores = objeto.success ? objeto.data : {}
  return {
    densidad: elegido(esquemaDensidad, valores['densidad']),
    tema: elegido(esquemaTema, valores['tema']),
    porPagina: elegido(esquemaPorPagina, valores[CLAVE_DE_PREFERENCIA_POR_PAGINA]),
    widgetsDelTablero: elegido(esquemaWidgetsDelTablero, valores[CLAVE_WIDGETS_DEL_TABLERO]),
    bloquesDeInicio: elegido(esquemaBloquesDeInicio, valores[CLAVE_DE_LOS_BLOQUES_DE_INICIO]),
    vistos: preferenciaDeVistosDesde(valores[CLAVE_DE_VISTOS]),
    zonaHoraria: elegido(esquemaZonaHoraria, valores[CLAVE_DE_ZONA_HORARIA]),
    vistaDeVehiculos: elegido(esquemaVistaDeLista, valores[CLAVE_DE_VISTA_DE_VEHICULOS]),
    vistaDeCotizaciones: elegido(esquemaVistaDeLista, valores[CLAVE_DE_VISTA_DE_COTIZACIONES]),
    vistaDeEmbarques: elegido(esquemaVistaDeLista, valores[CLAVE_DE_VISTA_DE_EMBARQUES]),
    vistaDeStock: elegido(esquemaVistaDeLista, valores[CLAVE_DE_VISTA_DE_STOCK]),
    vistaDeItems: elegido(esquemaVistaDeLista, valores[CLAVE_DE_VISTA_DE_ITEMS]),
    vistaDeProyectosDeRepuestos: elegido(
      esquemaVistaDeLista,
      valores[CLAVE_DE_VISTA_DE_PROYECTOS_DE_REPUESTOS],
    ),
    vistaDeLeads: elegido(esquemaVistaDeLista, valores[CLAVE_DE_VISTA_DE_LEADS]),
    agruparCotizaciones: elegido(z.boolean(), valores[CLAVE_DE_AGRUPAR_COTIZACIONES]),
    embudoDeLaFicha: elegido(z.guid(), valores[CLAVE_DE_EMBUDO_DE_LA_FICHA]),
    menuPlegado: elegido(z.boolean(), valores[CLAVE_DEL_MENU_PLEGADO]),
    accionRapida: elegido(esquemaAccionRapida, valores[CLAVE_DE_LA_ACCION_RAPIDA]),
    ultimoOrigenDeLogistica: elegido(z.guid(), valores[CLAVE_DEL_ULTIMO_ORIGEN_DE_LOGISTICA]),
    ultimoOrigenDeRepuestos: elegido(
      esquemaOrigenDeRepuestos,
      valores[CLAVE_DEL_ULTIMO_ORIGEN_DE_REPUESTOS],
    ),
    vistaDeCompartir: elegido(esquemaVistaDeCompartir, valores[CLAVE_DE_VISTA_DE_COMPARTIR]),
    campoActivoDelAlta: elegido(
      esquemaCampoActivoDelAlta,
      valores[CLAVE_DEL_CAMPO_ACTIVO_DEL_ALTA],
    ),
    campoActivoDeVehiculos: camposActivosDeVehiculos(valores),
    nombreDeSaludo: elegido(esquemaNombreDeSaludo, valores[CLAVE_DEL_NOMBRE_DE_SALUDO]),
    ayudaAlCotizarRepuestos: elegido(z.boolean(), valores[CLAVE_DE_LA_AYUDA_AL_COTIZAR_REPUESTOS]),
  }
}

// Lo que se puede guardar: cada clave con los valores que admite. `null` borra la elección. La del alta de vehículo lleva el id del origen en
// la clave: no entra en la unión discriminada (su clave no es un literal).
const esquemaDeClaveFija = z.discriminatedUnion('clave', [
  z.object({ clave: z.literal('densidad'), valor: esquemaDensidad.nullable() }),
  z.object({ clave: z.literal('tema'), valor: esquemaTema.nullable() }),
  z.object({
    clave: z.literal(CLAVE_DE_PREFERENCIA_POR_PAGINA),
    valor: esquemaPorPagina.nullable(),
  }),
  z.object({
    clave: z.literal(CLAVE_WIDGETS_DEL_TABLERO),
    valor: esquemaWidgetsDelTablero.nullable(),
  }),
  z.object({ clave: z.literal(CLAVE_DE_VISTOS), valor: esquemaPreferenciaDeVistos.nullable() }),
  z.object({
    clave: z.literal(CLAVE_DE_LOS_BLOQUES_DE_INICIO),
    valor: esquemaBloquesDeInicio.nullable(),
  }),
  z.object({ clave: z.literal(CLAVE_DE_ZONA_HORARIA), valor: esquemaZonaHoraria.nullable() }),
  z.object({
    clave: z.literal(CLAVE_DE_VISTA_DE_VEHICULOS),
    valor: esquemaVistaDeLista.nullable(),
  }),
  z.object({
    clave: z.literal(CLAVE_DE_VISTA_DE_COTIZACIONES),
    valor: esquemaVistaDeLista.nullable(),
  }),
  z.object({
    clave: z.literal(CLAVE_DE_VISTA_DE_EMBARQUES),
    valor: esquemaVistaDeLista.nullable(),
  }),
  z.object({
    clave: z.literal(CLAVE_DE_VISTA_DE_STOCK),
    valor: esquemaVistaDeLista.nullable(),
  }),
  z.object({
    clave: z.literal(CLAVE_DE_VISTA_DE_ITEMS),
    valor: esquemaVistaDeLista.nullable(),
  }),
  z.object({
    clave: z.literal(CLAVE_DE_VISTA_DE_PROYECTOS_DE_REPUESTOS),
    valor: esquemaVistaDeLista.nullable(),
  }),
  z.object({
    clave: z.literal(CLAVE_DE_VISTA_DE_LEADS),
    valor: esquemaVistaDeLista.nullable(),
  }),
  z.object({ clave: z.literal(CLAVE_DE_AGRUPAR_COTIZACIONES), valor: z.boolean().nullable() }),
  z.object({ clave: z.literal(CLAVE_DE_EMBUDO_DE_LA_FICHA), valor: z.guid().nullable() }),
  z.object({ clave: z.literal(CLAVE_DEL_MENU_PLEGADO), valor: z.boolean().nullable() }),
  z.object({ clave: z.literal(CLAVE_DE_LA_ACCION_RAPIDA), valor: esquemaAccionRapida.nullable() }),
  z.object({ clave: z.literal(CLAVE_DEL_ULTIMO_ORIGEN_DE_LOGISTICA), valor: z.guid().nullable() }),
  z.object({
    clave: z.literal(CLAVE_DEL_ULTIMO_ORIGEN_DE_REPUESTOS),
    valor: esquemaOrigenDeRepuestos.nullable(),
  }),
  z.object({
    clave: z.literal(CLAVE_DE_VISTA_DE_COMPARTIR),
    valor: esquemaVistaDeCompartir.nullable(),
  }),
  z.object({
    clave: z.literal(CLAVE_DEL_CAMPO_ACTIVO_DEL_ALTA),
    valor: esquemaCampoActivoDelAlta.nullable(),
  }),
  z.object({
    clave: z.literal(CLAVE_DEL_NOMBRE_DE_SALUDO),
    valor: esquemaNombreDeSaludo.nullable(),
  }),
  z.object({
    clave: z.literal(CLAVE_DE_LA_AYUDA_AL_COTIZAR_REPUESTOS),
    valor: z.boolean().nullable(),
  }),
])

export const esquemaPreferencia = z.union([
  esquemaDeClaveFija,
  z.object({
    clave: z.custom<ClaveDelCampoActivoDeVehiculos>(esClaveDelCampoActivoDeVehiculos),
    valor: esquemaCampoActivoDelAlta.nullable(),
  }),
])

export type Preferencia = z.infer<typeof esquemaPreferencia>
