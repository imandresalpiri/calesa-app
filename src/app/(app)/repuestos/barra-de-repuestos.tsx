import Link from 'next/link'
import { SettingsIcon } from 'lucide-react'
import {
  AVISO_DE_ORIGEN_SIN_REPUESTOS,
  claveDelFlujo,
  enlaceDelFlujoDelOrigen,
  rutaDelOrigen,
  type EnlaceDelFlujo,
} from '@/modules/repuestos'
import type { Permisos } from '@/shared/lib/permisos'
import { PestanasDeOrigen } from '@/shared/ui/pestanas-de-origen'
import type { OrigenDeLaPagina } from './origen-de-la-pagina'
import { RecordarElOrigen } from './recordar-el-origen'

type Props = {
  origen: OrigenDeLaPagina
  permisos: Permisos
  // El Modo Live: sólo las pestañas.
  soloOrigenes?: boolean
}

// La barra de arriba de `/repuestos`: los orígenes (el mismo selector que Logística) con «Sin vehículo» al final y, debajo, lo del origen mirado: el aviso si ya no usa
// repuestos y «Configurar el flujo de <origen>». La segunda fila está en todas las pestañas si alguna la usa: así nada salta al cambiar de origen.
export function BarraDeRepuestos({ origen, permisos, soloOrigenes = false }: Props) {
  const { vista, ofrecidos, elegido, recordar } = origen
  const conSegundaFila =
    !soloOrigenes &&
    [...ofrecidos, ...(elegido === null ? [] : [elegido])].some(
      (flujo) => !flujo.usaRepuestos || enlaceDelFlujoDelOrigen(permisos, flujo) !== null,
    )
  return (
    <div data-barra-de-repuestos className="grid gap-1">
      <PestanasDeOrigen
        pestanas={ofrecidos.map((flujo) => ({
          id: flujo.flujoId,
          nombre: flujo.nombre,
          color: flujo.color,
          href: rutaDelOrigen(claveDelFlujo(flujo), vista),
        }))}
        actual={elegido?.flujoId ?? null}
      />
      {conSegundaFila && elegido !== null ? (
        <FilaDelOrigen
          sinRepuestos={!elegido.usaRepuestos}
          enlace={enlaceDelFlujoDelOrigen(permisos, elegido)}
        />
      ) : null}
      {recordar && elegido !== null ? <RecordarElOrigen clave={claveDelFlujo(elegido)} /> : null}
    </div>
  )
}

// En el celular el enlace dice «Configurar el flujo» (su nombre completo sigue para el lector): con el aviso, cabe en una fila y no se confunde con el ⚙ de la barra del listado.
function FilaDelOrigen({
  sinRepuestos,
  enlace,
}: {
  sinRepuestos: boolean
  enlace: EnlaceDelFlujo | null
}) {
  return (
    <div className="flex min-h-11 min-w-0 flex-wrap items-center gap-x-3 md:min-h-8">
      {sinRepuestos ? (
        <p role="status" className="px-3 text-(length:--text-sm) text-(--color-ink-soft)">
          {AVISO_DE_ORIGEN_SIN_REPUESTOS}
        </p>
      ) : null}
      {enlace !== null ? (
        <Link
          href={enlace.href}
          aria-label={enlace.etiqueta}
          className="ml-auto inline-flex min-h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-(--radius-pill) px-3 text-(length:--text-sm) text-(--color-ink-soft) hover:text-(--color-ink) md:min-h-8"
        >
          <SettingsIcon aria-hidden className="size-4 shrink-0" />
          <span className="sm:hidden">Configurar el flujo</span>
          <span className="max-sm:hidden">{enlace.etiqueta}</span>
        </Link>
      ) : null}
    </div>
  )
}
