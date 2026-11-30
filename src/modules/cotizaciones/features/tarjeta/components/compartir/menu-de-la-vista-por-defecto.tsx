'use client'

import { SettingsIcon } from 'lucide-react'
import { esVistaDeCompartir } from '@/shared/lib/vista-de-compartir'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'
import {
  LO_DE_LA_EMPRESA,
  opcionesDeLaVistaPorDefecto,
  type OpcionDeLaVistaPorDefecto,
  type VistaPorDefecto,
} from '../../../../entities/tarjeta/compartir/vistas'

// El estilo de los botones del interruptor de vistas, al lado del que va.
const BOTON =
  'grid size-[44px] shrink-0 place-items-center rounded-(--radius-md) border border-(--color-line) text-(--color-ink-soft) outline-none transition hover:bg-(--color-surface-3) focus-visible:shadow-(--shadow-focus) disabled:pointer-events-none disabled:opacity-50 md:size-9'
const RENGLON = 'min-h-11 md:min-h-8'

const esOpcion = (valor: unknown): valor is OpcionDeLaVistaPorDefecto =>
  esVistaDeCompartir(valor) || valor === LO_DE_LA_EMPRESA

type Props = {
  // Nulo mientras no se leyó (o si la lectura falló): la tuerca queda apagada en su lugar.
  porDefecto: VistaPorDefecto | null
  alElegir: (opcion: OpcionDeLaVistaPorDefecto) => void
}

// La tuerca de «Compartir la cotización», junto al interruptor: «Abrir siempre en» Imagen · Texto · PDF · Lo de la empresa (docs/GLOSARIO.md ›
// «Vista por defecto de compartir»). Elegir cambia la vista a la vista y guarda la preferencia de quien mira.
export function MenuDeLaVistaPorDefecto({ porDefecto, alElegir }: Props) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Vista al abrir"
        title="En qué vista se abre"
        disabled={porDefecto === null}
        className={BOTON}
      >
        <SettingsIcon aria-hidden className="size-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60 max-w-(--available-width)">
        {porDefecto === null ? null : (
          <DropdownMenuGroup>
            <DropdownMenuLabel>Abrir siempre en</DropdownMenuLabel>
            <DropdownMenuRadioGroup
              value={porDefecto.deLaPersona ?? LO_DE_LA_EMPRESA}
              onValueChange={(valor: unknown) => {
                if (esOpcion(valor)) alElegir(valor)
              }}
            >
              {opcionesDeLaVistaPorDefecto(porDefecto.deLaEmpresa).map((opcion) => (
                <DropdownMenuRadioItem key={opcion.valor} value={opcion.valor} className={RENGLON}>
                  {opcion.etiqueta}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuGroup>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
