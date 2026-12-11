import type { ReactNode } from 'react'

// El alto de la cabecera de la cadena, el mismo mientras carga: el rótulo chico y gris «Cadena» y, a su derecha desde `md` (debajo en el celular), «Dónde está».
export const CAJA_DE_LA_CABECERA =
  'flex min-w-0 flex-col gap-2 md:min-h-9 md:flex-row md:items-center md:justify-between md:gap-3'

export const CAJA_DEL_BUSCADOR = 'min-w-0 md:w-[28rem]'

// La cabecera de la cadena en `/logistica`. Sin `children` (el Modo Live), sólo el título.
export function CabeceraDeLaCadena({ children }: { children?: ReactNode }) {
  return (
    <div className={CAJA_DE_LA_CABECERA}>
      <div className="flex min-h-7 items-center">
        <h2 className="text-(length:--text-sm) font-medium text-(--color-ink-soft)">Cadena</h2>
      </div>
      {children === undefined ? null : <div className={CAJA_DEL_BUSCADOR}>{children}</div>}
    </div>
  )
}
