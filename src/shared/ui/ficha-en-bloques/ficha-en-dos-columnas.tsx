'use client'

import { useRef, type ReactNode } from 'react'
import { PistaVerticalDeDesborde } from '../pista-de-desborde'
import { useDesbordeVertical } from '../use-desborde'
import {
  ALTO_DE_LA_FICHA,
  ALTO_DEL_INDICE,
  ATRIBUTO_DE_COLUMNA,
  ATRIBUTO_DE_LA_FICHA,
  COLUMNAS_SEGUN_EL_LADO,
  type LadoDelLateral,
} from './estilos'
import { usePosicionDeLasColumnas } from './use-posicion-de-las-columnas'

type Props = {
  // La franja de arriba, a todo el ancho y sin desplazarse (quién es y su menú); las dos columnas van debajo.
  cabecera?: ReactNode
  // Lo que va arriba de las dos columnas, a lo ancho (volver, avisos).
  antes?: ReactNode
  // La columna lateral: la tarjeta con lo que identifica a quien se mira. En escritorio se desplaza sola si no cabe.
  lateral: ReactNode
  // De qué lado va el lateral en dos columnas (la ficha del vehículo, a la izquierda y angosto; la del lead, a la derecha y con los bloques
  // más anchos). En una sola columna va siempre arriba.
  ladoDelLateral?: LadoDelLateral
  // El nombre de la columna lateral cuando se desplaza sola y recibe el foco del teclado.
  etiquetaDelLateral: string
  // El índice de los bloques (`<IndiceDeBloques>`): arriba de la columna principal, fijo mientras sus bloques se desplazan.
  indice: ReactNode
  // El nombre de la columna principal cuando se desplaza sola y recibe el foco del teclado.
  etiquetaDeLosBloques?: string
  // Los bloques de la columna principal, en el orden del índice.
  children: ReactNode
}

// El corte lo decide el contenedor, no la pantalla (`@container/ficha`): desde 56 rem, dos columnas (su reparto según el lado del lateral:
// `COLUMNAS_SEGUN_EL_LADO`), cada una con su fila de alto fijo (`minmax(0, 1fr)`: el contenido no la estira); por debajo (y con el texto al
// 200 %, porque los rem crecen), una sola, el lateral primero, con el desplazamiento de la página. En rem y con `minmax(0, …)`: nunca
// ensancha la página.
const COLUMNAS =
  'grid grid-cols-[minmax(0,1fr)] gap-4 @[56rem]/ficha:min-h-0 @[56rem]/ficha:grid-rows-[minmax(0,1fr)] @[56rem]/ficha:gap-6'

// Una columna que en escritorio se desplaza por dentro: si lo que lleva no cabe, su propio desplazamiento (si no, su final quedaría
// inalcanzable), su pista y el foco del teclado, y sólo entonces. Va `relative`: lo absoluto de adentro (el texto sólo para lectores de
// pantalla) queda dentro de la columna; si no, su posición suelta alargaría la página.
function Desplazable({
  etiqueta,
  columna,
  fondo,
  cajaClase,
  envoltorioClase,
  children,
}: {
  etiqueta: string
  columna: 'lateral' | 'principal'
  fondo: 'tarjeta' | 'pagina'
  cajaClase: string
  envoltorioClase: string
  children: ReactNode
}) {
  const caja = useRef<HTMLDivElement>(null)
  const desborde = useDesbordeVertical(caja)
  const desplazable = desborde.arriba || desborde.abajo
  return (
    <div className={envoltorioClase}>
      <div
        ref={caja}
        {...{ [ATRIBUTO_DE_COLUMNA]: columna }}
        {...(desplazable ? { tabIndex: 0, role: 'region', 'aria-label': etiqueta } : {})}
        className={cajaClase}
      >
        {children}
      </div>
      <PistaVerticalDeDesborde {...desborde} fondo={fondo} />
    </div>
  )
}

// El lateral: la tarjeta con lo que identifica, del alto de su contenido y, si no cabe en el de la ficha, con su desplazamiento.
function Lateral({
  children,
  etiqueta,
  colocacion,
}: {
  children: ReactNode
  etiqueta: string
  colocacion: string
}) {
  return (
    <Desplazable
      etiqueta={etiqueta}
      columna="lateral"
      fondo="tarjeta"
      envoltorioClase={`relative flex min-w-0 flex-col @[56rem]/ficha:max-h-full @[56rem]/ficha:self-start ${colocacion}`}
      cajaClase="relative grid min-w-0 content-start gap-5 rounded-(--radius-card) border border-(--color-line) bg-(--color-surface) p-4 @[56rem]/ficha:min-h-0 @[56rem]/ficha:overflow-y-auto"
    >
      {children}
    </Desplazable>
  )
}

// La columna principal: el índice arriba, quieto, y debajo los bloques con su desplazamiento. El margen de 0,25 rem a los lados deja ver el aro de foco de
// lo que toca el borde (el desplazamiento lo recortaría) sin mover el texto.
function Principal({
  indice,
  etiqueta,
  colocacion,
  children,
}: {
  indice: ReactNode
  etiqueta: string
  colocacion: string
  children: ReactNode
}) {
  return (
    <div
      className={`grid min-w-0 content-start gap-8 @[56rem]/ficha:h-full @[56rem]/ficha:min-h-0 @[56rem]/ficha:grid-rows-[auto_minmax(0,1fr)] @[56rem]/ficha:gap-0 ${colocacion}`}
    >
      {indice}
      <Desplazable
        etiqueta={etiqueta}
        columna="principal"
        fondo="pagina"
        envoltorioClase="relative min-w-0 @[56rem]/ficha:min-h-0"
        cajaClase="relative grid min-w-0 content-start gap-8 @[56rem]/ficha:h-full @[56rem]/ficha:-mx-1 @[56rem]/ficha:overflow-y-auto @[56rem]/ficha:px-1 @[56rem]/ficha:pt-8 @[56rem]/ficha:pb-4"
      >
        {children}
      </Desplazable>
    </div>
  )
}

// Una ficha en dos columnas: la página no se desplaza, cada columna lo hace por dentro. De un lado, lo que identifica a quien se mira (el
// lateral); del otro, el índice fijo arriba y todos los bloques a la vista, sin pestañas ni acordeones. En el celular, una columna en el
// mismo orden (el lateral, el índice y los bloques) con el desplazamiento de la página.
export function FichaEnDosColumnas({
  cabecera,
  antes,
  lateral,
  ladoDelLateral = 'izquierda',
  etiquetaDelLateral,
  indice,
  etiquetaDeLosBloques = 'Bloques de la ficha',
  children,
}: Props) {
  const lado = COLUMNAS_SEGUN_EL_LADO[ladoDelLateral]
  const raiz = useRef<HTMLDivElement>(null)
  usePosicionDeLasColumnas(raiz)
  return (
    <div
      ref={raiz}
      {...{ [ATRIBUTO_DE_LA_FICHA]: '' }}
      className={`@container/ficha ${ALTO_DEL_INDICE}`}
    >
      <div
        className={`grid gap-4 ${ALTO_DE_LA_FICHA} ${antes || cabecera ? '@[56rem]/ficha:grid-rows-[auto_minmax(0,1fr)]' : '@[56rem]/ficha:grid-rows-[minmax(0,1fr)]'}`}
      >
        {antes || cabecera ? (
          <div className="grid gap-4">
            {antes}
            {cabecera}
          </div>
        ) : null}
        <div className={`${COLUMNAS} ${lado.grilla}`}>
          <Lateral etiqueta={etiquetaDelLateral} colocacion={lado.lateral}>
            {lateral}
          </Lateral>
          <Principal indice={indice} etiqueta={etiquetaDeLosBloques} colocacion={lado.principal}>
            {children}
          </Principal>
        </div>
      </div>
    </div>
  )
}
