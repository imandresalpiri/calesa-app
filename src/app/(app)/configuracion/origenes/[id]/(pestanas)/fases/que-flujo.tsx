import Link from 'next/link'
import { contarProyectosDeRepuestosAbiertos, type OrigenConUso } from '@/modules/origenes'
import { UsaRepuestos } from '@/modules/origenes/pantallas/origen-repuestos'
import { datosO } from '@/shared/lib/errores'
import { rutaDelFlujoDeRepuestos, rutaDeParteDelOrigen } from '@/shared/lib/rutas'
import { buttonVariants } from '@/shared/ui/button'

type Props = {
  origen: OrigenConUso
  // El flujo que se ve: el de repuestos (`?flujo=repuestos`) o, sin la clave, el de logística.
  repuestos: boolean
  // Lo único de la URL que se conserva al cambiar de flujo: la vista del editor. La fase, la sección y el panel son del otro.
  vista: string | undefined
  puedeGestionar: boolean
}

// Lo de arriba de las fases de un origen: el selector «Logística | Repuestos» y, al lado (abajo en el celular), qué es ese flujo: en Repuestos, el interruptor
// «Usa repuestos». Ese lugar mide lo mismo en los dos: cambiar de flujo no mueve el editor.
export function QueFlujo({ origen, repuestos, vista, puedeGestionar }: Props) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
      <SelectorDeFlujo origenId={origen.id} repuestos={repuestos} vista={vista} />
      <div className="flex min-h-16 flex-col justify-center md:min-h-11">
        {repuestos ? (
          <UsaRepuestosDelOrigen origen={origen} puedeGestionar={puedeGestionar} />
        ) : (
          <p className="text-(length:--text-sm) text-(--color-ink-faint)">
            Las fases por las que pasa cada vehículo de este origen.
          </p>
        )}
      </div>
    </div>
  )
}

// Enlaces y no botones: el flujo es `?flujo=`, así recargar, compartir y «atrás» llevan al mismo.
function SelectorDeFlujo({
  origenId,
  repuestos,
  vista,
}: Pick<Props, 'repuestos' | 'vista'> & { origenId: string }) {
  const consulta: Record<string, string> = vista === undefined ? {} : { vista }
  const flujos = [
    {
      etiqueta: 'Logística',
      href: rutaDeParteDelOrigen(origenId, 'fases', consulta),
      elegido: !repuestos,
    },
    {
      etiqueta: 'Repuestos',
      href: rutaDelFlujoDeRepuestos(origenId, consulta),
      elegido: repuestos,
    },
  ]
  return (
    <nav aria-label="Flujo" className="flex shrink-0 flex-wrap gap-2">
      {flujos.map(({ etiqueta, href, elegido }) => (
        <Link
          key={etiqueta}
          href={href}
          aria-current={elegido ? 'page' : undefined}
          className={buttonVariants({
            variant: elegido ? 'secondary' : 'ghost',
            className: 'h-11 md:h-9',
          })}
        >
          {etiqueta}
        </Link>
      ))}
    </nav>
  )
}

// Los proyectos abiertos (lo que se confirma al apagar) sólo los cuenta quien gestiona los orígenes.
async function UsaRepuestosDelOrigen({
  origen,
  puedeGestionar,
}: Pick<Props, 'origen' | 'puedeGestionar'>) {
  const abiertos = puedeGestionar
    ? datosO(await contarProyectosDeRepuestosAbiertos(origen.id))
    : null
  const { id, nombre, usaRepuestos, actualizadoEn } = origen
  return <UsaRepuestos origen={{ id, nombre, usaRepuestos, actualizadoEn }} abiertos={abiertos} />
}
