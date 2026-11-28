'use client'

import { ChevronDownIcon, ExternalLinkIcon } from 'lucide-react'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'
import {
  claveDeLaEleccion,
  ETIQUETA_DE_CREAR,
  ETIQUETA_DE_VER_MAS,
  type Eleccion,
  type OpcionDelSelector,
} from '../../../../entities/tarjeta/compartir/lo-que-se-muestra'

type Props<E extends Eleccion> = {
  // «Imagen» o «PDF»: el nombre del selector («Imagen: Promo de enero»).
  nombre: string
  opciones: readonly OpcionDelSelector[]
  // Nula mientras llega lo de artes (no se sabe la por defecto).
  elegida: E | null
  etiqueta: string
  alElegir: (eleccion: E) => void
  // Enlaces a Artes, en otra pestaña (el panel sigue abierto): «Crear una nueva» y «Ver más en Artes».
  crear: string | null
  verMas: string | null
}

const RENGLON = 'min-h-11 md:min-h-8'

function EnlaceAArtes({ href, etiqueta }: { href: string; etiqueta: string }) {
  return (
    <DropdownMenuItem className={RENGLON} render={<a href={href} target="_blank" rel="noopener" />}>
      {etiqueta}
      <ExternalLinkIcon aria-hidden className="ml-auto" />
    </DropdownMenuItem>
  )
}

// Lo que se muestra en la vista de imagen o de PDF: las plantillas de arte del origen (por su nombre: llegan sin miniaturas), las fijas (la
// tarjeta, las fotos o el PDF de la cotización) y los enlaces a Artes. Elegir cierra el menú (`closeOnClick`: el de un radio no lo hace solo),
// no cierra el panel ni cambia el tamaño del área por saltos: la caja toma la proporción de lo nuevo una sola vez.
export function SelectorDeLoQueSeMuestra<E extends Eleccion>({
  nombre,
  opciones,
  elegida,
  etiqueta,
  alElegir,
  crear,
  verMas,
}: Props<E>) {
  const actual = elegida === null ? null : claveDeLaEleccion(elegida)
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        disabled={elegida === null}
        aria-label={`${nombre}: ${etiqueta}`}
        data-selector-de-compartir=""
        className="inline-flex min-h-11 min-w-0 items-center gap-1.5 rounded-(--radius-md) border border-(--color-line) px-3 text-(length:--text-sm) font-medium outline-none hover:bg-(--color-surface-3) focus-visible:shadow-(--shadow-focus) disabled:opacity-60 md:min-h-9"
      >
        <span className="truncate">{etiqueta}</span>
        <ChevronDownIcon aria-hidden className="size-4 shrink-0" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-72 max-w-(--available-width)">
        <DropdownMenuRadioGroup
          value={actual}
          onValueChange={(valor) => {
            const opcion = opciones.find((o) => o.clave === valor)
            if (opcion !== undefined && opcion.clave !== actual) alElegir(opcion.eleccion as E)
          }}
        >
          {opciones.map((opcion) => (
            <DropdownMenuRadioItem
              key={opcion.clave}
              value={opcion.clave}
              closeOnClick
              className={RENGLON}
            >
              <span className="truncate">{opcion.etiqueta}</span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
        {crear === null && verMas === null ? null : <DropdownMenuSeparator />}
        {verMas === null ? null : <EnlaceAArtes href={verMas} etiqueta={ETIQUETA_DE_VER_MAS} />}
        {crear === null ? null : <EnlaceAArtes href={crear} etiqueta={ETIQUETA_DE_CREAR} />}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
