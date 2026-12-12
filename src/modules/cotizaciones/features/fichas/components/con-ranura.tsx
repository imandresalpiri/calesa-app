import type { ReactNode } from 'react'

type Props = {
  // La tarjeta destacada (o su esqueleto).
  ranura: ReactNode
  // Bajo la ranura (el lead: «+N finales»).
  debajo?: ReactNode
  // La fila de las demás; sin ninguna, nada.
  children?: ReactNode
}

// La ranura fija de la fila de tarjetas (`docs/GLOSARIO.md` › «Cotización destacada»): con ancho, a la izquierda de la fila y sin deslizarse con ella, de su mismo alto; sin
// ancho (celular, texto al 200 %), arriba y con la fila debajo. Su tarjeta mide lo mismo que las de la fila (17 rem, o lo que quepa) en cualquier ancho: arriba no se estira a
// lo ancho del bloque (la imagen crecería con la ventana y la tarjeta con ella). Lo decide el ancho del bloque (`@container`, en rem), no el de la ventana.
export function ConRanura({ ranura, debajo, children }: Props) {
  return (
    <div className="@container min-w-0">
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] @xl:grid-cols-[17rem_minmax(0,1fr)] @xl:gap-x-3">
        <div
          data-ranura-de-la-destacada=""
          className="w-68 max-w-full min-w-0 pb-3 @xl:row-start-1"
        >
          {ranura}
        </div>
        {debajo ? (
          <div className="min-w-0 pb-3 @xl:col-start-1 @xl:row-start-2">{debajo}</div>
        ) : null}
        {children ? (
          <div className="min-w-0 @xl:col-start-2 @xl:row-start-1">{children}</div>
        ) : null}
      </div>
    </div>
  )
}
