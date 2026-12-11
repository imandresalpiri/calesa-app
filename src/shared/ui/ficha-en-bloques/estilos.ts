// El título de todo bloque de una ficha en bloques (el `h2` que el índice enfoca al saltar): la misma clase en todos, los que dibuja
// el marco (`conTitulo`) y los que trae el bloque.
export const TITULO_DE_BLOQUE = 'text-(length:--text-base) font-semibold text-(--color-ink)'

// La tarjeta de una ficha en bloques: la columna lateral y, en la ficha del lead, la franja de arriba y cada bloque (la tarjeta es el bloque:
// nunca una dentro de otra). La comparten la ficha y su esqueleto.
export const TARJETA_DE_FICHA =
  'rounded-(--radius-card) border border-(--color-line) bg-(--color-surface) p-4'

// La forma de la franja de la ficha del lead, compartida con su esqueleto (miden lo mismo): dos líneas (arriba, chico, el tipo, el número y
// el origen; abajo, el nombre) y los botones a su derecha. Angosta (el celular) los botones suben junto a la línea de arriba y el nombre va a
// todo el ancho; con menos de 18 rem (el texto muy grande) cada cosa tiene su fila, los botones primero.
export const FRANJA_DE_FICHA = `@container/franja min-w-0 ${TARJETA_DE_FICHA}`
export const GRILLA_DE_LA_FRANJA =
  'grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1'
export const LINEAS_DE_LA_FRANJA = 'grid min-w-0 gap-1 @max-[28rem]/franja:contents'
export const LINEA_DE_ARRIBA_DE_LA_FRANJA =
  'flex min-h-6 min-w-0 items-center @max-[28rem]/franja:col-start-1 @max-[28rem]/franja:row-start-1 @max-[18rem]/franja:col-span-full @max-[18rem]/franja:row-start-2'
export const NOMBRE_EN_LA_FRANJA = 'min-h-8 min-w-0 leading-8 @max-[28rem]/franja:col-span-full'
export const BOTONES_DE_LA_FRANJA =
  '-mr-2 flex items-center justify-self-end @max-[28rem]/franja:col-start-2 @max-[28rem]/franja:row-start-1 @max-[18rem]/franja:col-span-full @max-[18rem]/franja:row-start-1'

// El alto mínimo de un bloque en tarjeta: vacío, con contenido, cargando o con error. Con `h-max`: sin él, en la columna que se desplaza
// sola la grilla encoge cada fila a ese mínimo y los bloques se enciman.
export const ALTO_MINIMO_DE_BLOQUE = 'h-max min-h-44'

// La fila del `h2` de un bloque con lupa (`<LupaDelBloque>`): el campo abierto se sobrepone a ella (`absolute inset-0`) y el `h2` queda
// invisible pero presente (nombra la región y lo enfoca el índice). Una clase literal, para que Tailwind la vea.
export const FILA_CON_LUPA =
  'relative flex min-w-0 items-center gap-1 [&:has(>[data-lupa-abierta])>h2]:invisible [&:has(>[data-lupa-abierta])>[data-contador-de-bloque]]:invisible'

// El alto del índice pegajoso, en rem (con el texto al 200 % crece con él): lo usan la barra, el margen con el que un bloque queda bajo
// ella al saltar (`scroll-mt`) y la línea que decide qué bloque está a la vista.
export const ALTO_DEL_INDICE = '[--alto-del-indice:2.75rem] md:[--alto-del-indice:2.25rem]'

// Lo que el marco pone en cada bloque y en su raíz: el índice los busca por estos atributos.
export const ATRIBUTO_DE_BLOQUE = 'data-bloque-de-ficha'
export const ATRIBUTO_DE_LA_FICHA = 'data-ficha-en-bloques'

// El aviso de que se saltó a un bloque a propósito (el índice, un enlace, la llegada por la URL): el índice lo marca aunque la página
// no pueda bajar tanto como para que su borde llegue a la línea.
export const EVENTO_DE_SALTO = 'ficha:salto-a-un-bloque'

// Las columnas que se desplazan por dentro cuando la ficha va en dos (desde 56 rem de contenedor): cada una lleva este atributo con su
// nombre. Los hooks las buscan por él (qué bloque está a la vista, dónde quedó cada una al volver).
export const ATRIBUTO_DE_COLUMNA = 'data-columna-de-ficha'
export type ColumnaDeFicha = 'lateral' | 'principal'

// El alto de la ficha en dos columnas: la ventana menos la barra superior (`--topbar`) y el relleno de `<main>` (5 rem: 1,5 arriba y 3,5
// abajo, que deja sitio a los botones flotantes), para que la página no se desplace y lo haga cada columna por dentro. Con menos de 28 rem de alto (una ventana muy baja, o avisos
// altos arriba) la página vuelve a desplazarse: las columnas no se aplastan. Por debajo de 56 rem de contenedor (el celular, el texto al 200 %),
// alto natural. Una clase literal, para que Tailwind la vea; la comparten la ficha y su esqueleto.
export const ALTO_DE_LA_FICHA =
  '@[56rem]/ficha:h-[calc(100dvh-var(--topbar)-5rem)] @[56rem]/ficha:min-h-[28rem]'

// De qué lado va la columna lateral (la que identifica) y cómo se reparte el ancho, desde 56 rem de contenedor. `izquierda` (la ficha del
// vehículo): el lateral hasta 24 rem y los bloques con el resto. `derecha` (la del lead): los bloques a la izquierda con 3/5 y el lateral a
// la derecha con 2/5 (nunca menos de 20 rem). El DOM no cambia (el lateral va primero: es lo que se lee antes en una sola columna y con
// el lector de pantalla): en dos columnas lo coloca la grilla. Clases literales, para que Tailwind las vea; las comparten la ficha y su
// esqueleto. Cada fila ocupa el alto fijo de la ficha (`minmax(0, 1fr)`: el contenido no la estira).
export type LadoDelLateral = 'izquierda' | 'derecha'
export const COLUMNAS_SEGUN_EL_LADO: Record<
  LadoDelLateral,
  { grilla: string; lateral: string; principal: string }
> = {
  izquierda: {
    grilla: '@[56rem]/ficha:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]',
    lateral: '',
    principal: '',
  },
  derecha: {
    grilla: '@[56rem]/ficha:grid-cols-[minmax(0,3fr)_minmax(20rem,2fr)]',
    lateral: '@[56rem]/ficha:col-start-2 @[56rem]/ficha:row-start-1',
    principal: '@[56rem]/ficha:col-start-1 @[56rem]/ficha:row-start-1',
  },
}
