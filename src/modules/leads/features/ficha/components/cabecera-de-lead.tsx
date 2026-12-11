import type { ReactNode } from 'react'
import type { NumerosDeLead } from '@/shared/lib/numeros-de-lead'
import {
  BOTONES_DE_LA_FRANJA,
  FRANJA_DE_FICHA,
  GRILLA_DE_LA_FRANJA,
  LINEA_DE_ARRIBA_DE_LA_FRANJA,
  LINEAS_DE_LA_FRANJA,
  NOMBRE_EN_LA_FRANJA,
} from '@/shared/ui/ficha-en-bloques/estilos'
import { EsquinaDeAcciones } from '@/shared/ui/lista'
import { NumeroPropioDeLead } from '@/shared/ui/numero-de-lead'
import type { TipoDeLeadEnCatalogo } from '../../../entities/catalogos'
import { BadgeDeTipo } from '../../listado/components/badge-de-tipo'
import { OrigenDelLead } from '../../listado/components/origen-del-lead'
import { BotonFavorito, BotonTachar } from '../../marcas/components/botones-de-marcas'
import type { Marcas } from '../../marcas/hooks/use-marcas'

type Props = {
  nombre: string
  numeros: NumerosDeLead
  // El tipo y el origen de este lead, también apagados.
  tipo: TipoDeLeadEnCatalogo | null
  origen: { nombre: string; activo: boolean; icono: string | null } | null
  // Las marcas de quien mira: favorito y tachar. Sin ellas (la ficha por trabajo, de sólo lectura), no hay botones.
  marcas?: Marcas
  // El «⋯» del lead (con «Cotizar lead» y «Editar lead»), a la derecha de las marcas.
  menu?: ReactNode
}

// La franja de arriba de la ficha, una tarjeta a todo el ancho y sin desplazarse. A la izquierda, dos líneas: arriba y chico, el tipo del
// lead, su número propio («N.º 12», o «N.º 12 · Berta» si es de otra persona) y su origen (lo que no hay o no se ve no se dibuja); abajo, el
// nombre. A la derecha, centrados en el alto, favorito, tachar y el «⋯»; marcar no cambia el nombre. En dos columnas cada línea es una sola y
// el nombre largo se corta con elipsis (y `title`); en una (el celular, el 200 %) la de arriba baja a otro renglón y el nombre va hasta dos;
// dónde quedan los botones cuando no caben al lado lo dice la forma de la franja (`ficha-en-bloques/estilos.ts`). El dueño, el número global y
// el alta van en «Información del lead» (el ⓘ de «Datos»); la cartera entera, en «Quién lo tiene».
export function CabeceraDeLead({ nombre, numeros, tipo, origen, marcas, menu }: Props) {
  return (
    <header className={FRANJA_DE_FICHA}>
      <div className={GRILLA_DE_LA_FRANJA}>
        <div className={LINEAS_DE_LA_FRANJA}>
          <div
            data-linea-de-arriba=""
            className={`${LINEA_DE_ARRIBA_DE_LA_FRANJA} flex-wrap gap-x-2 gap-y-1 text-(length:--text-sm) text-(--color-ink-soft) @[56rem]/ficha:flex-nowrap`}
          >
            <BadgeDeTipo
              tipo={tipo}
              className="h-6 border-transparent bg-(--color-surface-3) text-(--color-ink) @[56rem]/ficha:max-w-[40%]"
            />
            <NumeroPropioDeLead numeros={numeros} />
            {origen ? (
              <OrigenDelLead
                nombre={origen.nombre}
                icono={origen.icono}
                activo={origen.activo}
                className="h-6 rounded-(--radius-pill) border border-(--color-line-strong) px-2 text-(length:--text-xs) font-medium text-(--color-ink)"
              />
            ) : null}
          </div>
          <h1
            title={nombre}
            className={`line-clamp-2 text-(length:--text-2xl) font-bold break-words text-(--color-ink) @[56rem]/ficha:block @[56rem]/ficha:truncate ${NOMBRE_EN_LA_FRANJA}`}
          >
            {nombre}
          </h1>
        </div>
        {marcas || menu ? (
          <div className={BOTONES_DE_LA_FRANJA}>
            {marcas ? (
              <>
                <BotonFavorito marcas={marcas} etiqueta="Marcar como favorito" />
                <BotonTachar marcas={marcas} etiqueta="Tachar este lead" />
              </>
            ) : null}
            {menu ? <EsquinaDeAcciones className="p-0">{menu}</EsquinaDeAcciones> : null}
          </div>
        ) : null}
      </div>
    </header>
  )
}
