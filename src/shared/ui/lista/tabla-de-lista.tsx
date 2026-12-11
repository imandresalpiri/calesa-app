'use client'

import { createContext, use, useRef, type ComponentProps, type ReactNode } from 'react'
import { cn } from 'cn'
import { Table, TableCell, TableHead } from '../table'
import { CABECERA_PEGADA, LINEA_DE_LA_CABECERA } from './debajo-de-la-barra.estilos'
import { FueraDelListado, useEnElListado } from './lista-con-pie'
import { useCabeceraPegajosa } from './use-cabecera-pegajosa'

// Si esta tabla es la de un listado con filtros (lo que lleva adentro, otra tabla en una celda, no: `FueraDelListado`).
const TablaDelListado = createContext(false)

// La cabecera pegada es opaca y lleva su línea de abajo (un `box-shadow`: el borde de la fila no viaja con ella), por encima de las filas.
const CABECERA_DEL_LISTADO =
  '[&_thead_th]:bg-(--color-surface) [&_thead_th:not([data-pegada])]:z-20 [&_thead_th:not([data-pegada])]:shadow-[inset_0_-1px_0_var(--color-line)]'

// Cabe a lo ancho: nada la desplaza (con `overflow-hidden` o `auto` la cabecera se pegaría a ese envoltorio y no a la ventana).
const SIN_DESPLAZAR = 'overflow-clip [container-type:normal]'

// No cabe: se desplaza de costado dentro de su tarjeta y la cabecera se corre con la página.
const CABECERA_CORRIDA =
  '[&_thead_th]:[translate:0_var(--cabecera-corrida,0px)] [&_thead_th:not([data-pegada])]:relative'

// La tabla ancha de una lista: tan ancha como lo pidan sus columnas (el nombre nunca se achica para que quepan las demás), se
// desplaza de costado dentro de su tarjeta —nunca la página— y deja a la vista el nombre, pegado a la izquierda, y el «⋯», pegado a la
// derecha: una acción por fila nunca queda fuera de la vista. Las celdas pegadas son opacas, para que lo que pasa por debajo no se
// transparente, y siguen la cebra de la fila (`--color-fila-alterna` en las pares) y toman el color de la fila al pasar el puntero, al estar abierta en el resumen o al tener el foco su botón. La columna
// del «⋯» lleva sombra sólo cuando queda contenido detrás (falta desplazar hacia la derecha): el que se desplaza es un contenedor
// `scroll-state` y la celda lo consulta por CSS (`sombra-de-la-columna-pegada`, `globals.css`: un `::before` con degradado), sin JS ni estado por fila. La consulta
// mira al contenedor `scroll-state` más cercano: otro envoltorio que se desplace no le cambia nada.
// `className` es para lo que la lista necesita de su tarjeta (el equipo la hace `@container` para repartir el ancho que sobra, 5a-17).
//
// En un listado con filtros (`<ListaConPie>`) la cabecera queda pegada debajo de la barra pegajosa mientras la página se desplaza
// (`useCabeceraPegajosa()`); las esquinas (`CabeceraPegada`) quedan encima de todo. `isolate`: los `z-` de adentro no le ganan a la barra.
export function TablaDeLista({
  children,
  className,
  etiqueta,
}: {
  children: ReactNode
  className?: string
  // El nombre accesible de la tabla («Compras del proyecto»).
  etiqueta?: string
}) {
  const enElListado = useEnElListado()
  const tarjeta = useRef<HTMLDivElement>(null)
  const cabe = useCabeceraPegajosa(tarjeta, enElListado)
  return (
    <div
      ref={tarjeta}
      className={cn(
        'overflow-hidden rounded-(--radius-card) border border-(--color-line) bg-(--color-surface)',
        enElListado && ['isolate', LINEA_DE_LA_CABECERA],
        cabe && 'overflow-clip',
        className,
      )}
    >
      <Table
        aria-label={etiqueta}
        className={cn(
          'w-max min-w-full',
          enElListado && [CABECERA_DEL_LISTADO, cabe ? CABECERA_PEGADA : CABECERA_CORRIDA],
        )}
        contenedor={cn('[container-type:scroll-state]', cabe && SIN_DESPLAZAR)}
      >
        <TablaDelListado value={enElListado}>
          <FueraDelListado>{children}</FueraDelListado>
        </TablaDelListado>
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

// En la cabecera pegada de un listado, la esquina queda encima de las demás celdas de la cabecera y lleva su línea lateral y la de abajo.
const ESQUINA_DEL_LISTADO: Record<Lado, string> = {
  nombre: 'z-30 shadow-[inset_-1px_0_0_var(--color-line),inset_0_-1px_0_var(--color-line)]',
  acciones: 'z-30 sombra-de-la-columna-pegada-arriba',
}

export function CabeceraPegada({
  lado,
  className,
  ...props
}: ComponentProps<'th'> & { lado: Lado }) {
  const enElListado = use(TablaDelListado)
  return (
    <TableHead
      data-pegada={lado}
      className={cn(
        lado === 'nombre' && 'pl-3',
        lado === 'acciones' && 'w-12 pr-2',
        PEGADA[lado],
        enElListado && ESQUINA_DEL_LISTADO[lado],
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
