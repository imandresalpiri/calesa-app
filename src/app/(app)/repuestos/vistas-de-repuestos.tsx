import Link from 'next/link'
import { rutaDelOrigen, type VistaDeRepuestos } from '@/modules/repuestos'
import { buttonVariants } from '@/shared/ui/button'
import type { GrupoDeVistaYOpciones } from '@/shared/ui/filtros'

const VISTAS = [
  { clave: 'proyectos', etiqueta: 'Proyectos' },
  { clave: 'cadena', etiqueta: 'Cadena' },
  { clave: 'stock', etiqueta: 'Stock' },
] as const

// «Proyectos», «Cadena» (8.13-3) y «Stock» de `/repuestos` (8.10-3, D3): enlaces (la vista es `?vista=`) y no pestañas, así recargar y compartir llevan a la misma lista. Cambiar de vista
// conserva el origen y no los filtros ni la página: no son los mismos. Van en «Vista y opciones» › «Qué ver» (`grupoDeVista`); el clic en uno cierra el panel.
function VistasDeRepuestos({ vista, origen }: { vista: VistaDeRepuestos; origen: string }) {
  return (
    <nav aria-label="Qué ver" className="flex flex-wrap gap-2">
      {VISTAS.map((cada) => (
        <Link
          key={cada.clave}
          href={rutaDelOrigen(origen, cada.clave)}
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

// El grupo «Qué ver» de «Vista y opciones», con la vista de ahora en el botón. `origen`: el `?origen=` de la pestaña elegida.
export function grupoDeVista(vista: VistaDeRepuestos, origen: string): GrupoDeVistaYOpciones {
  return {
    clave: 'vista',
    titulo: 'Qué ver',
    contenido: <VistasDeRepuestos vista={vista} origen={origen} />,
    resumen: VISTAS.find((cada) => cada.clave === vista)?.etiqueta ?? '',
  }
}
