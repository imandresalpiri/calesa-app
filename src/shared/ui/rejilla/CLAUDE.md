# shared/ui/rejilla

El lienzo de un editor sobre una rejilla libre de 12 columnas (docs/GLOSARIO.md › «Rejilla libre»): el marco que achica el lienzo, la medida de la rejilla en
el navegador, la marca de soltar, el borde que cambia el tamaño, Alt+flechas y el lugar para el drawer del inspector. Lo puro está en `@/shared/lib/rejilla`.
Lo usan el editor de la hoja de cotizar (`cotizaciones`, pestaña «Hoja») y el del acomodo del alta (`ui/acomodo`: leads y vehículos).

## Entra y sale

- `@/shared/lib/rejilla/` (puro, con test):
  - `rejilla.ts`: `COLUMNAS_DE_LA_REJILLA` (12), `FILAS_DE_LA_REJILLA` (200), `Posicion`, `PiezaEnLaRejilla`, `Tamano`, `Direccion`, `sePisan()`, `ultimaFila()`,
    `enOrdenDeLectura()` y `pistasDeLasFilas()`.
  - `grupos.ts`: las piezas «arriba» y «abajo» de una misma rejilla (`PiezaAlineada`, `Alineacion`): `gruposDeLasFilas()` (nulo si van todas del mismo lado; si
    no, sus pistas con la del medio, `filaDibujada()`, `filaDelDiseno()` y `ultimaDibujada`) y `enOrdenDeLosGrupos()` (el del DOM: las de arriba primero). Lo usan la hoja y las
    tarjetas del acomodo; los controles de una tarjeta, no (van en flujo).
  - `geometria.ts`: la rejilla medida en sus px (`GeometriaDeLaRejilla`), `celdaBajo()`, `rectanguloDeLaMarca()`, `filasPorBorde(…, altoMaximo)`,
    `columnasPorBorde()`, `escalaParaEntrar()`, `anchoConLaLetra()` y `MarcaDibujada` (`EstadoDeLaMarca`: `libre`, `pisa`, `se_sale`, `no_admite`, `apilada`).
  - `lugar.ts`: sobre ocupantes `{ id, lugar }`, `lugarLibre()`, `primerLugarLibre()`, `tamanoQueEntra(…, altoMaximo)`, `pasoDeTeclado()` y
    `opcionesDelLugar()` (cada valor del inspector, apagado con su motivo «se pisa con «X»»).
  - `anuncios.ts`: los textos de mover y de cambiar el tamaño («Moviste «X» a la columna 7, fila 1.», «No se movió: ahí está «X».», ««X» mide 6 columnas
    y 2 filas.», «No crece: «X» está al lado.»), los mismos de la hoja (su `anuncios-de-la-rejilla.ts` los reexporta).
- `@/shared/ui/rejilla/` (`'use client'`):
  - `<MarcoEscalado ancho zoom? conLaLetra? vista marca etiqueta>`: el lienzo a un ancho propio en px, achicado con CSS `zoom` para entrar (nunca
    agranda); pone `data-<marca>` y `data-vista` (las pruebas lo buscan por ahí). Con `conLaLetra`, el ancho va en rem y crece con la letra del navegador
    (`ancho` es el de 16 px). `A_TAMANO_REAL` deshace el `zoom` de un control.
  - `medirLaRejilla()`: la geometría de una rejilla en el navegador y cómo pasar un punto de la pantalla a sus px (bajo `zoom`).
  - `<CampoVa>` («Va: Como… | Arriba | Abajo» de un inspector, con su error) y `<MarcaDeVa>` (la flecha de la pieza que dice su lado, a tamaño real).
  - `<MarcaEnLaRejilla>`: la marca de soltar (`data-marca-de-soltar="<estado>"`), con su texto.
  - `useTamanoConBorde(lado, lugar, { altoMaximo, topar, alCambiar, alApilar })`: el borde derecho (columnas) o inferior (filas) que se arrastra.
  - `useTeclasDeLaPieza()`: Alt+flechas mueve y Alt+Shift+flechas cambia el tamaño de la pieza elegida.
  - `useReservaParaElDrawer()`: el lugar que deja el lienzo para el drawer del inspector al costado.
- El arrastre (dnd-kit) y lo atado a cada modelo (la hoja con sus espacios y su bloque «Avanzado»; el acomodo con sus tarjetas y campos) quedan en cada
  módulo: no hay un `useArrastre` compartido.

## No se rompe

- Nada se corre solo: mover o crecer sobre otra pieza no la empuja; se topa y se dice por qué.
- El alto máximo es de quien lo usa (la hoja, 4 filas; el acomodo, 6): entra por parámetro, nunca se escribe aquí.
- Los textos son los de la hoja: cambiar uno cambia los dos editores (y sus e2e).
- Con dos grupos, la fila del diseño y la dibujada son dos números: lo que se guarda, se anuncia y se elige usa la primera; `grid-row`, la marca y los bordes,
  la segunda.
- Un lienzo cuyo dibujo deja de apilar en un corte en rem lleva `conLaLetra`: con un ancho fijo en px, una letra más grande lo apila.
- Un mando a tamaño real (`A_TAMANO_REAL`) no tapa el centro de la pieza: ahí se la toma para arrastrarla. Va fuera de ella, y el lienzo deja el aire
  para que el marco no lo corte.
- Lo de `lib/rejilla` no importa nada de `ui/` ni de un módulo (`shared` sólo importa `shared`).

## Ojo

- El `useDroppable` de la rejilla va en un hijo del `<DndContext>`: llamado en el componente que lo dibuja no se registra y nada cae (sin marca).
