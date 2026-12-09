# shared/ui/xcell

La celda de la hoja de cotizar (`docs/COTIZADOR.md` › «Binding con la XCell»; `docs/UX.md` › «Cotizar», 3). Dibuja y maneja **una** celda a partir de props:
no lee la base y **no calcula nada**. Dice «esta celda pasó a N» (`onCommit`) o «volver» (`onReset`) y la base recalcula.

## Entra y sale

- La usan la hoja de `cotizaciones` y la de ítems de `repuestos`. `xcell.soporte.tsx` es **sólo de las pruebas**.
- La hoja monta **una vez** `<SimbolosDeXCell/>` (iconos y la descripción del atajo) y `<EstiloDeTonos tonos={…}/>` (las filas de
  `tonos`, que lee ella).

## El contrato con la hoja

Props primitivas (la lista, en `xcell.tsx`). Lo que no se ve en el tipo:

- **Decimales** (`decimals`, `secondaryDecimals`, `calculatedDecimals`): N fijos, redondeados antes con `cifra-fija.ts` (`Intl` daría
  otra cifra en un casi empate). Sólo la vista: la edición abre con la precisión completa (`formatearParaEditar`).
- `suggested` y `overridden` salen de `fuentes[id]`: con `value` solo no se distingue «modificado» de «input».
- **Un candado por lado** (`disabledReason`, `secondaryDisabledReason`): un lado bloqueado lleva `aria-disabled` (Tab lo alcanza) y
  no abre la edición (guardas al abrir, en las teclas y en el render). Con **todos** bloqueados, `deshabilitado` (sin ↺).
- `defaultValue` y `handEdited` sólo deciden la palabra de ↺, **nunca la cifra**.
- **Una celda pisada** (`handEdited`, `docs/COTIZADOR.md` › «Pisar un cálculo»; lo decide la hoja): marca «Editado a mano» y, con
  `calculatedValue`, «Calculado: …» (el dinero por `<Monto>`, `null` como «—»). Sin `calculatedValue` va sólo la marca: nunca una cifra
  vieja.
- **Callbacks estables, uno por hoja:** la celda está en `memo` y la hoja recalcula cada 150 ms; una función nueva por render (un
  ternario por celda) dibuja **todas** (`xcell-hoja.test.tsx`).
- **El par porcentaje–monto es una celda con dos lados:** cada uno emite `onCommit(suId, valor)`; ↺ emite `onReset(id)` de la celda.
  **La hoja traduce** (`docs/COTIZADOR.md` › «El par porcentaje-monto»).
- **`secondaryProminent`:** el secundario va **primero en el DOM** (orden visual = Tab = flechas) y grande. `data-parada` sale de ese
  orden (0 recibe el foco tras ↺); `data-lado` dice qué lado es. Los ids emitidos no cambian.

## La ayuda y el ⚙

- `hasHelp` y `hasSettings` los decide la hoja (permisos incluidos). **La celda no abre nada:** emite `onHelp(id)` / `onSettings(id)`
  con el id de la celda y **no mueve el foco** (devolverlo es de la hoja).
- Cada botón se dibuja con la bandera **y** el callback (`accionesDe()` en `estado.ts`): sin callback sería un botón muerto.
- Deshabilitada o en Modo Live, la ayuda y el ⚙ siguen; ↺ se va con la deshabilitada. La cabecera no lee `useLive()`.
- **El atajo se anuncia:** `aria-keyshortcuts="ArrowRight"` **y** `aria-describedby` al texto de `<SimbolosDeXCell/>` (NVDA y JAWS
  no leen `aria-keyshortcuts`).

## Aspecto y estados

- **La geometría vive en `xcell.css`** (una vez por página, `:where()`: una clase la pisa); cada hijo se reconoce por un atributo
  (`data-rotulo`, `data-nota`, `data-lugar`, `data-acciones`).
- **Una línea de alto fijo:** rótulo · valor(es) · acciones. El alto depende de la letra, el relleno y el puntero, **nunca del estado, del
  ancho ni de las acciones** (`e2e/xcell-geometria.spec.ts` lo mide).
- `container-type` crea un contexto de apilamiento: la raíz sube (`z-10`) con foco o puntero para que su globo no quede debajo.
- Aviso, error y «Calculado» van en una línea cortada con «…»; el texto entero, en `title`, la descripción y el globo (`data-aviso`).
- La marca «Editado a mano» es un `<span role="img">` sin parada, nunca un chip (ensancharía la celda). «Calculado» no es un aviso
  (sin `role=alert`) ni sólo un `title` (no se vería en el celular).
- Estados (`data-estado`, suman): `normal` · `sugerido` · `modificado` (anillo **interior** de la celda; el foco, su contorno exterior) ·
  `deshabilitado` (sólo con todos los lados bloqueados; el rótulo baja de opacidad, **nunca el valor**; `aria-disabled`, no `disabled`).
  Ningún estado es sólo color.
- **Aviso y candados** (`notasDe()`): el aviso o el `error` va escrito (`role=alert`) y describe a todos los lados. El motivo de un candado
  **no se escribe**: es el `aria-label` de su `<span role="img">` (uno por texto distinto), blanco del `aria-describedby` de su lado, y su
  globo (`::after` de `CANDADO`, `attr(aria-label)`) lo muestra. Error y candado conviven.
- **El tono:** la celda sólo pone `data-tono` y lee `--tono-fondo|borde|tinta`; `cssDeTonos()` valida con Zod (`_tono_clave()`,
  `#rrggbb`) y descarta el tono entero si algo falla. Una clave desconocida cae a los neutros.
- **Modo Live:** el valor pasa por `<Monto>`; la entrada es `type="text"` sin símbolo y encender el modo no la toca.
- **El valor nunca se corta** (`font-mono`, `tabular-nums`) y no tiene caja en reposo. Sin lugar, primero «…» en el rótulo y después baja la
  letra de la cifra (`--xcell-tope`: `--xcell-cifras`, `--xcell-n-acciones`); las acciones nunca bajan de línea.
- **Editar, como en la v1:** la entrada cubre la celda (`ENTRADA_*`, borde de 2 px), el rótulo sube a su borde (un `legend`) y las acciones y
  el otro lado quedan encima. Al abrir se mide el botón una vez (`medida-de-xcell.ts`): la cifra no se mueve y la columna `b` guarda su ancho.
- `XCELL_COMPACTA` (la misma rejilla, sin alto mínimo) pone `--xcell-contenedor: normal`: en un `<table class="w-max">` un `container-type` la colapsa a 0.

## Qué emite y quién valida

- Emite sólo si **cambió**: otro texto que el abierto **y** otro número a 15 cifras. Abrir y salir con Tab no vuelve override un sugerido.
- Vacío emite `null`; lo que no es un número finito no se emite (la edición sigue, con su aviso).
- **Rango, obligatorio y entero no los valida la celda:** `cotizacion_evaluar` los dice en `faltantes` y la hoja los pasa por `error`.
- Un % se tipea en puntos («14,94») y se emite como fracción (0,1494). El número se lee con `leerNumeroTipeado` (en es-BO «1.5» no
  se emite; «1e3», «0x10» e «Infinity» no son números).

## Teclado y toque

- **Toda la celda es el campo** (`useToqueDeLaCelda()`): un clic en el rótulo o el fondo abre la edición en el primer lado libre
  (`ladoDelToque()`, `data-blanco`). Con la edición abierta, el `mousedown` en el rótulo se frena. **Una bloqueada** tocada enfoca su candado; Enter
  o Espacio en un lado bloqueado no mueve el foco.
- **Una parada de `Tab` por valor** (dos en un par); acciones y candado llevan `tabIndex -1` y se alcanzan con `→` / `←`; `Esc` vuelve
  al valor. Las flechas son de la celda, nunca entre celdas.
- Un carácter abre la edición con él (el `keydown` se frena: si no, «55»); Enter, F2 y clic abren seleccionado; Retroceso o Supr, vacía.
- Enter confirma y frena el `keydown` (si no, su `keypress` reabre); `Esc` cancela sin subir al modal; `Tab` confirma **sin** frenar y la
  entrada se va al perder el foco (desmontarla antes deja al navegador sin lugar de partida). Un texto inválido no avanza; un clic
  afuera confirma un número y descarta lo demás.
- El foco vuelve al botón por un ref que sólo se marca al cerrar una edición: montar 300 celdas no roba el foco.

## Nodos por celda

`xcell-hoja.test.tsx` los fija: normal 7, par 8; ayuda, ⚙ o candado suman 3 cada uno (botón, `svg`, `use`); el peor, 23. Una pisada suma
la marca (3) y «Calculado» (4 con dinero, 1 sin él; `xcell-pisada.test.tsx`). Topes de 300 celdas: 3.100 en el banco
(`e2e/xcell-teclado.spec.ts`) y 3.200 en `xcell-hoja.test.tsx`. Un nodo más por celda son 300: lo ven los dos.

## Cómo se prueba

Vitest (`xcell-*.test.tsx`, `estado.test.ts`, `tonos.test.tsx`); lo que jsdom no reproduce (dónde cae el primer carácter, el `keypress`,
a dónde va Tab, el `aria-label` del nodo referido) lo prueba el e2e en un banco (`e2e/soporte/banco.ts` sirve `banco-de-xcell.tsx`).
