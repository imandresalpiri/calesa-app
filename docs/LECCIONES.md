# Lecciones

Trampas ya pisadas, como reglas: grep antes de una migración, una RPC, una prueba o una pantalla. Lo de siempre está en
`.claude/rules/*` y en las fichas (no se repite aquí); las decisiones, en `docs/DECISIONES.md`.

**Una lección nueva** entra cuando una trampa costó tiempo y volvería a pasar: una línea en su sección, `- X: haz Y, nunca Z (porque W).`
Si ya no aplica, se quita. Un defecto del flujo o del kit termina en `(kit)`; un hueco de la semilla, en `(semilla)`: al integrarse suben
solas al kit (`docs/KIT.md` › «El flujo entre el kit y los proyectos»).

## Base de datos: SQL, RLS y permisos

- plpgsql: un nulo apaga una rama en silencio; permisos con `puede_*()`, nunca `if … in (select …)`, y `coalesce(…, false)` en lo que puede faltar (`jsonb_typeof`).
- plpgsql: el «no existe» va en su propio `if … raise` antes de usar el record; un `or` no corta (`d.id is null or s.x = 0` da 55000).
- Bucle plpgsql: pasa `v_arr[i]` a una variable antes de la consulta y arma el jsonb con `jsonb_object_agg`, nunca concatenando.
- jsonb `@>` entre objetos es contención parcial (`{"a":1,"b":2} @> {"a":1}`): para reconocer una fila entera por sus valores, `=`.
- `for i in 1 .. n`: no declares `i` (el `for` crea la suya y `plpgsql_check` suma una sombra a `supabase/tests/advisors-con-motivo.json`).
- `db:lint` sin avisos: STABLE (no IMMUTABLE) si usa `jsonb_build_object`; un `uuid[]` vacío es `array[]::uuid[]`, no `'{}'`.
- Columna de salida nueva con `return query execute` (`cotizaciones_buscar`, `vehiculos_inventario`): sube su cuenta en `advisors-con-motivo.json`.
- RPC de dinero: rechaza `NaN` junto a `monto > 0` (`'NaN' > 0` es verdadero); lo derivado (`monto_base`, tipo de cambio) se calcula en la RPC, nunca llega del navegador.
- Un trigger `before insert` corre antes del `with check` de la policy (da 23514, no 42501): ordena las defensas sabiéndolo.
- Triggers BEFORE: corren en orden alfabético; el que depende de otros va último (`trg_lead_z_cliente_desde`).
- Borrado suave: por RPC `security definer`; un `update` da 42501 si la policy de leer no admite la fila nueva.
- Copia derivada de filas que reviven por `on conflict do update`: desde el trigger de la fuente.
- Columna que escribe otro proceso: fuera de `trg_actualizado_en` y de la auditoría (si no, quien edita recibe PT409).
- Toda puerta de escritura (guardar, papelera, adjuntos, storage) pide también `ver` y responde como lo inexistente: «editar sin ver» es la grieta más repetida.
- `tiene_permiso(clave)` sin origen vale con la clave en cualquier origen: lo que es por origen usa la variante con origen.
- Orden o salto por fecha: `(creado_en, id)`; `now()` es la hora de la transacción.
- Un `check` que exige una FK `on delete set null` admite el nulo (si no, la purga da 23514).
- Comprueba con un `insert` que la tabla admite filas antes de construir encima.
- FK `on delete restrict` da 23001, no 23503: atrapa los dos.
- RPC de lote: atrapa sólo los códigos esperados (`PT409`, `23514`, `42501`, `22023`) y devuelve el resultado por elemento, nunca `when others`.
- RPC que se llama siempre: nunca `insert … on conflict` (dispara los triggers por sentencia); la fila única nace en la migración.
- Ningún ayudante recibe como único argumento una fila de tabla: PostgREST lo expone como columna calculada.
- Privilegios por columna: `update (columnas)`, nunca `update` de tabla; revoke de columna si el grant es por columna (el de tabla se lleva los demás).
- Índice completo de una FK aunque haya uno parcial (`where eliminado_en is null` no sirve a la cascada); toda columna de `storage_refcount()` lleva índice.
- Un bucket sin rama no se barre (`storage_gc_encolar_huerfanos()` avisa y devuelve 0); `areas/storage/barandilla.sql` falla si una columna de ruta queda fuera de la rama, del refcount, sin índice o sin rescate. Una ruta dentro de jsonb no la detecta: va al registro a mano.
- Un motivo de rechazo guardado nunca copia el valor de la celda.

## Migraciones

- Cambiar argumentos o retorno: `drop` + `create` (parámetro nuevo al final, con default), o quedan dos sobrecargas; repite `revoke`/`grant`.
- Cruza las funciones que redefine tu migración con las de `main` y de los PR de delante (también `"public"."x"`): la que corre después borra lo de la otra sin conflicto en git.
- Trigger cuyo `when` nombra `old`: no puede ser de `insert`, se parte.
- Columna sólo visual (posición de una caja): `when` en `trg_auditar_cambio` y `trg_actualizado_en`, `update of` en `web_revalidar`.
- Permiso nuevo o `aplicado_en` cambiado: también en `supabase/seed.sql` (lo pisa con `on conflict … do update`); re-ejecuta la migración sobre la base sembrada.
- La nube puede tener otros valores: valida en la RPC; un `check` nuevo nace `not valid` y se valida aparte si nada lo rompe.
- Rellenar una columna despierta jobs (`fase_desde` dispara alertas de demora): PGlite arranca vacío y no lo ve.
- Índice nuevo en la nube: va sin `concurrently` y bloquea escrituras; mide o purga la tabla antes del `db push`.
- `p_cantidad`/`p_tamano` sólo para una página (`escala.sql` exige `_acotar_pagina`); ningún ayudante con un prefijo que una prueba cuenta (`_formula_%`).
- Migración integrada con fecha anterior a la última de la demo traba `demo.yml`: bórrala, crea una al final y compara `scripts/db/huella-de-la-base.sh`.
- SQL regenerado del catálogo (`pg_policies.qual`, `pg_get_triggerdef`): con `search_path` vacío (si no, `uid()` sin esquema).
- SQL generado: `format('%s', booleano)` da `t`/`f`; usa `case when … then 'true' else 'false' end`.
- Tabla temporal de quien llama: recíbela como `regclass` y léela con SQL dinámico (`format('… %s …', p_fuente)`), o `db:lint` cae.
- Volcados de `pg_dump` 17: quita `\restrict`/`\unrestrict` antes de comparar (clave al azar).
- Migración sólo para que coincida la huella del aplastado: en su propio PR **antes** del aplastado (si nace y se aplasta junta, la demo no la conoce). (kit)

## Candados y concurrencia

- `for no key update` si no cambias una clave, y una columna con índice único se asigna sólo si cambia: si no, choca con el `key share` de quien inserta hijas (55P03, 40P01).
- Orden común de candados (lead → vehículo → cotizaciones por id; padres antes que hijas) en una pasada ordenada (agregar ∪ quitar juntos por id): si no, 40P01.
- Un job que retiene filas usa `skip locked`; reordenar por valores de orden pide `lock table`.
- Permiso antes que candado y versión (42501 sin esperar), salvo si lo que otro cambia es el permiso de quien llama (dominancia): ahí el candado primero.
- Candado antes de leer lo que comparas (fase esperada, versión) o de contar lo que usa la fila: si no, pasan dos o sale un 23503 crudo.
- Lo que debe ver lo recién confirmado por otro: función `volatile` y sentencia aparte tras el candado (en READ COMMITTED la foto es por sentencia).
- Antes de serializar RPC con un candado común, busca en `scripts/carreras/` las que esperan no esperarse (el arnés se cuelga).
- Un índice único no frena dos `update … where id`: serializa con `pg_advisory_xact_lock` o `for update` + versión, con su carrera.
- `insert` idempotente por id: `exception when unique_violation` (o buscar el id tras el candado).
- Cláusula de candado sin prueba de carrera: fíjala con una prueba de definición.
- Ciclo de candados: con tres conexiones (`scripts/carreras/candados-papelera.mjs`); un `for key share` se adelanta a quien espera un `for update` si la tiene otro `key share`.

## Pruebas de la base (PGlite y `db:probar`)

- `now()` no se mueve en una transacción: la esperada vieja es la versión − 1 µs y el cambio de versión se prueba entre transacciones (`session_replication_role = replica`).
- Función STABLE: lee la foto de la sentencia que la llama; prueba su efecto con un ayudante `pg_temp` aparte.
- `SOLO=<archivo de la lista fija>` corre sin la preparación de los anteriores (`humo.sql`); los de `areas/` sí corren solos.
- PGlite ordena con colación C y la base con ICU: `collate "C"` explícito y casos no ASCII.
- PGlite no trae los privilegios por defecto de Supabase: un grant se prueba por definición o en la base real.
- Lo que puede faltar va en variables con tipo, nunca en un `record` (uno sin asignar falla en la base real y PGlite lo deja pasar).
- Lo que una lista llama por fila: plpgsql, no `language sql`; el permiso, una vez por llamada, nunca `puede_vehiculo()` por fila.
- Un posible nulo se compara con `is distinct from` o `is not true`, nunca `= false`.
- Cuerpo de una función: `pg_get_functiondef`, no `prosrc` (vacío con `begin atomic`).
- Una mutación debe caer por la causa buscada; el default de columna del que depende la prueba, explícito.
- Lo que una espera debe ver se inserta en la misma transacción (la corrida se cuelga en vez de dar 40P01).
- Fija el instante, nunca `now() + 12 h` (a ciertas horas no mide nada).
- Ayudantes `pg_temp` con prefijo propio por archivo (en la corrida completa se comparten).
- Trigger `deferrable initially deferred`: prueba con `set constraints <trigger> immediate` (el bloque revertido no llega al `commit`).
- Lo de `interno` o `web` se prueba aparte: las guardas generales sólo miran `public`.
- Un error revierte toda la llamada: el orden de escrituras sólo se ve con un `exception when` interno.
- «El primer origen activo»: por `(creado_en, clave)` o filtrando lo tuyo, nunca por id.
- Crea antes una dueña de prueba: tras el reset la primera cuenta es dueña y una invitada no puede ser la única que gestiona (`rbac_guardian`).
- Espejo TS de una regla SQL (también un regex: ASCII, clases enumeradas, sin grupos, sin `\S` ni `u`): pruébalo contra la función en PGlite (`char_length` cuenta puntos de código, `collate "C"` no es `localeCompare`, `btrim` sólo quita U+0020).
- `Math.round` en SQL: `floor(v) + (v - floor(v) >= 0.5)`, nunca `round(float8)` (redondea al par).
- Id derivado acortado: FNV-1a de 32 bits espejado (`Math.imul`/`>>> 0`; `bigint` y `% 4294967296`), nunca `md5` (TS no lo tiene síncrono).
- Centinela de fugas: que no sea parte de una palabra que la respuesta trae sola («cent» en «centro»).

## PostgREST, tipos y capa de datos

- `actualizado_en` viaja como el texto de la base, nunca por `Date` ni `fechas.ts` (redondea a ms y da PT409), y se compara aceptando ceros recortados (`\d{1,6}`).
- Nunca embebas una tabla sobre sí misma (`mensajes→mensajes`, `formulas!version_origen_id`): segunda consulta por PK.
- Dos FK a la misma tabla: nombra la FK en el embed (`fases!fases_requisitos_fase_id_fkey!inner`) y prueba los embebidos contra la base real.
- Lee por páginas hasta una vacía o con tope + 1, nunca hasta una corta (`max_rows` depende del despliegue); si reescribes todo, entero o nada.
- Nulo: `.is('col', null)`, nunca `.eq('col', null)`; «lo mío», por `usuario_id` aunque haya RLS.
- `database.types.ts` lista también los ayudantes `_…`: figurar no es poder llamarlos.
- Respuesta de RPC por Zod aceptando nulo donde la base puede darlo; llama con todos los parámetros (`nuloParaLaBase`) o castea en el repositorio.
- Escritura directa bajo RLS: cero filas no es éxito; di «sin permiso» o relee por id.
- `eliminado_en is null` explícito aunque la policy lo implique (el índice parcial).
- Montos y decimales cruzan como texto y pasan a `Number` sólo al entrar a `<Monto>`.
- Número tipeado (también en una celda): `leerNumeroTipeado` según el locale.
- Cada código que da una RPC (`22022`, `P0002`) va en `errores.ts` de la entidad; `errorDePostgrest` sólo conoce los comunes.
- Un 22023 o PT409 escrito para la persona no pasa por `errorDePostgrest()`; de la base sólo se muestra el PT409.
- Texto o JSON de la persona hacia `jsonb`/`text`: `revisarTextoParaLaBase()` (`\u0000`, surrogates, anidamiento profundo).
- Objeto por hash: sin `upsert`; «ya existe» cuenta como éxito.
- Selector de personas: `perfiles`, no `equipo_lista` (pide `equipo.usuarios.ver`).
- El cliente admin se crea dentro de cada función que lo usa, nunca global.

## Server Actions, Next y React

- `router.refresh()` inevitable: controles apagados hasta que se redibuje (un cambio de URL en medio pierde el refresco).
- Aviso de guardado o cierre de panel al terminar el envío (`useTrasElEnvio`); lo que sale al desmontarse, en cola.
- Redirección estructural (308): `redirects()` o un route handler, nunca una página (sale 200 con meta refresh); por persona, `redireccionPermanente(…, { porPersona: true })`.
- ¿Existe la ruta en `src/app`?: atraviesa los grupos (`existeLaRuta()` de `src/app/(app)/configuracion/origenes/existe-la-ruta.ts`).
- Server Action: 1 MB por pedido; mide el peor caso (2.000 nodos ≈ 400 KB).
- Route handler: `await connection()` antes de cualquier rama (si no, `next build` lo prerenderiza).
- Id idempotente del navegador: uno por intento (`key` = la apertura).
- Stream que lee con la sesión tras responder: token fijo sin refresco (rotar cierra la sesión por reuso).
- Constante que lee un Server Component: fuera de todo `'use client'`; las claves de URL compartidas van en `entities/`.
- StrictMode: descarta lo viejo por «último pedido», nunca con un `useRef` de «ya leí».
- Lo que suspendió un `lazy` se revela a ≥ 300 ms de su último fallback: el código que llega entra con un `setState` (`diferido()`), nunca con `lazy`.
- Filas con `memo`: callbacks estables (los `set` de `useState`).
- Nada que se hidrata usa `Date` del cliente: «Hoy» viaja del servidor como `YYYY-MM-DD`.
- Variables de plantilla: una pasada con función (`String.replace` expande `$&`).
- Grilla con teclado: sólo teclas con `e.target === e.currentTarget` (si no, frena las del asa de dnd-kit).
- Lo que un hook da para `ref=` se desestructura: con `ref={fila.algo}` el compilador de React toma `fila` por ref.
- Hijo que registra algo en el padre al montarse: `useLayoutEffect`; una función en un contexto con un `RefObject` va en su propio contexto.

## Módulos y JS en frío

- Cada lectura en su `composicion-<x>.client.ts`: una pantalla en frío paga todo lo que reexporta un `composicion.client.ts`.
- Cada superficie, su `diferidos.tsx`: un `diferido()` de nivel superior es efecto de módulo.
- Antes de importar `<Badge>` u otra utilidad de `shared` en frío, mide con `presupuesto-js` (`<Badge>` trae Base UI, +8,5 KB).
- Componente de otra área: por su `pantallas/<área>-<pantalla>.ts`, nunca de un barril con Client Components de otra pantalla.
- `loading.tsx`: sólo el archivo del esqueleto, nunca la pantalla ni un barril; el de un segmento con hijos viaja en todas sus páginas.
- Ningún `page.tsx` que sólo redirige en un segmento con hijos: va a `redirects()`.
- Al navegador, sólo lo que dibuja (`contextoParaElNavegador()`) y las acciones ya calculadas, nunca `permisos.ts` ni las reglas.
- Composición que cruza módulos: en un archivo de `features/`, nunca en una entrada (`boundaries`).
- Archivo de `pantallas/` con el prefijo de su área (sin prefijo es núcleo y no importa áreas).
- Algo de otro módulo lo compone `src/app` por `pantallas/` (render prop), nunca el barril `client` ajeno; supabase-js, por `import()` al usarse.
- Lo que llega a un `composicion.client.ts` (supabase-js) sale de `client.ts` por `diferido()`: Turbopack no lo quita aunque no se use.

## Interfaz

- Dos escrituras seguidas de un lienzo: en cola, cada una con la versión que devolvió la anterior (si no, PT409 contra uno mismo).
- Texto al 200 %: los media queries siguen en px; columna lateral `minmax(0, 24rem)` y, en 12 pistas que colapsan, `gap-x-0 @lg:gap-x-3`.
- `<Flotantes>` en el celular ocupan 80–124 px abajo y 16–112 px a la derecha: toda barra o pie pegado abajo en la página lleva `deja-libre-lo-flotante` (`-por-dentro` si sale del relleno con `-mx-4`) y lo pegajoso de arriba `top-(--alto-de-la-barra)`, nunca una cifra a mano (`scripts/guardas/flotantes-sin-tapar.test.ts`); el `sticky` se pega por su borde, no por su margen: para subirlo se cambia su `bottom`.
- `TableCell`/`TableHead` son `whitespace-nowrap`: texto que se parte, `whitespace-normal`.
- Contenedores con nombre (`@container/hoja`); una consulta nunca mira al propio contenedor (va en un envoltorio aparte).
- Portal: hasta hidratar, el lugar muestra una copia quieta (`inert`) escondida por CSS (`peer-empty`) en el mismo cuadro.
- Estilo según el desplazamiento: `container-type: scroll-state`, nunca `animation-timeline` (traba `quieto()`).
- Lo que se desplaza de costado no ensancha la página: `min-w-0` en la raíz y `relative` en el `overflow-x-auto` con un `sr-only`.
- nuqs: para que el servidor relea, `shallow: false`, nunca `router.refresh()` (`usePedidoAlServidor`); la URL que lee un panel con nuqs se escribe con nuqs.
- `history.state` se respalda en `sessionStorage` (Next lo pisa con `shallow: false`).
- Un panel, modal o visor abierto vive sólo en la URL: nada lo abre desde un efecto que depende de un contador o de un estado propio. `<Activity>` conserva la pantalla al irse y vuelve a correr sus efectos al volver: un `useEffect(…, [pedidos])` reabre lo que se cerró (el visor de la imagen de la tarjeta). El efecto atiende cada pedido una sola vez (un ref con los atendidos).
- Primera pestaña: `parseAsStringLiteral(claves).withDefault(primera)`.
- Lo que convive lleva su propia clave de URL (un `?panel=` compartido cierra el otro).
- Diálogos por URL: monta uno a la vez (un `Confirmar` cerrado y montado traba el siguiente).
- Paso de un panel a otro: el que cierra va con `focoAlCerrar` false.
- `useCambiosSinGuardar` y `useVueltaDelFoco`: una llamada por panel y clave.
- `key` de un editor que guarda: nunca la versión (remonta y pierde lo tipeado), sí la lectura que pide «Recargar»; el borrador va por campo tocado.
- Dos formularios sobre una fila con una sola versión: un «Guardar» o la versión como `key` en los dos.
- Asistente de varios pasos: apaga los selectores del envío mientras prepara, sube o crea.
- Filtro sí/no: elección de valores (todas / sí / no), nunca booleano.
- Monto: nunca en el título de un `<Confirmar>`, `aria-label`, `title` ni `<option>` (esquiva `<Monto>` y el Modo Live).
- Texto libre de un visitante anónimo (`ruta`, `fuente`): como texto, nunca enlace ni HTML.
- `navigator.onLine` tras cada `await` antes de navegar (sin red Next recarga en blanco); lo elegido queda pendiente.
- `method="post"` en todo `<form>` con credenciales (antes de hidratar sale por GET).
- Falla leer un permiso o una regla: botón apagado con motivo (`dominada: null` → apagado).
- Rutas por prefijo: `/` sólo coincide consigo misma.
- Motivo de lo apagado en texto visible (`aria-describedby`), no sólo `title`.
- Token de color: `design/tokens.test.ts`, su espejo del PDF (`estilos-del-documento.ts`) y `e2e/xcell-geometria.spec.ts`.
- Página nueva: `loading.tsx`, `h1` fuera del `Suspense`, `<title>` único; con `[param]`, su entrada en `DINAMICAS` de `e2e/soporte/accesibilidad-rutas.ts`; si sólo redirige, `SOLO_REDIRIGEN`.
- `Switch` lleva `aria-labelledby` (no toma el `htmlFor`).
- Envío que apaga el campo enfocado y muestra un resultado: el foco va al resultado.
- Ancla desde un menú `⋯`: enfoca después de que el menú se cierre (devuelve el foco a su botón).
- Título del servidor destino de un ancla: queda en el servidor; la isla diferida pone lo suyo con `createPortal` en una ranura.
- Foco al montar: nunca se lo quita a lo ya enfocado en su zona (`ZonaDelHilo`).
- Foco al montar en un drawer tras ocultar el campo enfocado: se repone en el cuadro siguiente (Base UI lleva el foco al contenedor un cuadro después).
- Barra `sticky bottom-0` que aparece al tipear: desplaza para dejar el campo a la vista (`BarraDeCambiosSinGuardar`).
- `DropdownMenuSubTrigger`: `openOnHover={false}`.
- `autocomplete="off"` en un `type="password"`: sólo a mano (Chrome lo ignora y Playwright no lo reproduce).
- Escala al ancho del contenedor (`useEscalaDeLaTarjeta`): mide un nodo `contain: inline-size` redondeando hacia abajo y con `scrollbar-gutter: stable`, o entra en ciclo.
- Columna que se desplaza por dentro: ajusta el `scrollLeft` de la barra, nunca `scrollIntoView`; la columna va `relative` por sus `sr-only`.
- Un `sr-only` se ubica en su ancestro posicionado: si queda fuera del cuerpo que se desplaza, no se mueve con él ni se trae a la vista al enfocarlo (el cuerpo del `<Modal>` es `relative`).
- Posición recuperada de una columna (`usePosicionDeLasColumnas()`): insiste unos segundos.
- Cabecera `sticky` dentro de una caja que se desplaza: un solo desplazamiento entre las dos (la tabla, `overflow-visible`); con dos, la cabecera se pega al de adentro y se va.
- Alto que llena la pantalla y vuelve a la página si no cabe: cadena de `min-h` y `flex-1`, lo que se desplaza `absolute inset-0`, y ningún `min-h-0` (corta el mínimo de abajo).
- Modal cerrado sigue montado: un secreto se borra al cerrar (`useModalDeSecreto`).
- Modal con formulario abierto desde otro: su `submit` sube por React; el `onSubmit` de afuera sale si `evento.target !== evento.currentTarget`.
- Lo que aparece bajo una barra al elegir algo tiene alto fijo aunque esté vacío (si crece, el doble clic cae en otra fila).
- Cabecera de tarjeta: `basis` en rem en el título (al 200 % se parte en dos líneas).
- Una regla de interfaz que se rompe sin que nada falle vuelve: lleva su guarda en el Nivel 1, con las excepciones y su motivo dentro de la guarda (`scripts/guardas/sin-acordeones.test.ts`). (kit)
- Alto reservado (`.claude/rules/ui.md`) sólo para lo que cambia: lo que llega con la página y no cambia no reserva su tope.
- Alto fijo con texto: sale de la letra (`max(44px, letra × 1,5 + relleno)`), nunca un px literal.
- `container-type` crea contexto de apilamiento (`relative focus-within:z-10 hover:z-10`) y en una caja medida por su contenido (`w-max`) colapsa a 0 (`XCELL_COMPACTA`).
- Clase larga en un componente repetido se paga por instancia: lo común va a `@layer components` con `:where()`.
- Bajo CSS `zoom`: divide por `caja.width / estilo.width` antes de buscar la celda (`medir-la-rejilla.ts`).
- Un hueco de avisos de alto reservado arriba de un área (`min-h-*` en un contenedor que casi siempre está vacío) se ve como un bloque fantasma: el alto se reserva dentro del área que ya tiene alto fijo (el aviso va encima de su borde) o no se reserva (`empty:hidden`) cuando lo que cambia de alto no es una caja de alto fijo. Un texto que aparece con el primer cambio (el motivo de un botón apagado) no va arriba del lienzo: va debajo, o lo empuja al editar.

## Realtime y notificaciones

- Todo canal por `canal.client.ts` (se une tras `realtime.setAuth()`); relee al unirte, también la primera vez.
- Sólo `INSERT`/`UPDATE` filtrados por columna (`usuario_id=eq.<yo>`), nunca `DELETE` (sin RLS): quien borra relee.
- Suscripciones del marco al descansar (`useAlDescansar`), no al hidratar (+300 ms al primer clic).
- Suscripción de fondo: se re-suscribe con cada `online` (`useVueltaDeLaRed()` como `key`) y nunca muestra «Sin conexión».

## Escala y rendimiento

- Lista de ids en una invocadora: recórtala a una variable antes de la consulta.
- Bajo RLS `enum_eq` no es condición de índice: índices parciales con el literal.
- Un solo índice entero por columna sondeada.
- Índice de cursor `(creado_en, id) < (c, i)`: las dos columnas en el sentido del orden.
- Índice sin uso sobre una columna que cambia en cada escritura: bórralo (vuelve no-HOT el update).
- «Le queda alguna» por lote: `(select true … limit 1)`, no `exists`.
- Alcance resuelto una vez en una `security definer` con el predicado de la policy, no un `puede_*` por fila de hijas.
- Plan genérico con varios filtros: recorre el índice por lotes y filtra en plpgsql.
- Cursor: el id de una fila visible resuelto por PK, nunca la clave de un grupo.
- Filtro por una entidad chica sobre una lista ordenada por otra columna: parte de sus unidades por su índice, con tope (`_logistica_columna`).
- Lo leído de `unnest(v_ids)` en una invocadora: laterales con `limit` (un `join` se aplana en hash join con RLS).
- Cupo «N por hora»: las N más recientes (`order by creado_en desc limit N`), sin `count(`.
- Índice de n-gramas: mide altas e importación antes y pide 3 caracteres.
- Mide como corre: sentencia preparada, `EXPLAIN` de una `security definer` como dueño, volumen realista.
- Antes de medir bloques: `truncate … cascade` en la transacción (con guarda) y `vacuum (full, analyze)`, nunca `delete`.
- La forma de un plan se exige sólo en el volumen donde el índice gana (con 50.000 puede elegir otro parcial).
- «No crece con N»: bloques por relación (`pg_stat_get_xact_blocks_fetched`), nunca ms; la guarda cae sin el índice y cada ruta devuelve sus `n + 1`.
- «Fuera de estos valores» sobre un arreglo no constante: `col = any (<complemento>)`, nunca `col <> all (…)`.
- Parámetro `jsonb` en un bucle: a una variable (`v_secs := p_diseno -> 'secciones'`), nunca `p_diseno -> … -> i` (relee el TOAST).

## e2e (Playwright)

### Localizar y esperar

- Con un diálogo o `<Drawer>` abierto lo de afuera sale del árbol accesible (`toHaveCount(0)` pasa en falso): ciérralo y espera `toBeHidden()`.
- Cientos de filas: por texto, no `*ByRole`; en el celular una fila de tabla es una tarjeta.
- `exact: true` (o `level`) si un nombre contiene a otro («Guardar»; «Tipos de cambio» en «Monedas y tipos de cambio»).
- Desplazamiento en una ficha con columnas: mide con los bloques ya llegados (`bloquesLlegaron()`).
- `useALaVista()` en una columna que se desplaza usa la columna como raíz; `useIrAlLlegar()` observa todos sus bloques.
- `leerAlMontar` (`useDeEsteVehiculo`): la lectura vieja al desmontarse no cuenta como en camino (`<Activity>` remonta).
- Busca dentro de `main` o `#contenido`, nunca por `.fixed` ni clase genérica (el marco repite textos).
- «Más acciones de …» de una ficha: `menuDeLaFicha()`.
- Localizador de filas: filtra lo visible (Next deja la pantalla anterior escondida).
- Hora de Postgres: compara la ida y vuelta, no el largo.
- Antes de un atajo o un Tab, el estado final (valor, resultados, hidratación, foco): antes de hidratar la `N` abre «Nuevo lead».
- Clic antes de hidratar: reintenta con tope corto hasta que la URL pida el panel (cada clic de más suma historial).
- Línea de un «⋯» cerca del borde de abajo: el menú se abre volteado y se acomoda, y en el celular el clic apenas se queda quieto se pierde.
  Reintenta con tope corto hasta que el menú se cierre (`accionDeLaFila()` de `e2e/soporte/leads-vehiculos.ts`).
- `diferido({ enFrio })` se ve antes de su código: espera lo que sólo trae el código (`abrirElMenu()` de `e2e/soporte/editor-de-campos.ts`).
- Lo del servidor no dice que hidrató: en Roles, `esperarLaMatrizHidratada()` de `e2e/soporte/niveles.ts`.
- Clic que abre un visor o modal: afírmalo y ciérralo (`toBeHidden()`) antes del siguiente.
- Espera de un pedido: `conRespuesta(page, coincide, accion, espera)` de `e2e/soporte/esperas.ts`, armada antes del clic.
- Sin red: espera el texto del pendiente, no `requestfailed`.
- Afirma el estado nuevo (base o `expect.poll`), nunca un toast, una lista leída una vez ni un `toHaveURL` que ya se cumplía.
- nuqs escribe la URL después de dibujar: espera la clave antes de `reload()` o «atrás».
- Tras una action que revalida, una señal de la página nueva antes de abrir un panel por URL; un modal diferido se abre según la URL.
- Cerrar un panel con `shallow: false`: espera que la URL ya no lo nombre antes de decidir por `page.url()`.
- Popover u hoja: con la pantalla en su forma final (`abrirVistaYOpciones()` reabre; `elegirEnVistaYOpciones()` insiste hasta ver la opción:
  un esqueleto con su propio panel lo desmonta al llegar lo real).
- Cajas en un diálogo: al terminar la animación (`quieto()`); tras una transición, el valor final (`getComputedStyle(e).scale`).
- Centra el botón antes del clic (tras `scrollIntoViewIfNeeded` queda bajo la burbuja del chat).
- `input type=date` no suelta el foco con `blur()`: reintenta y descarta.
- React Flow: arrastra con la vista quieta (el `transform` de `.react-flow__viewport` igual varios cuadros; el zoom anima con d3 y `quieto()` no lo ve: un `hover` reintentado hace `scrollIntoView` y corre su `overflow: hidden`) y `page.mouse.move` a un punto fijo.
- Tras guardar en el panel de una fase, recarga antes de otra escritura del mismo flujo (PT409).
- Fechas: como timestamp (`Date.parse`), nunca como texto ISO.
- `@sin-celular`: nada que mida; `toHaveCSS` y arrastre con `hover` en pasos; el «sin saltos» sin celular, en Vitest; el que cambia de ancho, en otro spec.
- dnd-kit: nunca `dragTo`; `mouse.down()`, `hover`, esperar `data-marca-de-soltar` y `mouse.up()` (`e2e/soporte/arrastre-del-lienzo.ts`, `arrastrarHastaElLugar()`).
- Arrastre con `page.mouse`: desplaza y después mide; tras cerrar un `<Drawer>`, espera que el asa reciba el puntero (`arrastrarFila()` de `e2e/soporte/planilla.ts`).
- «Recargar» de un conflicto: espera que se vaya `<AvisoDeConflictoDeLaHoja>` antes de cerrar el panel.
- Monto de `Intl`: separa con U+00A0; en un regex, `\s`.
- dnd-kit por teclado: la primera flecha se puede perder; insiste sólo mientras el anuncio siga en el punto de partida.

### Sesiones y datos de prueba

- Cambio de cuenta: `context.clearCookies()` antes de `entrar` (`{ fresco: true }` no basta); mejor parte la prueba.
- Limpia en el orden de las FK, soltando lo que frena, y borra lo tuyo también al empezar.
- Limpia sólo tu prefijo u origen (`borrarDineroDeEsteOrigen`), nunca `like 'E2E%'`.
- Specs que siembran las mismas personas (`chat`, `chat-widget`): en comandos aparte.
- Un `pnpm test:e2e` a la vez por worktree: compila `.next-e2e` antes del candado y el segundo pisa el build del primero.
- Cifra compartida (tablero, margen, conteos del mes): el aumento con `≥`, nunca el total.
- Estado que un job cierra: retén un candado que el job no pueda tomar, nunca pauses `cron.job`.
- Qué camino usa la pantalla: `pg_stat_statements` con `workers: 1`.
- Tiptap: tras mover el cursor con una tecla, `esperarDosCuadros` antes de la siguiente.
- Server Actions propias en un vigilante por URL: con un marcador (`intento`).
- Fotos sembradas por SQL que se editan: siembra también `vehiculos_imagenes_version`.
- Filas cuyo orden `(creado_en, id)` afirma la prueba: de a una; en un mismo insert empatan en `creado_en` y decide el uuid.
- El total de la tarjeta de la hoja es `totales.usd`, no el nodo `total`: afirma en un `[data-nodo]`.

### El marco y las cuentas de pedidos

- Lo que suma el marco o el menú mueve paradas de Tab, pestañas contadas, topes de JS y lo que tapa un `fixed`: grepea `e2e/`.
- Pedido nuevo del marco: `esDelMarco`.
- Un 304 Playwright lo ve como 200: pruébalo con `page.request.get(url, { headers: { 'if-none-match': etag } })`.
- Tarea de oro y recorridos del marco: teclas, toques y KLM con tope, nunca reloj ni la cuenta exacta de Tab.

### Pruebas que prueban algo

- `import()` en `page.evaluate` se vuelve `require`: carga el módulo con `<script type="module">` (`e2e/soporte/rasterizar-el-pdf.ts`).
- Una prueba que pasa con y sin el arreglo no se conserva; «con `reduce` no ocurre X» lleva su control sin `reduce`.
- Una geometría corrida (arrastre, marca) se prueba con un corrimiento mayor que una fila: con menos, el puntero cae igual en la suya.
- «No se envió»: estado final o centinela, nunca `waitForTimeout`.
- Inestable: reprodúcela (CDP `Emulation.setCPUThrottlingRate`, latencia en `page.route`) antes de darla por arreglada.
- Spec `serial`: tras la primera caída las demás «did not run»; córrelas por separado.
- Spec caído en `/ingreso` bajo carga: es el inestable conocido; repítelo solo antes de culpar al cambio.
- Lo que depende de la hora: texto exacto en su propio elemento y `page.clock` fijo.
- Spec que cae en la corrida y pasa solo, con la pantalla tocada por la rama: no es «inestable»; córrelo con `--repeat-each=3 --retries=0` (una intermitente que entra a `main` vuelve como urgente). (kit)
- Un e2e de tiempo: mediana de 5 en frío (un contexto por muestra) tras una de calentamiento; dos versiones, en la misma sesión e intercaladas (la carga de la máquina dobla el dibujo del servidor).

## Vitest

- DOM grande: por texto, no por rol; un test que corre un script entero lleva su tope con motivo.
- Test de un `client.ts` que reexporta una Server Action: mockea `server-only`.
- Registro por área: con el área simulada, nunca el archivo real.
- Componente con `useRouter()` o nuqs: sus tests montan con `withNuqsTestingAdapter()` y mockean `next/navigation` (`waitFor` para la URL).
- jsdom no toma el `aria-label` de un nodo de `aria-describedby`: afirma los atributos; la descripción real, en Chromium (`e2e/xcell-teclado.spec.ts`).

## CI, entorno y herramientas

- Archivo que una herramienta regenera (`.eslintcache`): a `.gitignore` antes del primer commit, o `git rm --cached` en su propio commit; nunca restaurarlo a mano. (kit)
- Tras reescribir un doc con un guion (python, sed), compara sus líneas antes y después: un contenido escrito dos veces no lo ve nadie. (kit)
- Antes de publicar una migración, `pnpm db:revisar` (lo que compara el job «Base»: `db:lint` contra su lista, advisors e inventario); `pnpm db:lint` solo no alcanza. (kit)
- `supabase db lint` cambia de formato con `AI_AGENT`/`CLAUDECODE`: `leerDbLint()` acepta las dos; para reproducir el CI, quítalas.
- Splinter con los schemas de `[api]` (`pgrst.db_schemas`), o no ve `web`.
- Pila en un job: `./.github/acciones/pila`, nunca `supabase start`; «address already in use» no es del código.
- `pnpm lint` con `NODE_OPTIONS=--max-old-space-size=8192` (el lint con tipos roza 4 GB; código 134).
- Carpetas ignoradas que el orquestador enlaza: fuera del typecheck, del lint y de `scripts/enlaces-internos.mjs`.
- Una cita `docs/X.md` › «Sección» va entera en una línea: partida, `scripts/enlaces-internos.mjs` no la revisa.
- «Type '/x' is not assignable to RouteImpl» en `next build`: `pnpm typecheck` (`next typegen`).
- `SecurityFatalError` de `next build`: el reintento vence 5 min después de que empezó el build caído; repite `scripts/compilar-e2e.sh` antes.
- Comentarios: `Confirmar` sin `<…>` (`confirmar-con-url.test.ts` lee el texto crudo).
- Arneses con `set -o pipefail`.
- e2e caídos: antes mira que la base del carril tenga las migraciones; dos worktrees con la misma letra en `.env.carril` comparten pila (`scripts/worktree/preparar.sh`).
- El hook de Bash lee el comando entero (heredocs, comillas): lo que nombre un push, saltar hooks o un comando bloqueado va en un archivo (`git commit -F`).
- Issue abierto por una GitHub App: llega con `author_association` CONTRIBUTOR y `performed_via_github_app` nulo; se la reconoce por `user.type` Bot y el login `<slug>[bot]`. (kit)
- Un doble de prueba de una API se copia de una respuesta real (`gh api …`, sin datos personales), nunca de la documentación. (kit)
- Token de instalación: vence a la hora; una sesión larga no hereda un `GH_TOKEN` fijo, `gh` y git piden el suyo por `gh-app/gh` y el helper de credenciales. (kit)
- Hook: busca el subcomando saltando las opciones globales (`pnpm -C x up`).
- Dos cuentas en `gh`: no cambies la activa; `GH_TOKEN=$(gh auth token --user <dueña>)` por llamada (`scripts/flujo/publicar.sh`).
- Archivos de un PR: `gh api --paginate repos/{owner}/{repo}/pulls/<n>/files?per_page=100` (`gh pr view --json files` corta en 100).
- `supabase db reset --linked` no siembra: `--no-seed` y cada semilla con `db query --linked -f` (`scripts/demo/resetear.sh`).
- `db diff --linked` muestra triggers de `storage.buckets` de la nube: fíltralos.
- Plantillas con `{{X}}`: en `.prettierignore` (Prettier las vuelve `{ { X } }`).
- Lo que el orquestador enlaza en cada worktree (`COMPARTIDAS` de `scripts/orquestador/config.env`): sin `.ts` ni enlaces rotos (los recorren `typecheck` y `mapa.sh --check`); si pasa, aparta el enlace del worktree, no su destino. (kit)
- En un carril, `TMPDIR` propio fuera de `/tmp` (tmpfs compartido sin inodos).
- Motivo de un CI rojo: pronto y en el log del job caído (`gh run view --job <id> --log-failed`), no en el de la corrida (termina en «Listo»); `--log-failed` sale vacío al rato. (kit)
- Un rojo que la rama no causó (choque con lo integrado, la máquina del CI, una migración que quedó antes) no gasta un intento de arreglo: lo mecánico va por `scripts/orquestador/sin-sesion.sh`. (kit)
- `claude -p` en un worktree pide el trust de la principal en `~/.claude.json` (`projects[<principal>].hasTrustDialogAccepted`) o ignora `permissions.allow`; lo revisa `orquestador.sh verificar`. (kit)
- `exec 9>lock` para `flock`: los hijos heredan el fd; ciérralo (`9>&-`) al lanzar lo que sobreviva, y un bucle que se relanza con `exec` no reabre su candado.
- Prueba con carpeta temporal: bórrala al terminar (`carpetaTemporal()` de `scripts/lib/temporal.mjs`).
- En el CI git no tiene autor: `-c user.name=… -c user.email=…` en cada `git commit` de una prueba.
- Lo que el hook deja pasar con `ORQ_PERMITE` no va en el `deny` de `.claude/settings.json` (le gana al hook).
- Issue de un workflow con `GITHUB_TOKEN`: `github-actions[bot]`, `author_association: NONE`; el espejo lo acepta sólo con `noche-roja` y un comentario de bot nunca es respuesta.
- `.prettierignore`: ancla con `/` una carpeta de la raíz (`/contratos/`).
- Pila de un carril: `<proyecto>-<rol>-<carril>`, con el repo.
- Repo nuevo: sin `provee`/`consume` antes de publicar o fijar el contrato (caen `contrato` y `contrato-uso`).
- Protege main de un repo nuevo antes de encender su orquestador (`publicar-proyecto.mjs proteger`): sin protección `gh pr merge --auto` integra al instante.
- Repo recién creado sin remoto (`z_<proyecto>/<rol>`): búscalo también por su `rol`.
- `claude -p` con la ventana de 1M casi no compacta y cada turno paga todo el contexto: el tope va explícito al lanzarla (`--autocompact <tokens>`). (kit)
- e2e que la rama no toca y que también cae en `main`: va en su tarea urgente; la rama espera, se pone al día y vuelve a correr el CI. (kit)
- Repo de una organización: `gh auth token --user <org>` falla; el token es el de la máquina (`GH_TOKEN` o `gh auth token`). (kit)
- `merge_group` no tiene `pull_request.base.sha`: lo del PR es `HEAD^1...HEAD` y la base es `HEAD^1`, con `fetch-depth: 2` (sin el padre, `git ls-tree` falla y la guarda no compara). (kit)
- Título de commit: minúscula y ≤ 72 caracteres (`commitlint.config.*`); el hook `bloquear-mensaje.sh` lo rechaza antes del pre-commit. (kit)
- Commits por partes: el typecheck del pre-commit mira todo el árbol, salvo un archivo preparado a medias (lefthook esconde su parte sin `git add`): tras un `git mv` y una edición, preparar el archivo entero. (kit)
- Un choque en un doc no se resuelve uniendo los dos lados: si uno reescribió las líneas, quedan las dos versiones; gana la reescrita y del otro se suma sólo lo que agregó. (kit)
- Partir un trabajo hecho sobre una lista (los docs sobre su tope, las rutas de un cambio) en varias tareas: cada elemento queda nombrado en una, o ninguna lo hace. (kit)
- Antes de subir un tope por la regla del 5 %, trae `main`: otra rama suele haber subido el mismo y chocan en `e2e/soporte/presupuestos.ts` y `docs/RENDIMIENTO.md`. (kit)
- Cambio del orquestador: nunca `systemctl --user restart` (corta las sesiones); al integrarse se relanza solo con `exec`; para frenar, `orquestador.sh pausar`. (kit)
- `.orquestador/estado/` es de una máquina: antes de lanzar una tarea pendiente sin rastro local, pregunta a GitHub por su rama; sin respuesta no se lanza. (kit)
- Un reinicio con sesiones en curso puede dejar git con objetos a medias (punta de rama inexistente, objetos vacíos, commit-graph o índice rotos) y `git fetch` falla para todas: el orquestador lo repara al arrancar (`reparar-git.sh`), nunca con `gc` ni `prune`. (kit)

## Por módulo

### cotizaciones

- Un `align-content` calculado se lee con `alineacionDeLasFilas()`: Chromium devuelve `flex-end` (el `content-end` de Tailwind) como `flow-end`.
- «Difiere de lo guardado»: compara valores y totales.
- Una memoria de lecturas del navegador cuyo resultado cambia con el Live lleva el Live (y el bloque) en la clave (`claveDeLaTabla()`): si no, al encender sirve lo de antes.
- Cálculo aparte en la misma pasada (`calcularAparte()`): repone `faltantes`, la fuente y el estado del nodo, en TS y en SQL.
- e2e que compara diseños: lee la sembrada como la app (`_diseno_en_rejilla(diseno)`).
- `jsonb` leído contra lo editado: `mismoJson()` (la base ordena las claves por largo).
- Logo para un dibujo del servidor: `logoParaDibujar()` (react-pdf y satori no leen WebP ni SVG con estilos).
- Filtro de SVG: busca `<svg` en todo el texto (comentario, DOCTYPE, BOM, `.svgz`); lo no revisado no se rasteriza.
- Celda de un dibujo compartido: dibuja desde su caja, nunca reusa `<Marca>`.
- Dibujo compartido HTML/react-pdf/`next/og`: posiciones absolutas (satori sin `grid` ni `<table>`; `div` con varios hijos, `display: flex`).
- Fuente de react-pdf leída del disco: cada ruta la suma a `outputFileTracingIncludes`.
- Plantilla de la tarjeta: valídala contra la visibilidad compilada (`_compilar_visibilidad()`), nunca «todo del nivel todos».
- Una guarda que sigue los imports de un `'use client'` corta en un `'use server'`.
- «No puedo cambiar el ancho» de una celda (también la de tipo de cambio: la rejilla no distingue tipos): la semilla llena la fila con tres «tercio» (crecer topa con la vecina) y una vista que apila no deja arrastrar el borde; todo gesto que no se hace dice por qué, nunca calla (`e2e/soporte/hoja-con-tipos-de-cambio.ts`).

### vehiculos

- Canvas: mira el tipo del blob y usa JPEG si hace falta (Safari da PNG al pedir WebP).
