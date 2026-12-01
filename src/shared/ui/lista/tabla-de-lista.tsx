'use client'

import { createContext, use, type ComponentProps, type ReactNode } from 'react'
import { cn } from 'cn'
import { Table, TableCell, TableHead } from '../table'
import { FueraDeLaCaja, useEnLaCaja } from './caja-de-la-lista'

// Si esta tabla está en la caja (lo que lleva adentro, otra tabla en una celda, no: `FueraDeLaCaja`).
const TablaEnLaCaja = createContext(false)

const EN_LA_CAJA = {
  tarjeta: 'caja:overflow-visible caja:rounded-none caja:border-0',
  contenedor: 'caja:overflow-visible caja:[container-type:normal]',
  cabecera:
    'caja:[&_thead_th]:sticky caja:[&_thead_th]:top-0 caja:[&_thead_th]:bg-(--color-surface) caja:[&_thead_th:not([data-pegada])]:z-20 caja:[&_thead_th:not([data-pegada])]:shadow-[inset_0_-1px_0_var(--color-line)]',
}

// La tabla ancha de una lista: tan ancha como lo pidan sus columnas (el nombre nunca se achica para que quepan las demás), se
// desplaza de costado dentro de su tarjeta —nunca la página— y deja a la vista el nombre, pegado a la izquierda, y el «⋯», pegado a la
// derecha: una acción por fila nunca queda fuera de la vista. Las celdas pegadas son opacas, para que lo que pasa por debajo no se
// transparente, y siguen la cebra de la fila (`--color-fila-alterna` en las pares) y toman el color de la fila al pasar el puntero, al estar abierta en el resumen o al tener el foco su botón. La columna
// del «⋯» lleva sombra sólo cuando queda contenido detrás (falta desplazar hacia la derecha): el que se desplaza es un contenedor
// `scroll-state` y la celda lo consulta por CSS (`sombra-de-la-columna-pegada`, `globals.css`: un `::before` con degradado), sin JS ni estado por fila. La consulta
// mira al contenedor `scroll-state` más cercano: otro envoltorio que se desplace no le cambia nada.
// `className` es para lo que la lista necesita de su caja (el equipo la hace `@container` para repartir el ancho que sobra, 5a-17).
//
// Dentro de la caja de la lista (`<CajaDeLaLista>`, sólo con la variante `caja:`) la tabla deja su tarjeta y su desplazamiento: el área de la caja es
// el único que se desplaza, a lo alto y de costado (con otro `overflow` en el medio, la cabecera se pegaría a él y no a la caja), y es el
// contenedor `scroll-state` que consulta la sombra del «⋯». La cabecera queda pegada arriba, opaca y con su línea de abajo (un `box-shadow`: el
// borde de la fila no viaja con una celda pegada); las esquinas (`CabeceraPegada`) quedan encima de todo.
export function TablaDeLista({ children, className }: { children: ReactNode; className?: string }) {
  const enLaCaja = useEnLaCaja()
  return (
    <div
      {...(enLaCaja ? { 'data-tabla-de-lista': '' } : {})}
      className={cn(
        'overflow-hidden rounded-(--radius-card) border border-(--color-line) bg-(--color-surface)',
        enLaCaja && EN_LA_CAJA.tarjeta,
        className,
      )}
    >
      <Table
        className={cn('w-max min-w-full', enLaCaja && EN_LA_CAJA.cabecera)}
        contenedor={cn('[container-type:scroll-state]', enLaCaja && EN_LA_CAJA.contenedor)}
      >
        <TablaEnLaCaja value={enLaCaja}>
          <FueraDeLaCaja>{children}</FueraDeLaCaja>
        </TablaEnLaCaja>
      </Table>
    </div>
  )
}

type Lado = 'nombre' | 'acciones'

const PEGADA: Record<Lado, string> = {
  nombre:
    'sticky left-0 z-10 min-w-64 bg-(--color-surface) group-even:bg-(--color-fila-alterna) shadow-[inset_-1px_0_0_var(--color-line)]',
  acciones:
    'sticky right-0 z-10 bg-(--color-surface) group-even:bg-(--color-fila-alterna) sombra-de-la-columna-pegada',
}

const COLOR_DE_LA_FILA =
  'group-hover:bg-(--color-surface-3) group-data-[state=selected]:bg-(--color-surface-3) group-has-[[data-abre-resumen]:focus-visible]:bg-(--color-surface-3)'

// En la cabecera pegada de la caja, la esquina queda encima de las demás celdas de la cabecera y lleva su línea lateral y la de abajo.
const ESQUINA_EN_LA_CAJA: Record<Lado, string> = {
  nombre:
    'caja:z-30 caja:shadow-[inset_-1px_0_0_var(--color-line),inset_0_-1px_0_var(--color-line)]',
  acciones: 'caja:z-30 caja:sombra-de-la-columna-pegada-arriba',
}

export function CabeceraPegada({
  lado,
  className,
  ...props
}: ComponentProps<'th'> & { lado: Lado }) {
  const enLaCaja = use(TablaEnLaCaja)
  return (
    <TableHead
      data-pegada={lado}
      className={cn(
        lado === 'nombre' && 'pl-3',
        lado === 'acciones' && 'w-12 pr-2',
        PEGADA[lado],
        enLaCaja && ESQUINA_EN_LA_CAJA[lado],
        className,
      )}
      {...props}
    />
  )
}

export function CeldaPegada({ lado, className, ...props }: ComponentProps<'td'> & { lado: Lado }) {
  return (
    <TableCell
      className={cn(
        'py-1',
        lado === 'nombre' ? 'pl-3' : 'pr-2',
        PEGADA[lado],
        COLOR_DE_LA_FILA,
        className,
      )}
      {...props}
    />
  )
}
