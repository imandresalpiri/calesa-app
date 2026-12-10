# El cotizador: fórmula como grafo

La fórmula de un origen vive en `formulas.definicion` y `formulas.params` (jsonb) y se versiona entera. Dos candados con las mismas reglas
impiden publicar una rota: `validar.ts` (`src/modules/cotizaciones/entities/`) y `validar_formula()`, con el juego común
`entities/casos-de-formula.json` y el corpus `supabase/tests/corpus-de-formula.json`. La evalúan `entities/motor.ts` y `evaluar_formula()`.
La pantalla: `docs/UX.md`. La semilla (`supabase/semillas/cotizador-*.sql`) es el cotizador de la demo —la fórmula activa de cada origen con su
hoja, su tarjeta y sus tablas; los tipos de cambio, los colores y los niveles—: la escribe `pnpm semilla:cotizador` y no se edita a mano.

## Forma

`definicion` = `{ nodos, buckets, total_en, grupos }`: `nodos` es una lista ORDENADA (orden de evaluación; sólo se referencia hacia atrás);
`buckets` mapea un nombre libre a un nodo `tipo_cambio`; `total_en` es el tipo de cambio que divide el total en Bs (obligatorio con grupos);
`grupos` = `[{ id, etiqueta, plazo, tono, bucket }]`. `params` = `{ <constante>: número, …, tablas?: { <clave>: [ { <columna>: número | texto | null } ] } }`.

### Los nodos

Común: `id` (`^[a-z][a-z0-9_]{0,40}$`), `tipo`, `etiqueta`, `formato?` (`usd` por omisión, `pct`, `raw`, `moneda`), `decimales?` (0 a 4),
`descripcion?`, `salida?` (`total`, `base_imponible`, `aparte`), `bucket?` (sólo sin grupos), `grupo?`, `solo_en?` (claves de la variante; no
en `tipo_cambio` ni `opcion`). Cada objeto es **estricto**: una clave mal escrita es un error.

- `input` (lo tipea el asesor): `sugerido_de?`, `requerido_si?` (bandera), `condicion?`. `bandera`: el interruptor, 0 o 1.
- `constante`: `condicion?`, `texto?`; vale `params[id]` (el valor por defecto global que cambia el ⚙). `tipo_cambio`: `clave` (una por nodo),
  el de `tipos_cambio` al cotizar, congelado. `campo_vehiculo`: `campo` (`anio` o la clave de un campo del origen).
- `opcion` (la variante, a lo sumo una): `opciones` (dos o más), `por_defecto?`, `en_par?` (exactamente dos). Vale la clave elegida;
  la nombran `solo_en`, un `match` y `es_opcion`.
- `tabla`: `tabla`, `match` {columna: nodo anterior o, si no hay uno con ese id, campo del vehículo}, `columna`. `tramo`: `tabla`, `sobre`,
  `columna`: la fila con `desde ≤ sobre ≤ hasta`. Los dos con `sobrescribible?` y `condicion?`.
- `calculo`: `op`, `sobrescribible?`, `condicion?`, `texto?`. Operaciones: `suma(de ≥ 1)`, `porcentaje_de(de ≥ 1, pct)` = Σde × pct,
  `multiplicar(de ≥ 2)`, `restar(de[0] − de[1…])`, `dividir(de[0] / de[1])`, `si(condicion, de[0])` (el de una bandera),
  `depreciar(de[0], tabla, sobre, columna)`, `redondear(de[0], n de 0 a 6)` y las condiciones (glosario: «Condición (de la fórmula)»):
  `comparar(de: [a, b], cmp)` (`>` `<` `>=` `<=` `=` `<>`), `es_opcion(de: [variante], cmp '='|'<>', clave)`, `y(de ≥ 2)`, `o(de ≥ 2)` (1 o 0;
  distinto de 0 es verdadero), `elegir(prueba, de: [si_verdadero, si_falso?])` (una condición cualquiera o una rama «si no»), `max`, `min` (de ≥ 1).

Un tipo de nodo nuevo va en el Zod de `nodos.ts`, en `referenciasDe()` (`nodos-referencias.ts`), en sus espejos (`validar_formula()`,
`_diseno_auxiliares()`, `_nodos_en_par()`) y en el juego de prueba.

**Los decimales de una celda** (glosario: «Decimales (de una celda)», `entities/decimales-de-celda.ts`): `decimales` fija cómo se muestra el nodo
en toda superficie que dibuja su celda; sin la clave, «Automático». Sólo cambia la vista: el motor no la lee y lo guardado y lo que se edita
(`formatearParaEditar()`) van a precisión completa. No la lleva un nodo que se ve como texto (`aceptaDecimales()`). La base la valida en
`_formula_forma_nodo()` como el Zod y la manda en `_hoja_decimales()` y `cotizacion_tarjeta()`. Los totales que no son una celda van con 2.

### Grupos, buckets y el total

- **Un grupo** (plazo, tono del catálogo `tonos`, bucket) no es un nodo: un nodo entra con `grupo: id`. USD = suma de sus miembros; Bs = ese
  subtotal × el tipo de cambio de su bucket. **Un bucket** es el papel del dinero (afuera, aduana); `buckets` le da su nodo `tipo_cambio`.
- **El total:** con `total_en`, **manda Bs ÷ tc(`total_en`)** (Bs = Σ grupo × tc(su bucket)); el nodo `salida: total`, único, es la suma de
  los dólares y también se ve. Sin `grupos`, el bucket va en el nodo y reparte el total (semilla `oficina`).
- `base_imponible` y `aparte` (la garantía) se muestran y nunca suman ni van en un grupo.

### Sugerido, sobrescribible y el par porcentaje-monto

Un `tabla`, `tramo` o `calculo` `sobrescribible` calcula su sugerido y la cotización puede traer otro valor. **El par porcentaje-monto** es un
`porcentaje_de` sobrescribible y su `pct` (que ningún otro nodo lee y que acepta valor, `aceptaValor()`; si no, `par_mal_tipado`). Al cotizar,
`sobrescribible` no limita qué se pisa (manda la hoja: «Pisar un cálculo»); sigue decidiendo el punto de «sugerido», el par,
`atajos_no_sobrescribible`, `par_sin_secundario`, `pct_compartido` y el motor sin `pisables` (editor y paridad).

### La variante y el interruptor

Un nodo fuera de su variante (`solo_en`) o con `condicion` apagada vale 0 sin leer sus referencias, no guarda override y se dibuja
deshabilitado con su motivo. El `opcion` va antes que todo nodo con `solo_en`. El total no lleva `solo_en`, `condicion` ni `sobrescribible`.
Una variante `en_par` no la elige la persona: la hoja cotiza las dos opciones y guardar crea dos cotizaciones hermanas («Cotizaciones hermanas»).

### Las tablas congeladas (D5)

Publicar una tabla de referencia publica la N+1 de cada fórmula que la usa, con sus filas congeladas en `params.tablas[clave]`.
**El motor usa la congelada si existe, aunque esté vacía**; si no, la viva (`tablas_referencia_filas`); sin ninguna, `tabla_sin_filas`.

- **Escritura sólo por RPC:** `authenticated` no tiene `insert`/`update`/`delete` en `tablas_referencia(_filas)`.
  `tabla_referencia_publicar(p_tabla, p_filas, p_nota, p_version_esperada)` recibe la tabla **entera** (filas en orden), reemplaza las filas
  (también las inactivas), sube `version` y publica la N+1 de cada publicada que la usa (un nodo con `tabla = clave` o la copia en
  `params.tablas`) con todo lo demás igual; el borrador no se toca (uno anterior da PT409 al publicarse). Una compartida (origen nulo) va a
  los orígenes sin tabla propia activa de esa clave y pide `cotizaciones.configurar` en **cada** origen que la usa.
- **Orden:** 42501 igual para inexistente, inactiva o ajena; esperada; nota; `for update`; permiso de cada origen; PT409; filas contra
  `columnas` (≤ 2.000, `hint` `filas.<i>.<clave>`); «La tabla no cambió.».
- **Candados:** la tabla y después `formulas:<origen>` en orden de origen; la publicada se relee dentro de cada uno. Devuelve
  `{version, formulas: [{origen_id, version}]}`.
- Publicar una fórmula no congela: una versión que leía la viva recalcula con las filas nuevas; lo guardado de una cotización no cambia.

### Crear, columnas y desactivar

La estructura también va sólo por RPC, con el permiso y la versión de publicar; el orden y los candados son los de publicar
(`_tabla_referencia_tomar()`), y quien llega segundo a una carrera de columnas ve al otro.

- **`tabla_referencia_crear(p_id, p_origen, p_nombre, p_columnas)`** (origen nulo = compartida): la clave sale del nombre
  (`_tabla_referencia_clave()`, espejo `claveDeLaTabla()`) y no cambia; idempotente por `p_id`; 23505 si la clave está tomada en el destino o
  taparía una compartida activa; tope 100 activas por destino.
- **`tabla_referencia_columnas(p_tabla, p_columnas, p_version_esperada)`**: la lista entera (1 a 20; tipo `numero`|`anio`|`texto`, que no
  cambia); renombrar es cambiar la etiqueta. Quitar una que nombra una fórmula sin archivar da 23503 con quién. No publica fórmulas.
- **`tabla_referencia_desactivar(p_tabla, p_version_esperada)`**: sólo sin fórmula que la use (23503); la clave no se reutiliza.
- Los errores (22023 con el campo en `hint`) llegan tal cual a la pantalla: nombran fórmula y columna.

## Las reglas

**Primero la forma (`forma`)**: el Zod de `nodos.ts` y `formula.ts`. **Después, las reglas cruzadas** con código estable (contrato con la base;
lista y textos en `entities/motivos-de-formula.ts`); `donde` es el nodo, grupo o clave (en la base, `hint`). No obvias:
`referencia_de_tipo` (la prueba de un `elegir` y los términos de `y`/`o` son condiciones, nunca un `elegir`), `miembro_no_es_monto` (sólo
`input`, `constante`, `tabla`, `tramo`, `calculo` en usd o moneda), `doble_conteo` (`elegir` acumula sus ramas y no su prueba).

El validador **devuelve el primer rechazo**, en orden fijo, y es **lineal** (todo bucle y búsqueda pasa por `medidor.ts`).

### En la base

`validar_formula(definicion, params)`, STABLE, hace lo mismo que `validarFormula()`: 22023, código en DETAIL, `donde` en HINT (sólo código y
`donde` son contrato). Divergencia declarada: la base es más estricta con `__proto__` en `buckets`, `tablas` o una fila; nunca acepta lo que
Zod rechaza.

## El motor

`evaluar(formula, entrada, modo?, medidor?)` (`entities/motor.ts`): puro (sin I/O, fecha, azar ni base) sobre la salida de `validarFormula()`.
`evaluar_formula()` es su espejo; comparten `entities/casos-del-motor.json`.

- **Entrada** (`esquemaEntrada`, `motor-entrada.ts`): `inputs`, `banderas`, `tipos_cambio`, `vehiculo`, `tablas` (vivas), `variante?`,
  `overrides`, `pisables?`.
- **Resultado:** `valores` (todos, en orden; null si algo que lo alcanza falta; el `opcion`, su clave), `estados` (`activo`,
  `fuera_de_variante`, `condicion_apagada`), `fuentes` (`default`, `sugerido`, `override`, `input`; sólo activos que aceptan valor), `totales`
  (`grupos` `{usd, bs, se_dibuja}`, `bs`, `usd` = Bs ÷ tc(`total_en`) o, sin él ni modo, la suma de dólares; `suma_usd` = el nodo total),
  `faltantes` (`{codigo, donde, ref?}`, en orden de nacimiento), `overrides_descartados` (`{id, motivo}`) y `calculados`.
- **Lanzan** (`ErrorDelMotor`) sólo los errores de llamada: `modo_invalido`, `entrada_invalida`, `formula_sin_validar`. Lo que causa una
  persona viaja en `faltantes` u `overrides_descartados`.

### La variante y el estado

La pasada previa (`motor-estados.ts`): con `solo_en` y otra variante, `fuera_de_variante`; con `condicion` y bandera ≠ 1, `condicion_apagada`
(gana la variante); si no, `activo`. Inactivo = 0 sin leer referencias, override descartado. También marca los grupos que se dibujan y los
pct pisados. Un `match` a la variante compara la clave (texto).

### Overrides y fuentes

**Override > sugerido**: con override, el nodo vale eso y no calcula su sugerido (↺ lo quita). `constante` y `tipo_cambio`: `default` u
`override` (≤ 0 es sin valor). Sobrescribible: `sugerido` u `override`; pisable por su celda: `override` o sin fuente. `input` sin
`sugerido_de`: `input` (su override, `no_sobrescribible`); con él, `override` si se tipeó o `sugerido`. El resto descarta `no_sobrescribible`.
Motivos por precedencia: `nodo_inexistente`, fuera de variante, apagado, `no_sobrescribible`; los inexistentes al final, **ordenados por id**
(bytes, `collate "C"`). `total_en` y los buckets leen el valor final del nodo.

### El par porcentaje-monto

Base = Σde de izquierda a derecha. **Con override del monto, el pct está «pisado»**: no se calcula, su fuente es `override` y vale
monto ÷ base. Sin override del monto: monto = base × pct. Base 0 con override del monto: pct null y `division_por_cero` en el pct.

### Pisar un cálculo

**Qué se pisa lo dice la hoja, no la fórmula** (glosario: «Pisar un cálculo»). `pisables` son los cálculos que la hoja dibuja en una celda
(en la base, `_cotizacion_pisables()`; editor, paridad y corpus no lo mandan). Un `tabla`, `tramo` o `calculo` que no es el total
(`esPisable()`) y está en la lista acepta override como un sobrescribible, sin fuente si no lo tiene; lo escrito fuera de la lista se
descarta `no_sobrescribible`.

- **El par por la hoja:** un `porcentaje_de` no sobrescribible y pisable cuyo `pct` es constante o input exclusivo (`pctsExclusivos()` de
  `motor-pares.ts`; `_motor_pcts_exclusivos()`) es un par: con el monto escrito, pct = monto ÷ base. Un pct compartido no se reescribe.
- **`calculados`:** lo que daría cada pisado sin lo escrito, aparte en la misma pasada sin tocar `valores`, `fuentes`, `faltantes` ni totales
  (`calcularAparte()` de `motor-nodos.ts`); con el pct del par pisado, también el del pct. Sin pisados no viaja y nunca se guarda.
- **En la hoja:** se edita con el nivel de siempre (`_hoja_estado()`); el total sigue `se_calcula`; lo que no tiene celda nunca se pisa. La
  tarjeta, el PDF y la imagen **no marcan** lo pisado. Las revisiones lo dicen (`cotizacion_revisiones()`, `cambiosDeLaRevision()`).

### `sugerido_de` y `requerido_si`

«Tipeado» es que la clave está en `inputs`, aunque valga 0. `requerido_si` encendida y sin tipear: null con `requerido_sin_valor` (`donde` el
input, `ref` la bandera); un sugerido no la cumple; un input inactivo no exige nada.

### Qué pasa cuando falta algo

- Input o bandera sin valor: **0**, sin faltante. Dan null con faltante: `requerido_sin_valor`, `campo_sin_valor`, `tabla_sin_filas`,
  `fila_sin_coincidencia`, `celda_sin_valor`, `division_por_cero`, `tipo_de_cambio_sin_valor` (ausente o ≤ 0), `fuera_de_rango` (no finito).
  Un nodo anota a lo sumo uno; el que lee un null es null sin faltante nuevo.
- **Totales:** el USD de un grupo es null si lo es un miembro; su Bs, si lo es su USD o su tc. Un grupo que no se dibuja vale
  `{usd: 0, bs: 0, se_dibuja: false}` sin leer su tc. Los códigos (`motor-contexto.ts`) son contrato con la base.

### La aritmética

Dobles (float8) de izquierda a derecha: `restar` = ((d0 − d1) − d2)…, nunca d0 − Σresto; igual `suma`, `multiplicar` y `porcentaje_de`.
Un término null da null en `comparar`, `y`, `o`, `max`, `min` (en la base, **nunca `greatest` ni `least`**, que saltan NULL). `elegir`
evalúa las dos ramas: el faltante de la no elegida sigue (un SI no vuelve opcional un input). −0 se guarda 0. **`redondear(x, n)` =
`round(x::float8::numeric, n)::float8`** (15 cifras, mitad lejos de cero como el Excel; exacto en TS con BigInt, `src/shared/lib/redondeo.ts`).
**Al mostrar**, `src/shared/lib/cifra-fija.ts` redondea igual y después formatea: nunca `Intl` sobre el doble (falla en un casi empate).

### Las tablas, los tramos y `depreciar`

**`tabla`:** gana la **primera fila** cuyas columnas del `match` igualan lo que nombran, con **igualdad estricta** (2024 ≠ "2024").
**`tramo`:** la primera con `desde ≤ sobre ≤ hasta`; sin `desde`/`hasta` numérico no coincide. **`depreciar`** = d0 × el `tramo`.

### En la base

`evaluar_formula(p_def, p_params, p_entrada, p_modo default null)`, STABLE, = `evaluar()`: recibe las columnas tal cual, **no revalida**;
`faltantes` y `overrides_descartados` son arreglos (su orden es contrato); errores de llamada 22023 con código en DETAIL y `donde` en HINT.

`cotizacion_evaluar(p_entradas, p_cotizacion, p_origen, p_vehiculo, p_modo, p_modo_tc, p_abierta)` y `_cotizacion_armar()` (definer):

- Exactamente uno de `p_cotizacion` y `p_origen` (`llamada_invalida`). **Con cotización:** SU fórmula (`formula_id`), SUS tipos de cambio
  congelados y SU vehículo. **Con origen:** la publicada de la activa (`origen_sin_formula`), las tarifas de la abierta, `p_vehiculo` opcional
  (`vehiculo_de_otro_origen`).
- `p_entradas = {inputs, banderas, overrides, variante}` y nada más (`entradas_invalidas`); la base pone `tipos_cambio`, `vehiculo`, `tablas`.
- Permisos: cotización, `puede_cotizacion(id, 'cotizaciones.ver')`; origen, `cotizaciones.crear` y `cotizaciones.ver`; el vehículo con
  `puede_vehiculo(id, 'vehiculos.ver')`, sólo los campos que la fórmula nombra.
- Lee sólo las tablas nombradas sin congelar («primera fila» = menor `orden`, luego `id`); un campo es una columna o un campo **activo**.

## Fórmulas como texto

`compilarExpresion(texto, contexto, medidor?)` (`entities/compilador.ts`) convierte `=(remate+fees)*4%` en nodos del mismo grafo: puro, **nunca
lanza** (`{ ok: false, error: { codigo, mensaje, tramo } }`, códigos en `motivos-del-compilador.ts`), sin recursión, lineal, profundidad ≤ 64.
Se compila **al configurar**; al cotizar no se evalúa texto. `texto?` (sólo `constante` y `calculo`, 1 a 2.000, `MAXIMO_DE_TEXTO`) lo ignora el motor.

- **Gramática:** números con punto (`0,1` es `coma`), `4%` (constante `pct`), `+ - * /`, comparaciones y `( )`; un nombre es el id de un nodo
  anterior (las A1 y los rangos los traduce la planilla con `deA1()`; un `:` suelto es `caracter_invalido`). `a<b<c` es
  `comparacion_encadenada`; un texto entre comillas sólo en BUSCARV o frente a la variante (`texto_fuera_de_lugar`). Un literal es una `constante`.
- **Las diez funciones** (argumentos con `;`): `SUMA` (un grupo, sus miembros), `SI` (bandera y dos argumentos = `si`; si no,
  `elegir`), `Y`, `O`, `MAX`, `MIN`, `BUSCARV`, `REDONDEAR`, `PORCENTAJE_DE`, `DEPRECIAR`.
- **BUSCARV** compila a una auxiliar `tabla` (exacta) o `tramo` (`VERDADERO`), contra el catálogo del origen (`ContextoDeCompilacion.tablas`,
  `leerCatalogoDeTablas()`); sin catálogo, `tablas_sin_leer`.
- **Grafo:** `a+b+c` es UN `suma` (igual `restar`, `multiplicar`; `/` nunca se aplana); cada operación anidada y número es una auxiliar
  `<destino>__<n>` en **post-orden**; la fila es la raíz; un id tomado es `auxiliar_ocupado`. Comparaciones y Y/O auxiliares son `raw`.

### El editor

Lo puro en `entities/formula/`: nunca lanza, no muta lo que recibe y es lineal.

- **Auxiliares** (`filasDe()`, regla en `compilador-auxiliares.ts` `auxiliaresDe()`, espejo `_diseno_auxiliares()`): los k nodos de justo
  antes con ids `<id>__1…k` (`idAuxiliar()` recorta ids largos), nombrados una vez dentro de la cadena; si el texto nombra uno, es fila propia.
- **`compilarFila()`** reemplaza la fila y sus auxiliares en su lugar; el tope de 2.000 se mide en UTF-16 (`texto_demasiado_largo`). Conserva
  `seccion`, `color`, `sobrescribible` y `condicion`; cambiar una auxiliar que otra fila nombra da `auxiliar_nombrada`.
- **`textoVigente()`:** si un ⚙ cambió el valor de una constante, el texto se **reescribe en su tramo** (`escribirLiteral()`; con `%` se corre
  el punto, nunca `v * 100`); si no puede, la fila queda `no_manda` y recompilarla pide `confirmaPisar` (`pisa_un_valor`): nunca se deshace un ⚙
  en silencio. `textoDeNodo()` escribe el texto de una fila sembrada sólo si compilarlo da ese mismo nodo.
- **La pantalla** es la planilla, una copia de trabajo por sesión (`useEditorDeLaFormula`), guardada con `formula_guardar_borrador()`; se
  remonta con «Recargar» u `otraSesion()`. **Vista previa:** `calcularLaVistaPrevia()` = `evaluar()` con `entradaDePrueba()`.

### La planilla

Se ven celdas A1 y se guardan ids (UI: `docs/UX.md`). Lo puro en `entities/formula/`, O(filas) por cambio.

- **`hojaDeLaPlanilla()`:** las filas en el orden de evaluación, de 1 a n (el único orden: «sólo filas de arriba» sólo es cierto así).
  Columnas A concepto, B %, C valor, Ejemplo (`contenidoDeLaFila()`). **La B absorbe el %** de una constante `pct` que sólo nombra un
  `porcentaje_de` (`pctAbsorbidas()`); una banda es un tramo de filas seguidas del mismo `grupo`.
- **Referencias** (`referencias-a1.ts`, `de-a1.ts`): `C<n>` valor, `B<n>` %; `aA1()` muestra, `deA1()` traduce antes de `compilarFila()` y
  ubica el error en lo tipeado (`tramoEnLoTipeado()`); los mensajes nombran «C5 (Remate)» (`mensajeEnA1()`). Mover filas no toca textos.
  Rangos sólo en `SUMA`/`MAX`/`MIN`, columna C, filas de arriba; se guarda la lista de ids.
- **Escribir** (`aplicarLoEscrito()`): C con `=` se compila; sin `=`, el valor de una constante. `resultadoAlLado()` sólo muestra la cifra si
  su pedido es el de ahora.
- **Filas:** `insertarFila()`, `duplicarFila()`, `moverFila()` (bajar r bajo t si ninguna de (r, t] la nombra; subirla si no nombra lo que
  salta) y `eliminarFila()` con `motivoParaNoEliminar()` (la usa otra fila, la hoja `nodosDelDiseno()` o la tarjeta `NombradoPorLaTarjeta`).
- `cambiarTipo()` y `cambiarDecimales()` se aplican sólo si `validarFormula()` sigue valiendo.
- **Bandas y tipos de cambio** (`bandas.ts`, `buckets.ts`, `total-de-la-formula.ts`): el tc de una banda es una fila `tipo_cambio` con su
  bucket (`bucketPara()`); con modos no se crean buckets (los modos llenan exactamente los de la fórmula); sin modos, `sinBucketsSueltos()`.
  `SUMA(<banda>)` guarda las filas de entonces: cambiar una banda recompila quien la nombra (`sumasDeBandaAlDia()`) o no entra.
- `deDondeSale()` usa etiquetas, nunca ids. La unidad de ejemplo: un modo que no cubre un bucket da `no_calcula`.

## Tipos de cambio y modos

- Los tipos de cambio son **una lista de la empresa** (`tipos_cambio`, `tipos_cambio_historial`, permiso `empresa.tipos_cambio.gestionar`; el ⚙
  es `tipo_cambio_guardar`, para todos los orígenes). **La cotización congela** los que usó. Publicar no comprueba que exista la clave de cada
  nodo `tipo_cambio`: `cotizacion_evaluar()` lo da como faltante.
- **Un modo** lo declara el diseño y se guarda en `cotizaciones.modo_tc`; el motor lo recibe como `{ buckets, total_en }` (`ModoDeCambio` en
  `entities/formula.ts`): otro mapa, no otra cuenta. Límite: `cabecera.moneda_bs` es la de la versión, no la del modo (hoy todo es USD → BOB).

## El diseño de la hoja (D7)

`formulas.diseno` (jsonb), versionado y publicado con la fórmula (cambiarlo publica la N+1). Lo validan `validarDiseno()`
(`entities/validar-diseno.ts`, sobre el Zod de `entities/diseno.ts`) y `validar_diseno()`, con el juego `entities/casos-de-diseno.json`.
**Declarativo:** nada de CSS, clases, HTML ni hex. Forma: `{ cabecera: {modos[], ver_total_bs, …aspecto, modo_por_defecto?,
ver_total_bs_por_defecto?, modos_visibles?}, secciones[], tarjeta_total: {nodo, secundarios[]}, avanzado?: {fila} }`.

- **`cabecera.modos[]`** `{clave, nombre, buckets: [{bucket, nodo}], total_en}`: nombran nodos `tipo_cambio` y llenan **exactamente** los
  buckets de la fórmula; sin `total_en` no hay modos. `modo_por_defecto` (sin él, el primero), `ver_total_bs_por_defecto` y `modos_visibles`
  son de la cotización nueva y del encabezado: una guardada abre con lo suyo y su modo se dibuja aunque no sea visible.
- **`secciones[]`:** `presentacion` (`principal`/`avanzado`, juntas en «Avanzado»), `posicion`, `nivel_ver?`/`nivel_editar?` (los heredan
  sus ítems), `alineacion?` (`arriba`/`abajo`, el valor por defecto de sus piezas: en una sección más alta que ellas, abajo las pega al
  borde inferior; sin ella, arriba), `items[]`.
- **Cada ítem de una sección principal** lleva su `alineacion?` (sin ella, la de su sección; en una avanzada no cuenta). Con piezas de los
  dos lados, dos grupos de filas (`gruposDeLasFilas()`): las de arriba, lo que sobra y las de abajo; el DOM y el Tab, en ese orden. La
  `posicion` guardada no cambia: la fila dibujada sale de `filaDibujada()`. Donde apila, o en par, no hay grupos.
- **La rejilla** (`docs/GLOSARIO.md` › «Rejilla de la hoja»): `posicion: {columna 1–12, fila 1–200}`; **los huecos se respetan y nada se
  corre solo**. Desde 64 rem de hoja manda lo guardado; debajo, una sección que no llega a su
  corte (`corteDeLaRejilla()`: 16 rem por pieza) apila en orden de lectura, el del DOM.
- Un diseño sin `posicion` es de flujo y se lee en la rejilla con el mismo dibujo (`disenoEnRejilla()`, espejo `_diseno_en_rejilla()`);
  ninguna versión guardada se reescribe.
- **`items`:** `celda` (`nodo`, `ancho`, `secundario?`, `ayuda?`, `nivel_ver?`, `nivel_editar?`; **el par porcentaje-monto es una sola
  celda** con `secundario`; el candado se deriva y siempre dice su motivo); `atajos` (un `tabla` sobrescribible, su `columna`, hasta 12
  `filas`); `variante` (obligatoria si hay variante); `interruptor` (`efecto` `habilita`|`muestra`; toda bandera que condiciona o pide un
  dato tiene el suyo); `subtotal`; `total` (la tarjeta del total como pieza, sin `nodo`; sin ella va sola sobre «Avanzado»); `vehiculo` (la tarjeta del vehículo,
  `docs/GLOSARIO.md` › «Lugar del vehículo»; sin `nodo`; sin ella va arriba de las secciones).
- **`ayuda`:** de 1 a 8 bloques (`docs/GLOSARIO.md` › «Bloque de la ayuda»): `titulo`, `texto` (sólo saltos y `**negrita**`), `enlaces` (1 a 5,
  `https://`) y hasta 3 `tabla` (`{tabla, columnas?: [{columna, llena?}], resaltar?}`). La forma vieja `{texto, enlaces?}`|`{tabla}` se lee
  como bloques (`ayudaEnBloques()`, espejo `_diseno_bloques_de_la_ayuda()`).
- **El aspecto** (`docs/GLOSARIO.md` › «Aspecto»): claves planas de escalas cerradas; lo dibuja la hoja, no el PDF ni la tarjeta.
- **`tarjeta_total`:** el total y sus `secundarios` (`aparte`). Un nodo aparece a lo sumo una vez; nivel efectivo: el del ítem, el de su
  sección o `todos`. El diseño no lleva `solo_en`. **El tono de una celda:** su `tono` (del catálogo) o, sin él, el de su grupo
  (`definicion.grupos[].tono`); sólo en la hoja, no en la tarjeta ni el PDF. Lo resuelven `_cotizacion_hoja()` y su espejo `celdaDe()` (el lienzo).

### Las reglas

**Primero `forma`** (el Zod; también la de la posición y la de cada bloque); **después `demasiados_items`** (≤ 40 sumando secciones,
`MAXIMO_DE_ITEMS_DEL_DISENO`, `_diseno_maximo_de_items()`: el borrador lo admite, publicar no); **después las reglas cruzadas** (lista en
`entities/motivos-de-diseno.ts`; `donde` = nodo, sección, modo, grupo o `cabecera`), en pasadas de orden fijo que fija el juego común: modos,
lo que la cabecera trae por defecto, secciones con las piezas `total` y `vehiculo` y **la geometría** (`validar-diseno-rejilla.ts`:
`pieza_fuera_de_la_rejilla`, `piezas_se_pisan`), tarjeta, atajos, cobertura, `tono_inexistente` (grupos, cabecera, secciones y celdas) y la
ayuda (`revisarAyudas()`, espejo `_diseno_ayudas()`). No obvias:

- `ayuda_enlace_no_https`: `URL_DE_ENLACE` (`^https://[!-~]+$`), la misma clase en JS y en Postgres.
- `ayuda_tabla_inexistente` y `ayuda_columna_inexistente` corren **sólo con el catálogo** (publicar a mano, `_tablas_del_catalogo()`); en el
  borrador, la N+1 de una tabla, el ⚙ y revertir no.
- `nivel_no_admitido` (total, `aparte` o variante con ver distinto de «todos») y `editar_sin_ver` (**ver abierto con editar restringido vale**).
- Una `constante` auxiliar de un número del texto de su fila no pide celda (`nodo_sin_seccion` no la nombra).

`validar_diseno(def, diseno, niveles, retirados, tonos)`: STABLE, invoker, `search_path` vacío, 22023 con la regla en DETAIL y `donde` en HINT;
la definición llega ya validada.

### En la base

- **`formulas.diseno` y `formulas.visibilidad`:** nulas sólo en un borrador; publicar exige el diseño (`diseno_faltante`, check
  `formulas_publicada_con_diseno`). `_diseno_en_rejilla()` la llaman primero `_diseno_forma()`, `validar_diseno()` y `_cotizacion_hoja()`.
- **Guardar** valida sólo la forma del diseño. **Publicar** (`formula_publicar()` →
  `_publicar_formula()`; el ⚙ y revertir → `_publicar_version()`): borrador `for update`, tonos `for key share` (`_tonos_de_grupos()`,
  `_tonos_del_diseno()`, que cuenta también las celdas), validación entera (`_preparar_publicacion()`) y compila `visibilidad`.
  `validar_diseno()` lee las secciones una vez a una variable (un jsonb TOAST se relee en cada `->`).
- **Una clave nueva del aspecto de la sección** va en el Zod (`entities/diseno.ts`), en `_diseno_forma()` con su marca y su mutador del corpus,
  en la copia de `_cotizacion_hoja()`, en `hoja-esquema.ts`, en `CLAVES_DE_LA_SECCION` y en `campo-del-rechazo.ts`: si falta una, la hoja no la recibe.
- **`visibilidad`** = `{nodo: {ver, editar}}` con claves de nivel (`_compilar_visibilidad()`); total y `aparte` con `ver: todos`; lo no
  dibujado, `{ver: todos, editar: null}`.
- **Colores** (tabla `tonos`, hasta 48): sólo por `tono_crear`/`_guardar`/`_eliminar`; la paleta se deriva del hex en la base
  (`_color_derivar`, espejo `derivarColores()`) con AA garantizado; uno en uso (también sólo por una celda) no se elimina (23503,
  `_tono_en_uso()`).
- La fórmula sólo la lee `cotizaciones.configurar`; `formula_auditar()` no copia `definicion`, `params`, `diseno` ni `visibilidad`.

### La ayuda en el Live

Cada bloque de la ayuda dice qué no se ve con el Modo Live encendido (`docs/GLOSARIO.md` › «Ayuda en el Live»); sin esas claves todo se ve.
Va en el diseño, versionado con él (marcas D111–D114 de `_diseno_forma_item()`).

- **La hoja:** `_cotizacion_hoja()` manda en cada tabla su `indice` (el lugar del bloque en el diseño) y `columnas_ocultas_en_live`; nunca
  las filas ni el título del Live. Con la cookie del Live, el servidor de Next arma la ayuda sin lo oculto (`ayudaDeLaHoja(crudo, live)`): sin
  los bloques ocultos ni las columnas ocultas de una lista, sin `id` (no se edita desde la ayuda) y sin la celda si no queda ningún bloque.
- **La tabla:** con el Live, el navegador la pide con `p_nodo` y `p_bloque`; `cotizacion_tabla()` lee ese bloque en el diseño de la versión que
  resuelve y quita las filas ocultas (igualdad de jsonb de `valores`, antes del tope de 1.000) y las columnas ocultas, y nombra la tabla con
  `titulo_en_live`. Un bloque que no es de esa tabla o una celda que no se ve es 42501; uno solo de los dos parámetros, 22023.
- **Una fila se reconoce por sus valores:** editar una fila oculta la vuelve otra, que se ve; el inspector avisa las que faltan.
- El PDF y la imagen de la tarjeta no dibujan la ayuda.

### Fórmulas del origen

- **Un origen tiene una o más fórmulas con nombre** (`formulas_del_origen`, nombre único sin distinguir mayúsculas, también entre archivadas),
  cada una con su borrador, versiones (`formulas.formula_del_origen_id`), diseño y plantilla (`plantillas_tarjeta.formula_del_origen_id`); las
  FK son compuestas con `origen_id`. Se lee con `cotizaciones.configurar`; se escribe sólo por RPC.
- **La activa** (`formulas_del_origen_activa_unica`) es la que se cotiza (`_publicada_de_la_activa()`): siempre con publicada, no archivada.
- **La de trabajo** (RPC sin `p_formula_del_origen`): la activa; si no, la más nueva sin archivar; si no, guardar crea «Fórmula». Con un id de
  otro origen, 42501; archivada, 22023 `hint formula_del_origen`.
- `trg_fdo_asignar`: la primera publicada de un origen sin activa la activa, y cuelga de la de trabajo lo insertado sin fórmula (corre también
  con `session_replication_role = replica`).
- **«Guardar con la N»** vale hasta 24 h después de que la versión fue reemplazada (otra versión o `desactivada_en`, lo primero).
- **Las RPC** (permiso antes del candado; las de una existente con `actualizado_en` esperado y `_conflicto_de_edicion()`; candados
  `formulas:` y `plantillas:` del origen): `formula_del_origen_crear` (en blanco o copia; **nace como borradores, sin versión**; idempotente
  por id; tope 50; una copia de otro origen usa o crea sus tablas y queda `copiada_de_otro_origen` hasta que existan sus datos del vehículo),
  `_renombrar`, `_archivar`, `_eliminar` (sólo si nunca estuvo activa ni cotizó), `_activar` (publica los borradores de fórmula y tarjeta y
  apaga la anterior con `desactivada_en`; un error corta todo).
- En pantalla la elegida va en `?formula=<id>` y toda lectura y escritura lleva **el id de la URL** (`leerLaFormulaDelOrigen()`).

### Versiones

- **Una serie por fórmula del origen:** a lo sumo un borrador y una publicada (`formulas_borrador_unico`, `formulas_publicada_unica`);
  publicar archiva la publicada. Todas toman el candado `formulas:<origen>` después del permiso (42501 antes de PT409) y comparan la esperada
  después.
- **`formulas.version_origen_id`:** la publicada de la que partió el borrador; si ya no es la publicada, publicarlo da PT409. Nula: no compara.
- **El ⚙** (`formula_cambiar_constante`) y **el ⚙ de la cabecera** (`formula_cambiar_cabecera`, las tres claves por defecto juntas)
  publican la N+1 desde la publicada **sin tocar el borrador**; el mismo valor da 22023.
- **Revertir** (`formula_revertir(origen, versión, nota, publicada_esperada)`): la N+1 como copia de una **archivada** (con su diseño); un nivel
  retirado da `nivel_retirado`.
- **Los conflictos dicen quién, cuál y cuándo** (`_version_publicada_por()`) y se muestran tal cual. `formula_guardar_borrador` **sin hora
  crea** (con borrador, PT409) y **con hora pisa** sólo el suyo; descartar y publicar igual. La app manda siempre las esperadas; la base acepta
  la nula (excepción a `.claude/rules/migraciones.md`).

### La cotización aprobada

Cada vehículo tiene a lo sumo una: la fila de `cotizaciones_aprobadas` (PK `vehiculo_id`, `cotizacion_id` único) con su **primer resultado**
congelado (`monto` = `totales.usd`, `moneda`; `_cotizacion_primer_resultado()`, espejo `entities/primer-resultado.ts`) y copias de `origen_id`,
`creado_por`, `lead_id` para su policy (espeja «cotizaciones: leer»). Tabla aparte: `authenticated` lee `vehiculos` entera.

- **La final es la aprobada:** con una final viva y no `invalida` (la activa antes que la reportada), la aprobada es ésa: marcarla o crearla
  la aprueba (aunque quien marca no tenga `cotizaciones.aprobar`), aprobar otra da 23514 `hint hay_final` y quitarla devuelve la anterior.
- **La regla única** (`_aprobada_reponer(vehículo)`): primero la final; si no, activa = con ese vehículo, fuera de la papelera, no
  `invalida`. Si la fila apunta a una activa, se queda; si no, pasa a **la más antigua activa** por `(creado_en, id)`. Restaurar o
  reactivar no le quita la marca a quien la tiene.
- **Quién la mantiene:** `trg_cotizacion_aprobada_anotar` anota los vehículos tocados en un GUC (también al cambiar la `clase`) y
  `trg_cotizaciones_aprobadas_al_confirmar` (diferido) los repone **al confirmar**, con su candado en orden de id: ninguna RPC devuelve si
  quedó aprobada. La siembra de volumen llama `_cotizaciones_aprobadas_rellenar()`.
- **`cotizacion_aprobar(id, versión esperada, p_hacerla_publica)`:** ver y `cotizaciones.aprobar` del origen antes de tomar nada; sin vehículo
  22023; inválida 23514; candados vehículo `for key share`, cotización, aprobada; vuelve a mirar y exige la versión sin moverla. Devuelve
  `{cotizacion, anterior}` (`anterior` sólo si quien aprueba la ve y puede aprobarla).
- `cotizaciones_aprobadas.vehiculo_id` **no tiene FK a `vehiculos`**: el `key share` al confirmar cerraría un ciclo con la papelera. Candados
  en el orden común lead → vehículo → cotización → aprobada.

## Niveles de acceso

- **Un nivel** es una fila de `cotizaciones_niveles` (sembrada «todos» y «costos»); salvo «todos», da dos permisos por origen,
  `cotizaciones.nivel.<clave>.ver|editar`. Al publicar, el diseño se compila a `formulas.visibilidad`, lo único que lee la base.
- **Lo que no se ve no viaja:** la tarjeta y el PDF leen sólo lo del nivel «todos» (`cotizacion_tarjeta`, `validar_plantilla`). El primer
  resultado de la aprobada viaja a todo el que ve la cotización. El inventario de `cotizaciones-visibilidad.sql` registra toda función que
  pueda devolver el snapshot o `formulas.*`.
- **Límite:** un nodo restringido, único oculto de una suma visible, se deduce restando; el editor del diseño lo avisa.
- `niveles_con_uso()` da las banderas de uso: la UI no razona por clave. En TS un permiso de nivel se reconoce con `esClaveDeNivel()`.

### En la base

- `cotizaciones_niveles`: la clave sale del nombre, no cambia ni se desambigua (23505); **tope 10** contando «todos» y retirados.
- Los permisos (`permisos.nivel_clave`, `por_origen`) nacen con el nivel concedidos a `dueno`; los atan `permisos_nivel_check`, una FK
  `on delete restrict` y `trg_nivel_con_permisos` (diferido).
- RPC (`equipo.roles.gestionar`): `nivel_crear` (idempotente), `nivel_renombrar`, `nivel_retirar`, `nivel_restaurar`, `nivel_eliminar`
  (`for update` **antes** de mirar el uso; con uso, `nivel_en_uso`). Publicar toma los niveles `for key share`: ninguna versión nombra un
  nivel inexistente.
- **`_nodos_visibles(formula_id)`** → `(nodo, editar)`: **un nivel sólo estrecha.** `ver: todos` con `cotizaciones.ver`; `ver: X` con eso
  **y** `cotizaciones.nivel.X.ver`; se edita con `cotizaciones.crear`/`editar` y, si `editar` no es «todos», `cotizaciones.nivel.Y.editar`.
  Lo que la visibilidad no nombra sólo llega a `cotizaciones.configurar`. Usa los permisos reales: «Ver como» no cambia la base.

### En la base

La lectura de una cotización: lo que quien llama no ve no viaja.

- **Ningún grant de lectura** a `cotizaciones.valores|fuentes|totales|tipos_cambio` ni a `cotizaciones_revisiones.diff` (una columna nueva
  nace sin grant); `cotizacion_auditar()` las quita de `actividad`.
- **El recorte** (`_cotizacion_contexto`, `_cotizacion_recorte`): `valores`, `estados`, `fuentes` de `_nodos_visibles` más total y `aparte`;
  `totales.bs|usd|suma_usd` siempre; un grupo sólo si se ven todos sus nodos y su `bs` sólo si ningún tc está restringido para quien lee;
  `faltantes` ocultos sólo marcan `hay_faltantes_ocultos`.
- `cotizacion_leer(id)`: `puede_cotizacion` (inexistente, papelera o no vista: el mismo 42501) y el recorte de SU versión.
- `cotizacion_evaluar` **no es un oráculo:** un input oculto da el error de uno inexistente; un override oculto vuelve `nodo_inexistente`.
- `cotizacion_revisiones()`: por cursor, cada `diff` recortado; `leads` nombra los de los `diff.lead_id` de la página que quien lee ve;
  `restaura`, la revisión que restauró (id y fecha).
- `cotizacion_tabla(clave, cotización | origen, abierta?)`: sólo las columnas que leen los nodos visibles, de SU versión.

### Quién escribe una cotización y cómo

**Nadie escribe `cotizaciones` ni `cotizaciones_revisiones` con `insert`/`update`/`delete`**: sólo las definer `cotizacion_crear()`,
`cotizacion_guardar()`, `cotizacion_restaurar_revision()`, `cotizacion_encima()`, `cotizacion_marcar_final()`, `cotizacion_quitar_final()`,
`cotizacion_moderar()`,
`cotizacion_privada_cambiar()`, `cotizacion_retocar_tarjeta()`, la papelera y los triggers `cotizacion_revision()`, `cotizacion_contadores()`,
`cotizacion_auditar()`.

**`cotizacion_crear(id, origen, lead, entradas, abierta, vehículo?, vehículo_nuevo?, modo_tc?, clase, con_la_abierta, ver_total_bs, titulo,
titulo_manual, privada)`** calcula sobre la publicada de la activa y devuelve lo recortado (`_cotizacion_respuesta()`) con `repetido`. Orden:

1. `cotizaciones.crear` y `cotizaciones.ver` del origen (una final, también `cotizaciones.final.gestionar`).
2. **El intento** (`p_id`): candado por id; si existe y es mío, de este origen y viva, vuelve con `repetido: true`; uno ajeno no se mira
   (42501 en el `insert`: no es sonda). Después, la hoja abierta.
3. **Lead** obligatorio (22023 `lead`) salvo `cotizaciones.crear.sin_lead`, nunca en una final; visible (`leads.ver`), `for key share`.
4. **Vehículo** obligatorio salvo `cotizaciones.crear.sin_vehiculo`, siempre en una final; visible. **Título:** manual si llega texto y
   `p_titulo_manual`; hasta 120 (`titulo_largo`); si no, el del vehículo; sin ninguno, 22023 `hint titulo`.
5. La fórmula `for share` (tres vueltas y PT409). 6. `p_modo_tc` y `p_ver_total_bs` (`_cotizacion_ver_total_bs()`).
6. **Lo tipeado** (`_cotizacion_tipeado()`, compartido con evaluar y guardar): visible y no editable → 42501 `nodo_no_editable`; oculto o
   inexistente → `nodo_inexistente`; `variante_sin_eleccion`.
7. **El cálculo:** un override descartado en un nodo visible se rechaza; se guardan `valores` y `fuentes` **enteros**. `total_base` en la
   moneda base (`USD`|`BOB`; `total_sin_valor`, `fuera_de_rango` en `numeric(18,2)`). 9. `insert` (`cotizaciones_final_por_vehiculo` da 23505).

### Cómo se guarda

**`cotizacion_guardar(id, intento, actualizado_en_esperado, entradas, modo_tc, titulo, notas, vehículo, ver_total_bs, titulo_manual, lead)`**
es la única edición: calcula con SU versión y SUS tipos de cambio y recibe el **estado entero** de lo editable (nulo es un valor; en
`ver_total_bs`, `ver_total_bs_falta`); lo que no viene en `entradas` queda sin tipear. Se editan `modo_tc`, `ver_total_bs`,
`titulo`/`titulo_manual`, `notas`, `vehiculo_id` (poner o cambiar, no quitar; una final no lo cambia) y `lead_id` (`p_lead`: nulo no lo toca;
poner o cambiar sólo en una preventa, si no 23514 `final_bloqueada`; visible con `leads.ver` y vivo antes y después de su candado, si no 22023
`lead`; en una hermana, sólo en par: `lead_de_la_hermana`); nunca `tipos_cambio` ni `clase`.

- **Orden:** permiso (`_cotizacion_puede_guardar()`, antes y después del candado: preventa `ver` y `editar`; final `ver` y
  `final.gestionar`); candados, intento, versión y validaciones; armar con SU versión, `_cotizacion_tipeado()`, `_cotizacion_conservar()`;
  `evaluar_formula()` y `_cotizacion_guardable()`; si nada cambió, no escribe.
- **Una final no se edita** (glosario: «Final bloqueada»): guardar y retocar dan 23514 `hint final_bloqueada`, después del permiso y antes
  de los candados, el intento y la versión, y otra vez con la fila tomada. Lo demás (comentarios, comprobantes, cotizar encima…) sigue.
- **Lo que quien llama no edita se reconstruye** de lo guardado (`_cotizacion_entradas_de()`): lo oculto se conserva byte a byte. Lo derivado
  se recalcula: **límite aceptado**, lo oculto que se deriva de lo visible cambia con lo visible.
- **El intento** (uuid del cliente por guardado, en `cotizaciones_revisiones.intento` con la `huella`): repetido con los mismos datos devuelve
  lo guardado sin PT409; con otros, `intento_reusado`. Ni `intento` ni `huella` se leen.
- **La versión** (`actualizado_en`, la sella `cotizacion_version()`; no se mueve con favoritos ni reportes): vieja, `_conflicto_de_edicion()`.
  La revisión guarda sólo lo que cambió; `_cotizacion_diff_recortado()` recorta al leer sin delatar un grupo oculto.
- **«Desactualizada»** sólo al crear: otra publicada (**por id**) o una tarifa cambiada da PT409 `detail desactualizada` (`hint formula` o
  `tipo_cambio`). **«Guardar con la N»** = `p_con_la_abierta`: la versión y las tarifas de la apertura, con la hoja abierta hace < 24 h.
- **Candados:** los leads (el actual y el nuevo) y después los vehículos (el actual y el nuevo) `for key share`, cada par en orden de id;
  al final la cotización `for no key update`. La copia del lead en la aprobada la refresca su trigger diferido al confirmar.
- **Restaurar una revisión** (`cotizacion_restaurar_revision(id, revisión, actualizado_en_esperado, intento)`): lo de justo después de esa
  revisión, deshaciendo los `diff` más nuevos (`_cotizacion_estado_en_revision()`, tope 500; más atrás o un `diff` incompleto: 22023
  `revision_no_restaurable`), escrito por `cotizacion_guardar()` con su versión e intento: una revisión nueva con `restaura_revision`. Sólo
  lo que quien restaura ve y edita (`parcial` si algo más quedó distinto; `sin_cambios` sin revisiones después); nunca lead ni vehículo.
  Antes de confirmar, `cotizacion_restaurar_efectos(id, revisión)` da lo que cambiaría, con el mismo recorte y sin escribir.

### La lectura que abre la hoja

**`cotizacion_hoja(origen)`**: UNA lectura con el diseño publicado de la activa **recortado al nivel de quien mira**; no lee `cotizaciones`.
Permiso antes de nada (`crear` y `ver`); sin publicada `{estado: 'sin_publicar', origen, puede_configurar}`; si no, `{estado: 'lista', formula,
abierta_en, abierta, cabecera, secciones, tarjeta_total, tonos}` (más `par` con variante en par).

- **`cabecera`** = `{modos, ver_total_bs, moneda_bs, ajustes}` + aspecto y las claves por defecto tal cual (la hoja calcula lo efectivo:
  `modoInicial()`, `verTotalBsAlAbrir()`, `modosDelEncabezado()`). `ajustes` = `cotizaciones.configurar` y algún modo: la base decide.
  `moneda_bs`: la `moneda_a` del tc activo de `total_en`, o `null`; **nula no quiere decir sin Bs** (el Bs sale de cada bucket), pero la hoja
  no ofrece «Ver total Bs» y guarda falso.
- Un ítem viaja si su nodo es visible; una sección, si le queda alguno. **Nunca viajan** `de`, `texto`, `match` (salvo `dato_del_vehiculo`),
  `sobre`, `sugerido_de`, `descripcion`, los grupos ni los `buckets`/`total_en` de un modo.
- **`tarjeta_total.ayuda`** = `{texto, suma?, parcial?}` (glosario: «Ayuda del total»), la única `descripcion` que viaja: la del nodo del total
  (sin ella no hay `ayuda`). `suma` (los sumandos de su `de` que la hoja de quien mira dibuja como celda o subtotal) y `parcial` (hay más que no
  se listan: sin celda, de un nivel que no ve o una auxiliar del compilador) sólo si la tarjeta tiene `secundarios`, el total es una `suma` y no hay par.
- **`dato_del_vehiculo`** (`_hoja_datos_del_vehiculo()`): qué columna de una `tabla` visible casa con qué dato del vehículo.
- **Una celda:** `nodo`, `etiqueta`, `tipo_nodo`, `formato`, `ancho`, `tono` (el suyo o el de su grupo), `editable` (`_nodos_visibles()` **y** acepta valor),
  `motivo` (`se_calcula`, `del_vehiculo`, `nivel` con el nombre, `no_se_edita`), `ajustes` (constante con `configurar`; tc con
  `empresa.tipos_cambio.gestionar`), `ayuda` (bloques; uno de tabla viaja si quien mira la lee), `solo_en` y `condicion`/`requerido_si`
  **sólo si su bandera se ve**. La hoja vuelve a exigir `URL_DE_ENLACE` antes de un `href`.
- El modo va por clave (`_cotizacion_modo()`); la app no manda `p_modo`.

### La hoja abierta

`abierta` = `<fórmula>.<µs>.<huella>.<HMAC-SHA256>` (persona, origen, versión, hora y huella de las tarifas; clave en Vault
`cotizacion:abierta`): opaca para la pantalla, viaja en cada recálculo y guardado; inválida, 22023 `abierta_invalida`.

- **Huella de las tarifas** (`_cotizacion_huella_tarifas()`): los tc de la versión a la hora de apertura (lo que la hoja vio).
- `cotizacion_crear`: versión no publicada → PT409 `desactualizada` o, con `p_con_la_abierta`, la toma `for share` (24 h siempre); huella
  distinta → PT409 (`tipo_cambio`) o 22023 `abierta_tarifas`.
- `cotizacion_evaluar` por origen calcula con la versión y tarifas de la abierta (`abierta_vencida`, `abierta_no_disponible`);
  `cotizacion_tabla` por origen, con la versión de la abierta (`_cotizacion_tabla_version()`).

### La hoja de una guardada y cotizar encima

`cotizacion_hoja_guardada(p_id)` (quien la ve; si no, el 42501 de `cotizacion_leer`) devuelve la fila y el snapshot recortados, el diseño de
**SU versión**, `puede_guardar` (sin él ninguna celda editable, motivo `no_se_edita`), `publicada`, `vence_el`/`vencida` (por día, en la zona
de la empresa + `ajustes_empresa.vigencia_dias`), `anterior`, `encima` (`{"oculta": true}` si no se ve) y `puede_cotizar_encima`. Lo pisado sale
de `fuentes` (`entradasDeLoGuardado()`) y su «Calculado» es lo de hoy.

**`cotizacion_encima(p_id, p_anterior)`** crea en el acto otra preventa con `cotizacion_padre_id`, `version` + 1, lead y vehículo de la
anterior, la publicada de la activa y las tarifas de hoy; **una viva por anterior** (`cotizaciones_encima_unica`). Orden: ver la anterior
(antes que todo), permisos, lead, intento, candados lead → vehículo → anterior (se retoman si cambiaron), `ya_tiene_encima` (PT409), publicada
`for share`, total. Se lleva (`_cotizacion_lo_que_se_lleva`) lo tipeado que sigue, **también lo oculto**, la variante y el modo si siguen,
título, notas y retoques; `descartados` (`_cotizacion_descartados`) cuenta sólo lo visible que se pierde. También se cotiza encima desde
«Compartir la cotización» con el «+», para toda preventa o final con `puede_cotizar_encima` y sin el aviso de versión: el panel recibe
`encima` en sus datos (`encimaParaCompartir()`, de la misma hoja).

**La pantalla `/cotizaciones/[id]`** calcula por su cotización (`DeDondeCalcula`; nunca `p_origen` ni `p_abierta`); si el recálculo no da
lo guardado (`difiereAlAbrir`), lo avisa. La versión viaja como el texto de la base (nunca `Date`: pierde µs). **Otro vehículo** en una preventa vive en `?vehiculo=`: `cotizacion_evaluar(p_cotizacion,
p_vehiculo)` calcula sin escribir (en una final, `llamada_invalida`); guardarlo rehace el título automático, mueve `vehiculos.cotizado_en` y
deja `diff.vehiculo_id`, con los títulos **resueltos al leer** con la RLS de quien mira (nunca copiados a la revisión).

### Marcar final

**`cotizacion_marcar_final(id, p_lead, p_vehiculo)`** (a lo sumo una activa por vehículo, `cotizaciones_final_por_vehiculo`):

1. **Completa lo que le falta** (`p_lead`, `p_vehiculo`; sin él, 22023 `hint lead` o `vehiculo`; de otro origen, `detail
vehiculo_de_otro_origen`; el pedido que no se puede usar, 42501 `hint` del campo; distinto del que tiene, `hint ya_tiene`). No recalcula ni toca el título.
2. Sin candado: `cotizaciones.final.gestionar`, el lead (también el pedido) en la cartera con `leads.editar` y poder mandar a la papelera
   las demás vivas (42501).
3. Candados lead `for no key update` → vehículo `for key share` → en una pasada por id las vivas y su hermana (orden de vincular y de la
   papelera; convive con `trg_vehiculo_cotizado`, el único que escribe `vehiculos.cotizado_en`); si algo cambió, otra vuelta (a la tercera,
   PT409).
4. `_final_aplicar`: la final anterior baja a preventa, c pasa a final con lo completado y es la aprobada, las preventas van a un lote de
   la papelera, el lead pasa a la clase cliente y queda la **anotación** (`cotizaciones_final_anotaciones`) para quitarla.

Una final ancla el vehículo (`'cotizacion_final'`, `vehiculo_vincular` y `_vehiculo_motivo_de_bloqueo`: 23514).

`cotizacion_final_efectos(id, p_lead, p_vehiculo)` lee, para el diálogo, lo que hará marcarla o quitarla (pide ver y la clave; en una final, además editar a su lead); no
escribe ni decide: al confirmar la base vuelve a mirar todo.

### Crear una final

`cotizacion_crear(…, p_clase := 'final')`: mira sin candado (`_final_crear_mirar`: otra final activa es 23505, no se reemplaza), toma los
candados de marcar y aplica `_final_aplicar`. No hay otra vuelta.

### Quitar la final

**`cotizacion_quitar_final(id, actualizado_en_esperado, motivo)`** (glosario: «Quitar la final») baja la final a preventa y deshace lo que
hizo marcarla. Devuelve `{restauradas, no_restauradas, comprobante_anulado, lead_clase, sin_anotacion, actualizado_en}`.

1. Sin candado: ver, `cotizaciones.final.gestionar` del origen y el lead en la cartera con `leads.editar` (42501), motivo de 1 a 500
   (22023 `hint motivo`), que sea la final (22023 `hint no_es_final`) y la versión.
2. Candados: los leads por id → vehículo → la final y su hermana → el lote → la aprobada → el comprobante (el orden de marcar, aprobar y
   restaurar). Con todo tomado vuelve a mirar (PT409; otro quitar que ganó, `no_es_final`).
3. Con su **anotación**: el lote vuelve si sigue pendiente (lo que no puede, en `no_restauradas`); el lead, a su tipo anterior si sigue
   cliente y sin otra final viva; la aprobada, a la anterior si sigue viva, del vehículo, no inválida y pública. El comprobante vigente se
   anula con el mismo motivo (`_comprobante_anular_nucleo`).
4. La revisión lleva su `detalle` (lo devuelve `cotizacion_revisiones()`), igual que la actividad `cotizacion.final_quitada`: el motivo y el
   comprobante, nunca los conteos ni la clase del lead (se cuentan con lo que ve quien quita: sólo los recibe él). La anotación se borra.

No deshace el vínculo ni la marca privada. Una final de antes de la anotación tiene una parcial (`con_anotacion = false`, el lote sólo si se
identificó con certeza): quitarla devuelve ese lote y dice `sin_anotacion`.

### Cotizaciones privadas

Una **cotización privada** (`cotizaciones.privada`) la ven sólo quien la creó y quien tiene `cotizaciones.privadas.ver` del origen; para el
resto **no existe**: la regla va en la policy «cotizaciones: leer», en `puede_cotizacion()` y en las copias de las definer
(`_cotizaciones_ids_por_titulo`, buscador, relacionados, actividad, papelera: `_cotizaciones_papelera_lote_json`,
`cotizaciones_papelera_listar`, `cotizaciones_papelera_lote`, `papelera_listar`).

- Sólo quien la creó la cambia: al crear (`p_privada`, en el mismo `insert`) o con **`cotizacion_privada_cambiar(id, privada, versión)`**
  (candados vehículo, ella y su hermana, la aprobada). Una final o la aprobada no se hacen privadas (23514; `cotizaciones_final_no_privada`).
- La hacen pública aprobarla (`p_hacerla_publica`, si no 22023 `hint privada`) y marcarla final. `_aprobada_reponer()` elige sólo públicas.
  Las hermanas comparten la marca; cotizar encima la hereda; una privada no mueve `vehiculos.cotizado_en`.

## Cotizaciones hermanas (la variante en par)

Con una variante `en_par` (glosario: «Variante en par», «Cotizaciones hermanas») guardar crea dos cotizaciones, una por opción, unidas por
`hermana_id`.

- **Qué va en par** (`nodosEnPar()` de `entities/en-par.ts`, espejo `_nodos_en_par()`, juego `casos-de-en-par.json`): regla estática; un nodo
  va si tiene `solo_en` o nombra la variante o algo que va; la variante y los tc nunca.
- **Lectura:** `par` a todo el que abre (aunque su nivel esconda la variante) y `en_par` en cada celda.
- **Calcular:** `cotizacion_evaluar(…, p_opcion)` (`variante_en_par`, `sin_par`, `opcion_invalida`). **Crear:**
  `cotizacion_crear_en_par(p_ids, …)` llama a `cotizacion_crear` por opción con `importadora.en_par` (la segunda, +1 µs: la primera nace
  aprobada); sin ese ajuste es `cotizar_en_par`. **Guardar:** `cotizacion_guardar_en_par` (`no_son_hermanas`; vehículo y lead, comunes; si una cambió, PT409
  y no se guarda ninguna). **Encima:** `cotizacion_encima_en_par`.
- **Título** «<título> · <etiqueta>». **Invariante** `trg_cotizaciones_hermanas` (diferido): mismo lead, vehículo, origen y versión (23514).
- La papelera mueve la hermana al mismo lote.

## Lo que se guarda en una cotización

`formula_id` (recalcular o editar usa **esa** versión), `valores` (todos los nodos; el `opcion`, su clave; inactivo, 0), `fuentes`,
`tipos_cambio` congelados, `totales`, `titulo`/`titulo_manual`, `tarjeta_retoques`, `hermana_id` (purgar una la pone nula en la otra sin mover
su versión). El snapshot sale sólo por `cotizacion_leer()` recortado; `calculados` no se guarda.

## Binding con la XCell

Cada `input`, `constante`, `tipo_cambio`, nodo sobrescribible y cálculo con celda es una `XCell` (el par es una): `value` de `valores[id]`,
`suggested`/`overridden` de `fuentes[id]`, `disabledReason` de los `estados`, ⚙ (`hasSettings`) según `ajustes`. El ⚙ cambia el valor global
(N+1); «Aplicar también a esta cotización» es el único puente a la abierta. La celda no valida rango ni permisos (`src/shared/ui/xcell/CLAUDE.md`):
**la hoja traduce** (editar el % quita el override del monto; ↺ quita los dos). `secundario.como` decide cuál lado se lee primero
(`secondaryProminent`). Lo pisado sale de lo escrito (`ladoPisado()` de `entities/binding-pisado.ts`). «Cotizar encima» sale con `puede_cotizar_encima`, no con `puede()`.
Cada celda es una línea del alto de una fila, con o sin acciones y en todo estado, y se edita en toda su caja, como en la v1.

### La hoja dibujada y el recálculo

`/cotizaciones/nuevo`: **una lectura y un cálculo al abrir, en el servidor** (`cotizacion_hoja`, después `cotizacion_evaluar` vacío); después
**un pedido por pausa desde el navegador** (`infra/recalculo.client.ts`). Tope de DOM: `docs/RENDIMIENTO.md`.

- **`useRecalculo()`:** cada confirmación reinicia 150 ms; sale UN pedido, con uno en vuelo queda uno pendiente; la respuesta sólo se aplica
  si nadie confirmó después. Regla rota, `abierta_vencida`, sesión o permiso perdidos piden «Recargar». **El mensaje de la base nunca llega a
  la pantalla.**
- `entities/binding.ts` (props) y `entities/entradas.ts` (un `input` a `inputs`; constante, tc o cálculo a `overrides`). Una celda apagada
  sale de los `estados` del recálculo, nunca de la lectura.

### Guardar desde la hoja

Server Action `crear-cotizacion.ts` → `cotizacion_crear`, con la misma hoja abierta que el recálculo. El intento se suelta con toda respuesta
con SQLSTATE y se conserva sin red. Los rechazos se leen de código, `details` y `hint` (`entities/guardado.ts`), nunca del mensaje.

## Comprobantes

`comprobante_emitir(cotización, versión)` sobre una final activa, `comprobante_anular(id, motivo)`, `comprobantes_serie_cambiar`. `datos`
congela el recorte del nivel «todos»; numeración sin huecos (un contador por serie, nunca una sequence); candados vehículo → cotización →
serie → contador. Anular y quitar la final comparten `_comprobante_anular_nucleo()`. Detalle: `src/modules/cotizaciones/areas/comprobantes/CLAUDE.md`.

## Plantilla de tarjeta (PDF)

La tarjeta (vista previa, PDF, imagen, «Copiar texto») es una **cuadrícula libre** que dibuja **un solo modelo** (`geometriaDeLaTarjeta()`),
sólo con nodos del nivel «todos».

- **Dos formas de `plantillas_tarjeta.definicion`:** con `forma` en la raíz, la **forma 2** (cuadrícula, la única que escribe el editor); sin
  ella, la **forma 1** (grupos), que se convierte al leer y no se migra.
- **Forma 2** (`entities/cuadricula-de-la-tarjeta.ts`), estricta: `{forma: 2, columnas: [{id, ancho}], filas: [{id, alto, ocultar_si, nodo?}],
celdas: [{id, fila, columna, abarca_columnas?, abarca_filas?, contenido, estilo?}]}`; topes 16 columnas, 1.600 px, 120 filas, 1.000 celdas
  y **24 KiB del texto del jsonb**. `ocultar_si`: `nunca`|`no_aplica`|`no_aplica_o_cero` o `condiciones`. Contenido: `texto` (nada interpola
  `{{`), `partes`, `dato`, `logo`, `foto_del_asesor`, `vacio`, `respaldo` (el primero con valor) y `condiciones`. Estilo sin hex.
- **`logo` con `variante?`** (`'oscuro'` o el id de `logos_empresa`; sin ella, el Principal): la base valida sólo la forma. Una variante que no
  está (o sin archivo) se dibuja con el Principal y el editor avisa; quitarla en Empresa no toca las plantillas (`logoDeLaCelda()`).
- El asesor (`asesor_*`, foto) es **quien mira** (`leerAsesorQueMira()`), nunca quien la creó.
- **`validar_plantilla(plantilla, def, diseno, visibilidad, tonos)`:** STABLE, invocadora, sin leer tablas; 22023 con regla en DETAIL y `donde`
  en HINT (nombra fila o celda, **nunca el nodo**); con `def` nulo, sólo la forma. Orden fijo que fija `casos-de-plantilla.json` (lo corren
  `plantilla-validar.sql` y `validarPlantilla()`); `nodo_restringido`: **no figurar cuenta como restringido**. Todo dato nombrado se mira
  aplanado (`datosNombrados()`, espejo `_plantilla_cuadricula_datos()`). Un número no canónico difiere en bytes: manda la base.
  `plantilla_publicar` valida contra la publicada y los colores antes de archivar nada.
- **La conversión de la forma 1** (`convertirPlantilla()`, espejo `_plantilla_convertir()`, juego `casos-de-conversion.json`): pura, ids
  deterministas (`ids-de-la-conversion.ts`), altos enteros (`altos-de-la-conversion.ts`); si rompe la cuadrícula, `sin_plantilla`.
- **El modelo de dibujo** (`entities/tarjeta/geometria-de-la-tarjeta.ts`): rectángulos por celda visible en orden de lectura y las filas
  ocultas con motivo. Antes resuelve cada celda (`resolverElContenido()`, `condiciones-de-la-celda.ts`): una condición sin respuesta no se
  cumple. Un cambio en cómo se resuelve o dibuja sube `VERSION_DEL_DIBUJO`. Tres dibujos con posiciones absolutas (satori no tiene `grid`):
  HTML, PDF e imagen; «Copiar texto» es `textoDeLaTarjeta()`. Sin plantilla o sin estados, `por-omision.ts`.

### Versiones de la plantilla

A lo sumo un borrador y una publicada por fórmula del origen (`plantillas_borrador_unico`, `plantillas_publicada_unica`). Guardar, publicar y
descartar reciben `p_formula_del_origen`, piden la versión vista (`actualizado_en` como texto) y pasan por el candado `plantillas:<origen>`
tras el permiso y antes del `for update` (sin él, dos publicar publicarían las dos). Esperada nula crea;
`plantilla_publicar` devuelve `uuid` a propósito (un `jsonb` que lee `formulas` cae en el inventario de lo oculto).

Desde TS la esperada viaja como texto con µs (`z.iso.datetime({ offset: true })`) y `revisarTextoParaLaBase()` ataja `\u0000`.

### El editor de la plantilla

Pestaña «Tarjeta» (UI: `docs/UX.md`): edita el **borrador** y escribe sólo la forma 2. `cuadriculaParaEditar()`: el borrador, si no la copia
de la publicada, si no la de por omisión; una forma 1 se convierte (no se guarda sola). `contextoParaElNavegador()`: nodos del nivel «todos»,
los restringidos que la cuadrícula ya nombra (marcados), los tc y la variante; nunca el cuerpo de un nodo ni la `definicion`. Las operaciones
son puras (`entities/plantilla/edicion/`) y se miden después (`medido()`: se rechaza si pasa un tope **y crece**). El área `plantilla` no
importa la geometría (`LienzoDeLaPlantillaDiferido`).

### La lectura de la tarjeta

**`cotizacion_tarjeta(p_formula)`** (definer, `cotizaciones.ver` del origen; inexistente o borrador, el mismo 42501): la plantilla **publicada
hoy** de la fórmula de esa versión, validada contra **esa** versión (la forma 1, convertida); si no sirve, `{estado: 'sin_plantilla'}`. Si
sirve, `{estado: 'lista', …}` con **sólo lo que la cuadrícula nombra**. **Ningún id, etiqueta ni texto de un nodo sin `ver: todos` sale, para
nadie** (`cotizacion-tarjeta.sql`).

### Retoques de la tarjeta

Cambian textos y ocultan filas de la tarjeta de **una** cotización: `cotizaciones.tarjeta_retoques` = `{celdas?: {<celda>: texto},
filas_ocultas?: [<fila>]}` (nula: tal cual). Sólo celdas `texto` (un texto con datos se reemplaza entero, comparado con su texto resuelto:
`textosConDatosResueltos()`) y filas; nunca `dato`, respaldo, condiciones (`celda_no_es_texto`), logo, colores ni combinaciones.

- `validar_retoques(retoques, plantilla)` (orden fijo; tope 24 KiB), espejo `validarRetoques()` con `casos-de-retoques.json`.
- **`cotizacion_retocar_tarjeta(id, actualizado_en_esperado, retoques)`:** permiso de guardar antes y después de `for no key update`; una
  final no se retoca (`final_bloqueada`); versión antes que validación; valida contra lo que se dibuja hoy; lo vacío es nulo (`_retoques_normalizados()`); lo mismo no escribe. Mueve
  `actualizado_en`.
- **Al dibujar**, `aplicarRetoques()` va antes de la geometría y repara combinaciones; un retoque que ya no aplica se ignora y se cuenta.
  Todo dibujo pasa por ahí (`lecturaRetocada()`). La revisión guarda cuántos (`_retoques_resumen()`), nunca los textos.

### El PDF

`GET /cotizaciones/<id>/pdf`: la tarjeta de una **guardada** en A4, escalada entera (una fila nunca se corta), con `calculoDeLoGuardado()`
(el snapshot, nunca lo de hoy) y la sesión de quien pide; lo que no se ve es el mismo 404. Con dos tc el total **no es la suma de las filas**.
Montos siempre con moneda; Geist TTF. Con una **Plantilla por defecto** de arte de PDF visible, el PDF es ese arte (`?plantilla=<id>`).

### La imagen de la tarjeta

La tarjeta de una guardada como WebP (≤ 1.600 px, miniatura 480) **para quien la pide**, **armada al pedirla y nunca guardada** (ni tabla ni
bucket): la evita volver a dibujar la caché del navegador.

- **La huella** `cotizacion_imagen_huella(id)`: md5 de lo que el dibujo lee (cliente y vehículo sólo si quien pide los ve; `logos_empresa`).
- **La ETag** (`etiquetaDeLaImagen()`): huella, usuario, `VERSION_DEL_DIBUJO`, ancho y la variante (`.s` sin moneda, `.c` cliente oculto).
- **`GET /cotizaciones/<id>/imagen`** (`?ancho=480`, `?sin-moneda=1`): `If-None-Match` igual da 304; si no, `private, no-cache`. Con «Ver
  como», sin recálculo o incompleta (`ImagenArmada.completa`): `no-store` sin ETag. Si falla, 500 `no-store`: nunca una vieja.
- `Server-Timing`: `huella` y `armar` (dentro, `hoja`, `contexto`, `tarjeta`, `imagenes`, `dibujo` y `webp`); `…/compartir` y `…/compartir/arte`,
  `sesion`, `hoja` y `total`. «Compartir» la pide al abrirse, a la par de los datos (`adelantarLaImagen()`).
- En pantalla `<ImagenDeLaTarjeta>` (`pantallas/tarjeta-imagen.ts`): a la vista, a lo sumo cuatro a la vez (`useCargaDeLaImagen()`).
