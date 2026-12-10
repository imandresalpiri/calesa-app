// Lo mínimo de la empresa que la app necesita en toda pantalla, incluso antes de ingresar:
// identidad (nombre, logo, color, íconos), formato regional y si alguien puede crear su cuenta.
// Sólo lectura. La fila entera de `ajustes_empresa` (datos legales, políticas) es
// `AjustesEmpresa`, que lee su formulario de configuración.
import { z } from 'zod'
import { NOMBRE_POR_DEFECTO } from '@/shared/config/app'
import {
  MOSTRAR_DE_FABRICA,
  MOSTRAR_EN_EL_MENU,
  type MostrarEnElMenu,
} from '@/shared/lib/marca-del-menu'
import { ZONA_POR_DEFECTO } from '@/shared/lib/fechas'
import { LOCALE_POR_DEFECTO } from '@/shared/lib/formato'
import { iconosDesde, type Iconos } from './iconos'

export type Ajustes = {
  nombre: string
  // Ruta dentro del bucket público `marca`, o null si la empresa todavía no cargó su logo.
  logoRuta: string | null
  // El logo para el tema oscuro (mismo bucket), o null: con el tema oscuro vale el normal.
  logoOscuroRuta: string | null
  // El color de la marca (`#rrggbb`), o null: valen los tokens neutros.
  colorAcento: string | null
  // Los íconos generados desde el logo, o null: valen los neutros de public/.
  iconos: Iconos | null
  locale: string
  zonaHoraria: string
  monedaBase: string
  // El interruptor de Configuración › Empresa, tal cual está guardado.
  registroAbierto: boolean
  // Todavía no hay nadie en el equipo: la primera cuenta nace siempre (y nace dueña).
  primerRegistro: boolean
  // El logo que eligió la empresa para el menú lateral (docs/GLOSARIO.md › «Logo del menú lateral»), ya resuelto a su ruta del bucket `marca`, o null:
  // el Principal con «Para fondo oscuro» (también si lo elegido no tiene archivo).
  menuLogoRuta: string | null
  // Qué se ve arriba del menú lateral.
  menuMostrar: MostrarEnElMenu
}

// Lo que se muestra si la base no respondió: la identidad neutra y el registro cerrado. La
// pantalla de ingreso tiene que poder dibujarse igual; cerrado es el lado seguro del error.
export const AJUSTES_POR_DEFECTO: Ajustes = {
  nombre: NOMBRE_POR_DEFECTO,
  logoRuta: null,
  logoOscuroRuta: null,
  colorAcento: null,
  iconos: null,
  locale: LOCALE_POR_DEFECTO,
  zonaHoraria: ZONA_POR_DEFECTO,
  monedaBase: 'USD',
  registroAbierto: false,
  primerRegistro: false,
  menuLogoRuta: null,
  menuMostrar: MOSTRAR_DE_FABRICA,
}

// Una fila de la RPC `web.ajustes_acceso()`.
const esquemaFila = z.object({
  nombre: z.string().min(1),
  logo_ruta: z.string().nullable(),
  logo_oscuro_ruta: z.string().nullable(),
  color_acento: z.string().nullable(),
  iconos: z.unknown(),
  locale: z.string().min(2),
  zona_horaria: z.string().min(1),
  moneda_base: z.string().length(3),
  registro_abierto: z.boolean(),
  primer_registro: z.boolean(),
  // El menú lateral es lo de menos: un valor raro o ausente vuelve a lo de fábrica sin tumbar la identidad.
  menu_logo_ruta: z.string().nullable().catch(null),
  menu_mostrar: z.enum(MOSTRAR_EN_EL_MENU).catch(MOSTRAR_DE_FABRICA),
})

// Devuelve null si la respuesta no tiene la forma esperada: quien llama decide qué mostrar.
export function ajustesDesde(fila: unknown): Ajustes | null {
  const leida = esquemaFila.safeParse(fila)
  if (!leida.success) {
    return null
  }
  const leido = leida.data
  return {
    nombre: leido.nombre,
    logoRuta: leido.logo_ruta,
    logoOscuroRuta: leido.logo_oscuro_ruta,
    colorAcento: leido.color_acento,
    iconos: iconosDesde(leido.iconos),
    locale: leido.locale,
    zonaHoraria: leido.zona_horaria,
    monedaBase: leido.moneda_base,
    registroAbierto: leido.registro_abierto,
    primerRegistro: leido.primer_registro,
    menuLogoRuta: leido.menu_logo_ruta,
    menuMostrar: leido.menu_mostrar,
  }
}

// Misma condición que el trigger `auth_registro_permitido()`: se puede crear una cuenta si el
// registro está abierto o si todavía no hay nadie. La UI lo usa para mostrar u ocultar «Crear
// cuenta»; quien lo hace cumplir es la base.
export function registroDisponible(ajustes: Pick<Ajustes, 'registroAbierto' | 'primerRegistro'>) {
  return ajustes.registroAbierto || ajustes.primerRegistro
}
