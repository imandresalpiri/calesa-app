'use client'

import {
  CopyIcon,
  DownloadIcon,
  FileDownIcon,
  ImageIcon,
  Share2Icon,
  type LucideIcon,
} from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/shared/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'
import type { MotivosDelBoton } from '../../../../entities/tarjeta/compartir/motivos-del-boton'
import type { VistaDeCompartir } from '../../../../entities/tarjeta/compartir/vistas'
import { textoDelFalloDelPdf } from '../../../../entities/tarjeta/fallo-del-pdf'
import {
  compartirConElMenu,
  copiarElTexto,
  copiarLaImagen,
  descargarLaImagen,
  type LoQueSeComparte,
} from '../../hooks/acciones-de-compartir'
import type { EstadoDeLaDescarga } from '../../hooks/use-descarga-del-pdf'

// El renglón del motivo, debajo: lo comparten el botón único y el «+».
export const ID_DEL_MOTIVO = 'compartir-cotizacion-motivo'
// El botón único: adonde va el foco tras «Compartir igual».
export const ID_DEL_BOTON = 'compartir-cotizacion-boton'
const BOTON = 'min-h-11 w-full md:min-h-8 md:w-auto md:min-w-[12rem]'

type Props = {
  vista: VistaDeCompartir
  motivos: MotivosDelBoton
  numero: number
  // Lo que ya está en memoria: lo de la imagen y el texto completo (con su moneda).
  lo: LoQueSeComparte | null
  texto: string | null
  descarga: { estado: EstadoDeLaDescarga; descargar: () => void }
}

function Linea({
  etiqueta,
  Icono,
  motivo,
  alHacer,
}: {
  etiqueta: string
  Icono: LucideIcon
  motivo: string | null
  alHacer: () => void
}) {
  return (
    <DropdownMenuItem
      disabled={motivo !== null}
      className="grid min-h-11 grid-cols-[auto_minmax(0,1fr)] gap-x-2 gap-y-0 md:min-h-8"
      onClick={alHacer}
    >
      <Icono aria-hidden />
      <span>{etiqueta}</span>
      {motivo === null ? null : (
        <span className="col-start-2 text-(length:--text-xs) text-(--color-ink-faint)">
          {motivo}
        </span>
      )}
    </DropdownMenuItem>
  )
}

// «Compartir» de la imagen: el menú con «Copiar imagen», «Descargar imagen» y, donde el navegador comparte archivos, «Compartir con…» (el
// menú del sistema, con el texto del envío como mensaje). Cada línea apagada dice su motivo.
function MenuDeLaImagen({ motivos, numero, lo, texto }: Omit<Props, 'vista' | 'descarga'>) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={motivos.boton !== null}
        aria-describedby={motivos.boton === null ? undefined : ID_DEL_MOTIVO}
        render={
          <Button id={ID_DEL_BOTON} type="button" className={BOTON}>
            <Share2Icon aria-hidden />
            Compartir
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="max-w-(--available-width) min-w-56">
        <Linea
          etiqueta="Copiar imagen"
          Icono={ImageIcon}
          motivo={motivos.copiar}
          alHacer={() => {
            if (lo !== null) copiarLaImagen(lo)
          }}
        />
        <Linea
          etiqueta="Descargar imagen"
          Icono={DownloadIcon}
          motivo={motivos.descargar}
          alHacer={() => {
            if (lo !== null) descargarLaImagen(lo, numero)
          }}
        />
        {motivos.conCompartirCon ? (
          <Linea
            etiqueta="Compartir con…"
            Icono={Share2Icon}
            motivo={motivos.compartirCon}
            alHacer={() => {
              if (lo !== null) void compartirConElMenu(lo, numero, texto)
            }}
          />
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function ElBoton(props: Props) {
  const { vista, motivos, texto, descarga } = props
  if (vista === 'imagen') return <MenuDeLaImagen {...props} />
  const apagado = motivos.boton !== null
  const enTexto = vista === 'texto'
  return (
    <Button
      id={ID_DEL_BOTON}
      type="button"
      className={BOTON}
      disabled={apagado}
      aria-describedby={apagado ? ID_DEL_MOTIVO : undefined}
      onClick={() => {
        if (!enTexto) descarga.descargar()
        else if (texto !== null) copiarElTexto(texto)
      }}
    >
      {enTexto ? <CopyIcon aria-hidden /> : <FileDownIcon aria-hidden />}
      {enTexto ? 'Copiar texto' : 'Descargar PDF'}
    </Button>
  )
}

// Lo que va a la derecha del botón único (el «+» de cotizar encima): su botón, y su error y su motivo para el renglón.
type AlLado = { boton: ReactNode; error: ReactNode | null; motivo: string | null }

// El renglón es uno: el fallo del PDF, lo que dijo la base al «+», el motivo del botón único y el del «+», en ese orden; los dos primeros, como `alert`.
function renglonDe(
  fallo: string | null,
  motivo: string | null,
  alLado: AlLado | null,
): { contenido: ReactNode; alerta: boolean } {
  const error = alLado?.error ?? null
  return {
    contenido: fallo ?? error ?? motivo ?? alLado?.motivo ?? null,
    alerta: fallo !== null || error !== null,
  }
}

// El botón único de «Compartir la cotización», según la vista: imagen → «Compartir» (su menú), texto → «Copiar texto», PDF → «Descargar PDF»; a su derecha, `alLado`.
// Apagado, su motivo va debajo en un renglón reservado (que aparezca no empuja nada); el fallo del PDF, también (`renglonDe()`).
export function BotonDeCompartir({ alLado = null, ...props }: Props & { alLado?: AlLado | null }) {
  const { estado } = props.descarga
  const fallo =
    props.vista === 'pdf' && estado.tipo === 'fallo' ? textoDelFalloDelPdf(estado.codigo) : null
  const renglon = renglonDe(fallo, props.motivos.boton, alLado)
  return (
    <div className="grid w-full min-w-0 justify-items-stretch gap-1 md:justify-items-end">
      <div className="flex w-full min-w-0 items-start gap-2 md:w-auto">
        <div className="min-w-0 flex-1 md:flex-none">
          <ElBoton {...props} />
        </div>
        {alLado?.boton}
      </div>
      <p
        id={ID_DEL_MOTIVO}
        role={renglon.alerta ? 'alert' : undefined}
        className="min-h-[1lh] text-(length:--text-sm) text-(--color-ink-faint) md:text-right"
      >
        {renglon.contenido}
      </p>
    </div>
  )
}
