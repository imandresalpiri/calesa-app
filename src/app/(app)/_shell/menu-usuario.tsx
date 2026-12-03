'use client'

import type { Route } from 'next'
import Link from 'next/link'
import {
  CircleHelpIcon,
  LinkIcon,
  LogOutIcon,
  MonitorIcon,
  MoonIcon,
  Rows2Icon,
  Rows4Icon,
  SunIcon,
  type LucideIcon,
} from 'lucide-react'
import { useTheme } from 'next-themes'
import { useRef, useTransition } from 'react'
import { Avatar } from '@/shared/ui/avatar'
import { useDensidad, type Densidad } from '@/shared/ui/densidad'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'
import { InstalarApp } from '@/shared/ui/instalar-app'
import { useLiveEnElServidor } from '@/shared/ui/proveedor-del-live'
import { useAbiertoAlgunaVez } from '@/shared/ui/use-abierto-alguna-vez'
import { useCopiarElEnlaceDeLaPagina } from '@/shared/ui/use-copiar-el-enlace-de-la-pagina'
import { usePanelPorUrl } from '@/shared/ui/use-panel-por-url'
import { adelantarElModalDeAyuda, ModalDeAyudaDiferido } from './ayuda/diferidos'
import { PANEL_DE_AYUDA } from './ayuda/panel'
import { ICONO_DE_ENTRADA_DEL_USUARIO } from './iconos-del-usuario'
import { ItemDelLive } from './item-del-live'
import { VerComo } from './ver-como'

// Alto de un renglón del menú: cómodo para el dedo en móvil, compacto con mouse.
const RENGLON = 'min-h-11 md:min-h-8'
// Un acceso de la rejilla: una baldosa con su ícono y un nombre corto debajo (de 44 px de alto como mínimo, en px: blanco táctil).
const ACCESO =
  "min-h-[56px] flex-col justify-center gap-1 px-1 py-1.5 text-center text-(length:--text-xs) leading-tight [&_svg:not([class*='size-'])]:size-5"
// La rejilla: tantas columnas como entren con 5,5 rem cada una (en rem: con el texto al 200 % pasa a una columna).
const REJILLA = 'grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-1 p-0.5'

export type PersonaDelMenu = {
  nombre: string
  email: string
  avatarUrl: string | null
  // El nombre de su rol principal, tal como está en la base. Sólo se muestra.
  rol: string | null
}

type Props = {
  persona: PersonaDelMenu
  // Las entradas de la zona «usuario» que esta persona puede ver (ya filtradas en el servidor).
  entradas: readonly { clave: string; titulo: string; ruta: string }[]
  // La action de `equipo`. Llega por props: un Client Component no importa el índice de un módulo.
  alCerrarSesion: () => Promise<unknown>
  // Si puede preparar los enlaces de ayuda de la empresa (`empresa.ajustes.gestionar`): el vacío de «Ayuda» lo manda a Configuración.
  puedeConfigurarAyuda: boolean
}

// Arriba: la foto, el nombre y el rol. El correo queda en `title` (está en `/perfil`).
function Identidad({ persona }: { persona: PersonaDelMenu }) {
  return (
    <div className="flex items-center gap-2.5 px-1.5 py-1.5" title={persona.email}>
      <Avatar nombre={persona.nombre} url={persona.avatarUrl} lado={36} />
      <div className="grid min-w-0 gap-0.5">
        <span className="truncate text-(length:--text-sm) font-medium text-(--color-ink)">
          {persona.nombre}
        </span>
        {persona.rol ? (
          <span className="truncate text-(length:--text-xs) text-(--color-ink-soft)">
            {persona.rol}
          </span>
        ) : null}
      </div>
    </div>
  )
}

type OpcionDeIcono<V extends string> = { valor: V; Icono: LucideIcon; nombre: string }

// Un control segmentado de sólo íconos: cada uno con su nombre accesible y su `title`. El elegido, sobre un fondo propio. Se aplica al instante y el menú sigue abierto.
function Segmentado<V extends string>(props: {
  titulo: string
  valor: V
  opciones: readonly OpcionDeIcono<V>[]
  alElegir: (valor: V) => void
}) {
  return (
    <div className="flex items-center justify-between gap-2 px-1.5 py-0.5">
      <span className="text-(length:--text-xs) text-(--color-ink-soft)">{props.titulo}</span>
      <DropdownMenuRadioGroup
        aria-label={props.titulo}
        value={props.valor}
        onValueChange={props.alElegir}
        className="flex gap-0.5 rounded-(--radius-md) bg-(--color-surface-3) p-0.5"
      >
        {props.opciones.map(({ valor, Icono, nombre }) => (
          <DropdownMenuRadioItem
            key={valor}
            value={valor}
            sinIndicador
            closeOnClick={false}
            aria-label={nombre}
            title={nombre}
            className="size-[44px] justify-center p-0 data-checked:bg-(--color-surface) data-checked:text-(--color-ink) data-checked:shadow-(--shadow-sm) md:size-8"
          >
            <Icono aria-hidden />
          </DropdownMenuRadioItem>
        ))}
      </DropdownMenuRadioGroup>
    </div>
  )
}

const TEMAS: readonly OpcionDeIcono<string>[] = [
  { valor: 'light', Icono: SunIcon, nombre: 'Claro' },
  { valor: 'dark', Icono: MoonIcon, nombre: 'Oscuro' },
  { valor: 'system', Icono: MonitorIcon, nombre: 'Como el dispositivo' },
]

const DENSIDADES: readonly OpcionDeIcono<Densidad>[] = [
  { valor: 'comoda', Icono: Rows2Icon, nombre: 'Cómoda' },
  { valor: 'compacta', Icono: Rows4Icon, nombre: 'Compacta' },
]

// Tema y densidad se aplican al instante; guardarlos es de <ProveedorPreferencias>. La densidad muestra la que se está aplicando (la «automática» se elige en `/perfil`).
function Preferencias() {
  const { theme, setTheme } = useTheme()
  const { densidad, cambiar } = useDensidad()

  return (
    <div className="grid gap-0.5">
      <Segmentado
        titulo="Tema"
        valor={theme ?? 'system'}
        opciones={TEMAS}
        alElegir={(valor) => {
          setTheme(valor)
        }}
      />
      <Segmentado
        titulo="Densidad"
        valor={densidad}
        opciones={DENSIDADES}
        alElegir={(valor) => {
          cambiar(valor)
        }}
      />
    </div>
  )
}

// La rejilla de accesos: las entradas de la zona «usuario», «Ayuda», «Copiar enlace», «Instalar la app» y «Ver como».
function Accesos(props: {
  entradas: Props['entradas']
  enElLive: boolean
  alAbrirAyuda: () => void
  alCopiarElEnlace: () => void
}) {
  return (
    <div className={REJILLA}>
      {props.entradas.map((entrada) => {
        const Icono = ICONO_DE_ENTRADA_DEL_USUARIO[entrada.clave]
        return (
          <DropdownMenuItem
            key={entrada.clave}
            className={ACCESO}
            // Las rutas de la navegación existen: lo garantiza navegacion.test.ts contra el disco.
            render={<Link href={entrada.ruta as Route} />}
          >
            {Icono ? <Icono aria-hidden /> : null}
            <span>{entrada.titulo}</span>
          </DropdownMenuItem>
        )
      })}
      <DropdownMenuItem
        className={ACCESO}
        onPointerEnter={adelantarElModalDeAyuda}
        onClick={props.alAbrirAyuda}
      >
        <CircleHelpIcon aria-hidden />
        <span>Ayuda</span>
      </DropdownMenuItem>
      <DropdownMenuItem
        className={ACCESO}
        title="Copiar el enlace de esta página"
        onClick={props.alCopiarElEnlace}
      >
        <LinkIcon aria-hidden />
        <span>Copiar enlace</span>
      </DropdownMenuItem>
      <InstalarApp className={ACCESO} />
      {props.enElLive ? null : <VerComo acceso={ACCESO} />}
    </div>
  )
}

export function MenuUsuario({ persona, entradas, alCerrarSesion, puedeConfigurarAyuda }: Props) {
  const [saliendo, iniciarSalida] = useTransition()
  const avatar = useRef<HTMLButtonElement>(null)
  // «Ayuda» (los enlaces de ayuda) vive en la URL (`?panel=ayuda`) y su modal se pide la primera vez que se abre: en el marco sólo viaja el acceso.
  const ayuda = usePanelPorUrl(PANEL_DE_AYUDA)
  const montada = useAbiertoAlgunaVez(ayuda.abierto)
  // «Copiar el enlace»: avisa o, si el portapapeles falla, abre su modal (que vive acá, fuera del menú, porque el menú se desmonta al cerrarse).
  const enlace = useCopiarElEnlaceDeLaPagina()
  // Con el Modo Live, «Ver como» no se ofrece: su lista nombra los roles de la empresa en plena transmisión (el banner de una perspectiva ya elegida sigue).
  const enElLive = useLiveEnElServidor()

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          ref={avatar}
          aria-label={`Menú de ${persona.nombre}`}
          className="flex size-[44px] items-center justify-center rounded-(--radius-pill) outline-none hover:bg-(--color-surface-3) focus-visible:shadow-(--shadow-focus) md:size-9"
        >
          <Avatar nombre={persona.nombre} url={persona.avatarUrl} lado={30} />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-72 max-w-(--available-width)">
          <Identidad persona={persona} />
          <DropdownMenuSeparator />
          <Accesos
            entradas={entradas}
            enElLive={enElLive}
            alAbrirAyuda={() => {
              ayuda.abrir()
            }}
            alCopiarElEnlace={enlace.copiar}
          />
          <DropdownMenuSeparator />
          <Preferencias />
          <ItemDelLive />
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className={RENGLON}
            disabled={saliendo}
            onClick={() => {
              iniciarSalida(async () => {
                await alCerrarSesion()
              })
            }}
          >
            <LogOutIcon aria-hidden />
            {saliendo ? 'Cerrando la sesión…' : 'Cerrar sesión'}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {enlace.modal}
      {montada ? (
        <ModalDeAyudaDiferido
          abierto={ayuda.abierto}
          alCerrar={ayuda.cerrar}
          puedeConfigurar={puedeConfigurarAyuda}
          focoAlCerrar={avatar}
        />
      ) : null}
    </>
  )
}
