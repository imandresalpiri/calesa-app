import type { ReactNode } from 'react'
import { TARJETA_DE_FICHA } from '@/shared/ui/ficha-en-bloques/estilos'
import { EsquinaDeAcciones } from '@/shared/ui/lista'
import { NumeroPropioDeLead } from '@/shared/ui/numero-de-lead'
import type { LeadDeFicha } from '../../../entities/ficha'

type Props = {
  ficha: LeadDeFicha
  // El «⋯» del lead (con «Cotizar lead» y «Editar lead»): arriba a la derecha, en la fila del nombre.
  menu?: ReactNode
}

// La franja de arriba de la ficha, una tarjeta a todo el ancho y sin desplazarse: el nombre del lead con el «⋯» a la derecha (siempre a la vista) y
// su número propio («N.º 12», o «N.º 12 · Berta» si es de otra persona; sin propio, ninguno). En dos columnas el nombre largo se corta con
// elipsis (y `title`); en una (o al 200 %) pasa a varias líneas sin tapar el «⋯». Las marcas de quien mira van en la columna de los datos. El dueño, el número global y el alta van en «Información del lead» (el ⓘ de «Datos»);
// la cartera entera, en «Quién lo tiene».
export function CabeceraDeLead({ ficha, menu }: Props) {
  return (
    <header className={`grid min-w-0 grid-cols-[minmax(0,1fr)] gap-2 ${TARJETA_DE_FICHA}`}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
        <h1
          title={ficha.nombre}
          className="pt-1.5 text-(length:--text-xl) font-semibold break-words text-(--color-ink) @[56rem]/ficha:truncate"
        >
          {ficha.nombre}
        </h1>
        {menu ? <EsquinaDeAcciones className="-mt-1 -mr-2">{menu}</EsquinaDeAcciones> : null}
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-(length:--text-sm) text-(--color-ink-soft) empty:hidden">
        <NumeroPropioDeLead numeros={ficha.numeros} />
      </div>
    </header>
  )
}
