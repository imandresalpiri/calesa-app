import type { Route } from 'next'
import Link from 'next/link'
import { claveDelFlujo, type FlujoDeRepuestos } from '@/modules/repuestos'
import { RUTAS } from '@/shared/lib/rutas'
import { buttonVariants } from '@/shared/ui/button'
import type { GrupoDeVistaYOpciones } from '@/shared/ui/filtros'

type Vista = 'proyectos' | 'cadena' | 'stock'

const VISTAS = [
  { clave: 'proyectos', etiqueta: 'Proyectos', ruta: RUTAS.repuestos },
  { clave: 'cadena', etiqueta: 'Cadena', ruta: `${RUTAS.repuestos}?vista=cadena` },
  { clave: 'stock', etiqueta: 'Stock', ruta: `${RUTAS.repuestos}?vista=stock` },
] as const

// «Proyectos», «Cadena» (8.13-3) y «Stock» de `/repuestos` (8.10-3, D3): enlaces (la vista es `?vista=`) y no pestañas, así recargar y compartir llevan a la misma lista. Cambiar de vista no
// conserva filtros ni página: no son los mismos. Van en «Vista y opciones» › «Qué ver» (`grupoDeVista`); el clic en uno cierra el panel.
function VistasDeRepuestos({ vista }: { vista: Vista }) {
  return (
    <nav aria-label="Qué ver" className="flex flex-wrap gap-2">
      {VISTAS.map((cada) => (
        <Link
          key={cada.clave}
          href={cada.ruta as Route}
          aria-current={cada.clave === vista ? 'page' : undefined}
          className={buttonVariants({
            variant: cada.clave === vista ? 'secondary' : 'ghost',
            className: 'h-11 md:h-9',
          })}
        >
          {cada.etiqueta}
        </Link>
      ))}
    </nav>
  )
}

// El grupo «Qué ver» de «Vista y opciones», con la vista de ahora en el botón.
export function grupoDeVista(vista: Vista): GrupoDeVistaYOpciones {
  return {
    clave: 'vista',
    titulo: 'Qué ver',
    contenido: <VistasDeRepuestos vista={vista} />,
    resumen: VISTAS.find((cada) => cada.clave === vista)?.etiqueta ?? '',
  }
}

type PropsDeLosOrigenes = {
  flujos: readonly FlujoDeRepuestos[]
  // El que se dibuja; puede no estar entre los que se ofrecen (un proyecto cerrado de un origen que ya no usa repuestos).
  elegido: FlujoDeRepuestos
  // La URL de cada uno, según la pantalla (la Cadena o los números del Modo Live).
  hrefDe: (origen: string) => string
}

// Un enlace por flujo de repuestos: el de cada origen que los usa y «Sin vehículo». La Cadena y los números dibujan uno por vez (`?origen=`), y recargar o compartir llevan al mismo.
export function EnlacesPorOrigen({ flujos, elegido, hrefDe }: PropsDeLosOrigenes) {
  return (
    <nav aria-label="Origen" className="flex flex-wrap gap-2">
      {flujos.map((flujo) => (
        <Link
          key={flujo.flujoId}
          href={hrefDe(claveDelFlujo(flujo)) as Route}
          aria-current={flujo.flujoId === elegido.flujoId ? 'page' : undefined}
          className={buttonVariants({
            variant: flujo.flujoId === elegido.flujoId ? 'secondary' : 'ghost',
            className: 'h-11 max-w-full min-w-0 md:h-9',
          })}
        >
          {flujo.color ? (
            <span
              aria-hidden
              className="size-2 shrink-0 rounded-full"
              style={{ backgroundColor: flujo.color }}
            />
          ) : null}
          <span className="truncate">{flujo.nombre}</span>
        </Link>
      ))}
    </nav>
  )
}

// El grupo «Origen» de «Vista y opciones», sólo en la Cadena y con el origen de ahora en el botón.
export function grupoDeOrigen(props: PropsDeLosOrigenes): GrupoDeVistaYOpciones {
  return {
    clave: 'origen',
    titulo: 'Origen',
    contenido: <EnlacesPorOrigen {...props} />,
    resumen: props.elegido.nombre,
  }
}
