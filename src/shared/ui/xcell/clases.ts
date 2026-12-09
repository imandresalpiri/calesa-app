// Las clases de la celda. La entrada que reemplaza al botón del valor lleva su letra (grande o chica) y cubre toda la celda: abrir la edición no mueve
// nada. Los colores salen de `--tono-*` (lo escribe `<EstiloDeTonos>`) y, sin tono, de los tokens neutros.
export const TINTA = 'text-[color:var(--tono-tinta,var(--color-ink))]'

// 44 px EN PX con el dedo (no `size-11`, que es rem y crece con el texto), y compacto sólo con puntero fino desde 768 px.
const BLANCO_TACTIL = 'min-h-[44px] md:pointer-fine:min-h-8'

// La celda: una rejilla de una sola fila y alto fijo. La línea (`--xcell-linea`) mide el valor grande (1,5 veces su letra más el relleno) y nunca menos que
// el blanco táctil: sale de la letra, nunca de un px literal (con la «Letra» grande o el texto al 200 % un alto en px cortaría el valor). El alto depende
// sólo de la letra, del relleno y del puntero; nunca del ancho ni del estado (editar, el aviso, el error, la marca, «Calculado», el candado, ↺): todo va en
// la misma línea. `--xcell-alto` (56 px; 40 en una sección «compacta», 0 con el relleno mínimo) es el mínimo de la raíz y los hijos tienen alto fijo: la
// fila (`--xcell-fila`) cabe el rótulo flotante y la línea de la nota, y la celda mide lo mismo en todo estado. Una sola disposición: «rótulo y nota |
// valor(es) | acciones». Si no entra, primero se corta el rótulo con «…» y después baja la letra de la cifra (`--xcell-tope`); las acciones nunca bajan.
// El relleno lo puede pisar quien la contiene (`--xcell-relleno`, 8 px). Deshabilitada (todos los lados bloqueados), gris con su monto: fondo apagado y
// tinta suave de los tokens (AA en `design/tokens.test.ts`) y el cursor de no permitido. `container-type` crea un contexto de apilamiento: con el foco o el puntero adentro
// sube (`z-10`) para que su globo no quede bajo la celda de abajo. El globo de la raíz (su `::after`) dice el aviso entero cuando la línea no alcanza.
// Todo eso es igual en toda celda y vive en `xcell.css` (una vez por página, no repetido en cada celda): la raíz sólo lleva el grupo de las variantes.
export const RAIZ = 'group/xc'

// Inactiva o bloqueada: el rótulo y el punto apagados, como el rótulo de un campo deshabilitado (un texto de un control inactivo está exento de contraste).
// El valor NO: queda a opacidad 1 con la tinta suave sobre el fondo apagado (AA); una opacidad en toda la celda lo bajaría de 4,5:1.
const APAGADO = 'group-data-[estado~=deshabilitado]/xc:opacity-60'

// El rótulo, la nota y «Calculado» comparten el área de la columna 1 (`data-rotulo`, `data-nota` en `xcell.css`): el rótulo al medio y, cuando hace falta
// lugar, sube y se achica (etiqueta flotante: `transform`, nunca la letra ni el alto) y la línea de la nota queda abajo. El inicio es el de V1 (8 de
// relleno y 8 de `--xcell-sangria`) más el punto de lo sugerido si lo hay (`--xcell-inicio`), como margen y no relleno: si el valor y las acciones no le
// dejan lugar, el rótulo se achica hasta nada (el texto sigue en `title` y en el nombre del grupo) en vez de quedar debajo del valor.

// El rótulo, en 1,3 veces la letra de la hoja (`--xcell-letra-rotulo`) y con el peso heredado. Se corta con «…» y el texto completo va en `title` (y es
// el nombre del grupo para el lector). Flota con una línea de nota: sube a la parte de arriba de la línea y queda en tres cuartos (`--xcell-sube`,
// `--xcell-escala`); con la entrada abierta sube al borde de la celda (`xcell.css`). La transición sólo con movimiento permitido y nunca `transition-all`.
export const ETIQUETA = `self-center truncate leading-[1.25] text-[length:var(--xcell-letra-rotulo,calc(var(--text-sm)*1.3))] ${APAGADO}`

// Las acciones, detrás del valor, en la última columna. Se separan como los valores (`--xcell-hueco`: 8 px; 4 en una celda angosta): el contorno del foco
// de una ocupa 4 y no toca a la vecina. La
// banda existe aunque esté vacía y mide el blanco táctil: aparecer ↺ no cambia el alto. Nunca baja de línea: en una celda angosta se corta el rótulo y
// baja la letra de la cifra (su lugar, `data-acciones` en `xcell.css`).
export const ACCIONES = `flex shrink-0 items-center gap-(--xcell-hueco) ${BLANCO_TACTIL}`

// Dónde va cada lado (`data-lugar` en `xcell.css`): el que se lee primero (`parada` 0, `a`) en la columna 2 y el otro (`b`) en la 3, antes de las
// acciones. El orden en que se ven es el del DOM. La entrada lleva el mismo lugar que el botón que reemplaza.
export type Lugar = 'a' | 'b'

// El valor, en la monoespaciada de los tokens (`--font-mono`) con cifras tabulares: nunca se corta ni se parte. Si la cifra no entra en su letra junto al
// rótulo cortado y las acciones, la letra baja hasta que entra (`--xcell-tope` en `xcell.css`, con sus `--xcell-cifras`); la que entra no cambia. Su caja mide la línea de la
// celda (`--xcell-linea`) y centra el texto: el alto es el mismo en reposo, editando y sin valor («Sin valor», `data-vacio`, en la letra del texto).
const CAJA_SIN_BORDE = `h-[var(--xcell-linea,44px)] inline-flex shrink-0 items-center justify-end rounded-sm text-right font-mono whitespace-nowrap tabular-nums data-[vacio]:font-sans data-[vacio]:font-normal data-[vacio]:text-(length:--xcell-chica)`
// El lado grande (el monto; en un par con el monto de secundario, el %) en 1,5 veces la letra de la hoja y negrita (`--xcell-letra-valor`); el chico, en
// la letra de la hoja y de peso normal, como el «13.00 %» de V1. Las dos letras (`--xcell-grande`, `--xcell-chica`) las arma `xcell.css`.
const LETRA_GRANDE = 'text-(length:--xcell-grande) leading-[1.5] font-bold'
const LETRA_CHICA = 'text-(length:--xcell-chica) leading-5 font-normal'
const GRANDE = `min-w-[var(--xcell-minimo,6rem)] ${LETRA_GRANDE}`
const CHICO = `min-w-[var(--xcell-minimo,3.5rem)] ${LETRA_CHICA}`
const RELLENO = 'border-0 px-[var(--xcell-aire,calc(var(--spacing)*2))] py-1'
// El foco de una acción es un contorno EXTERIOR, en el `-ink` del color primario (≥ 3:1 sobre la superficie en claro y en oscuro; el primario a secas da
// 2,8:1 en oscuro). El de un valor lo dibuja la celda entera (`xcell.css`); el de la entrada abierta, su borde (`ENTRADA_*`); y el «modificado» es un
// anillo INTERIOR de la celda en la tinta: no se confunden y se ven a la vez. Los controles de una celda se separan 8 px: el contorno ocupa 4.
export const FOCO =
  'outline-offset-2 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-(--color-primario-ink)'

// En reposo el valor es texto sobre el fondo de la celda: sin borde, anillo ni contorno propios (el foco y el «modificado» son de la celda). Con el foco
// de teclado se subraya en el color del foco: en un par dice cuál de los dos lados lo tiene. Al pasar el puntero se ilumina el valor que se toca o, sobre
// el resto de la celda, el que abriría un toque en el fondo (`data-blanco`). Un lado bloqueado no se ilumina: no hay efecto que invite a tocarlo.
const BOTON_SIN_TINTA = `cursor-text focus-visible:outline-none focus-visible:underline focus-visible:decoration-2 focus-visible:underline-offset-4 focus-visible:decoration-(--color-primario-ink) not-aria-disabled:hover:bg-black/5 dark:not-aria-disabled:hover:bg-white/10 data-blanco:group-hover/xc:group-not-has-[button:hover]/xc:bg-black/5 dark:data-blanco:group-hover/xc:group-not-has-[button:hover]/xc:bg-white/10 aria-disabled:cursor-not-allowed`
// El lado chico, en gris: sin tono, la tinta suave; con tono, la tinta del tono (un gris sobre un fondo de color no garantiza AA).
const TINTA_CHICA = 'text-[color:var(--tono-tinta,var(--color-ink-soft))]'

export const BOTON_DEL_VALOR = `${CAJA_SIN_BORDE} ${GRANDE} ${RELLENO} bg-transparent ${BOTON_SIN_TINTA} ${TINTA}`
// El lado bloqueado de un par cuyo otro lado se edita (4.13-3c, P3): sin caja, como el otro, y en la tinta del lado chico (la suave sin tono, AA); el
// candado de las acciones dice por qué. El borde discontinuo es sólo de la celda entera bloqueada.
export const BOTON_GRANDE_BLOQUEADO = `${CAJA_SIN_BORDE} ${GRANDE} ${RELLENO} bg-transparent ${BOTON_SIN_TINTA} ${TINTA_CHICA}`
export const BOTON_CHICO = `${CAJA_SIN_BORDE} ${CHICO} ${RELLENO} bg-transparent ${BOTON_SIN_TINTA} ${TINTA_CHICA}`
export const BOTON_CHICO_BLOQUEADO = `${CAJA_SIN_BORDE} ${CHICO} ${RELLENO} bg-transparent ${BOTON_SIN_TINTA} ${TINTA_CHICA}`

// Al editar, toda la celda es el campo, como en la v1: la entrada cubre la caja de la celda (`-inset-px` y 2 px más de ancho y de alto: tapa su borde de
// 1 px; `col-auto row-auto` hace que la ubique la caja de la celda y no la columna del valor), transparente, con un borde de 2 px en el `-ink` del primario
// (el indicador del foco, ≥ 3:1) y la cifra a la derecha, en la letra de su lado. El rótulo sube a ese borde y las acciones y el otro lado del par quedan
// encima, a la vista y tocables (`xcell.css`). El relleno izquierdo es el inicio del rótulo; el derecho lo mide la celda al abrir (`medida-de-xcell.ts`,
// en `style`) para que la cifra quede donde estaba en el botón y, sin medida, deja el lugar de las acciones. Sin borde ni anillo del aviso: lo dice la nota.
const ENTRADA_CAJA = `absolute -inset-px z-[1] col-auto row-auto m-0 h-[calc(100%+2px)] w-[calc(100%+2px)] min-w-0 rounded-md border-2 border-solid border-(--color-primario-ink) bg-transparent py-0 ps-[calc(var(--xcell-relleno,calc(var(--spacing)*2))+var(--xcell-inicio,8px))] pe-[calc(var(--xcell-relleno,calc(var(--spacing)*2))+var(--xcell-n-acciones,0)*(var(--xcell-blanco,44px)+var(--xcell-hueco,8px)))] text-right font-mono whitespace-nowrap tabular-nums outline-none ${TINTA}`
export const ENTRADA_GRANDE = `${ENTRADA_CAJA} ${LETRA_GRANDE}`
export const ENTRADA_CHICA = `${ENTRADA_CAJA} ${LETRA_CHICA}`
export const ENTRADA = ENTRADA_GRANDE

export const BOTON_DE_ACCION = `${BLANCO_TACTIL} inline-flex min-w-[44px] md:pointer-fine:min-w-8 cursor-pointer items-center justify-center rounded-sm ${FOCO} ${TINTA} hover:bg-black/5 dark:hover:bg-white/10`

// El candado de un lado bloqueado, en la fila de acciones: mide lo que un botón de acción y su motivo (su `aria-label`) se ve en un globo al pasar el
// puntero, al enfocarlo con → o al tocar la celda bloqueada. El globo es el `::after` del mismo nodo (ningún nodo más por celda): abajo a la derecha, parte
// su texto y no toma el puntero. No se apaga: es información (3:1 de lo que no es texto).
export const CANDADO = `relative ${BLANCO_TACTIL} inline-flex min-w-[44px] md:pointer-fine:min-w-8 cursor-help items-center justify-center rounded-sm ${FOCO} ${TINTA} after:pointer-events-none after:absolute after:top-full after:right-0 after:z-20 after:mt-1 after:hidden after:w-max after:max-w-64 after:rounded-(--radius-sm) after:bg-(--color-ink) after:px-2 after:py-1 after:text-left after:font-sans after:text-(length:--text-xs) after:font-normal after:whitespace-normal after:text-(--color-paper) after:content-[attr(aria-label)] hover:after:block focus:after:block`

// El punto de lo sugerido, al inicio del área del rótulo (el rótulo empieza después: `--xcell-inicio`).
export const PUNTO = `[grid-area:1/1] size-2 shrink-0 self-center justify-self-start ms-[var(--xcell-sangria,8px)] rounded-full bg-[color:var(--tono-tinta,var(--color-ink))] ${APAGADO}`

// La línea de la nota: abajo del área del rótulo, en una línea que se corta con «…» (el texto completo en `title`, en el globo de la raíz al enfocar o tocar
// y en la descripción para el lector). También en `XCELL_COMPACTA`: nunca suma alto.
const LINEA_DE_NOTA = `block self-end overflow-hidden text-ellipsis whitespace-nowrap text-xs leading-4`
export const NOTA = `${LINEA_DE_NOTA} ${TINTA} [&>svg]:me-1 [&>svg]:inline [&>svg]:align-top`

// La marca «Editado a mano» de un cálculo pisado: el lápiz, primero en la fila de acciones. No es un control: sin blanco táctil ni foco.
export const MARCA = `inline-flex shrink-0 items-center ${TINTA}`
// «Calculado: $480» en la línea de la nota de la celda pisada, en la letra chica del lado chico (con tono, la tinta del tono: un gris no garantiza AA). Con
// un aviso a la vez se ve el aviso y lo calculado queda para el lector (`sr-only`: sigue en la descripción).
export const CALCULADO = `${LINEA_DE_NOTA} ${TINTA_CHICA} group-has-[[role=alert]]/xc:sr-only`

// La celda densa (la hoja de ítems de `repuestos` y su panel): la misma rejilla de una fila, sin el alto mínimo, la sangría ni las letras de la de V1. El
// alto es `0px`, nunca `auto`: dentro del `calc()` de `--xcell-fila`, `auto` invalida la fila entera. Sin contenedor (`--xcell-contenedor`): vive en
// rejillas y columnas que se ajustan a su contenido, donde `container-type` la colapsaría; por eso tampoco baja la letra. Va en el contenedor de sus celdas.
export const XCELL_COMPACTA =
  '[--xcell-alto:0px] [--xcell-sangria:0px] [--xcell-letra-rotulo:var(--text-sm)] [--xcell-letra-valor:var(--text-sm)] [--xcell-contenedor:normal] [--xcell-hueco-punto:0px]'
