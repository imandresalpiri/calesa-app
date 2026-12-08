'use client'

import {
  DatabaseIcon,
  ImageIcon,
  SquareDashedIcon,
  TypeIcon,
  UserRoundIcon,
  type LucideIcon,
} from 'lucide-react'
import {
  NOMBRES_DEL_TIPO,
  type TipoDeContenido,
} from '../../../../../entities/plantilla/edicion/lo-elegido'

const OPCIONES: readonly { valor: TipoDeContenido; Icono: LucideIcon }[] = [
  { valor: 'texto', Icono: TypeIcon },
  { valor: 'dato', Icono: DatabaseIcon },
  { valor: 'logo', Icono: ImageIcon },
  { valor: 'foto_del_asesor', Icono: UserRoundIcon },
  { valor: 'vacio', Icono: SquareDashedIcon },
]

// «Contenido»: una opción grande por tipo, con su icono (`radiogroup`). En una fila las cinco; con el texto agrandado, de a dos: el ancho mínimo de cada una crece
// con la letra (`1rem - 16px`), porque el cajón también crece y una consulta de contenedor no lo notaría. Nulo: lo elegido muestra cosas distintas, ninguna marcada.
export function OpcionesDeContenido({
  valor,
  alElegir,
}: {
  valor: TipoDeContenido | null
  alElegir: (valor: TipoDeContenido) => void
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Contenido"
      className="grid min-w-0 grid-cols-[repeat(auto-fill,minmax(min(calc(50%_-_0.25rem),max(3.75rem,calc((1rem_-_16px)*1000))),1fr))] gap-2"
    >
      {OPCIONES.map(({ valor: opcion, Icono }) => (
        <button
          key={opcion}
          type="button"
          role="radio"
          aria-checked={valor === opcion}
          onClick={() => {
            alElegir(opcion)
          }}
          className="flex min-h-18 min-w-0 flex-col items-center justify-center gap-1 rounded-(--radius-md) border border-(--color-line) p-1 text-center text-(length:--text-xs) leading-tight [overflow-wrap:anywhere] outline-none hover:bg-(--color-surface-2) focus-visible:shadow-(--shadow-focus) disabled:opacity-50 aria-checked:border-(--color-primario) aria-checked:bg-(--color-primario-soft) aria-checked:font-medium"
        >
          <Icono className="size-6 shrink-0" aria-hidden />
          {NOMBRES_DEL_TIPO[opcion]}
        </button>
      ))}
    </div>
  )
}
