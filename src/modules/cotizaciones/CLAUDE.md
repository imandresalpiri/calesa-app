# cotizaciones

Cotizador configurable: fórmulas por origen como grafo de nodos versionado, XCell con ⚙ de default global, tablas de referencia, snapshot por cotización, preventa/final, versiones, comentarios, adjuntos, reportes, plantilla de tarjeta y PDF, comprobantes.

Dominio: `docs/COTIZADOR.md`; rutas, RPC y pantallas: `docs/MAPA.md`.

## Entra y sale

- Entra: `/cotizaciones`, `/cotizaciones/nuevo?origen=&lead=&vehiculo=`, `/cotizaciones/[id]` (y `pdf`, `imagen`, `compartir`), `/cotizaciones/comparar`, las pestañas Planilla · Hoja · Tarjeta de `/configuracion/origenes/[id]/` (`?formula=`; sin él, la fórmula de trabajo) y el bloque «Cotizaciones» de la matriz de Roles. Los orígenes llegan por props de `src/app`.
- Sale: `index.ts`, `client.ts`, `pantallas/<área>-<pantalla>.ts`.
- Desde un vehículo: `?panel=compartir-vehiculo&para=<id>` (`FuenteDeCompartir`).
- Depende de `leads`, `vehiculos`, `empresa`, `equipo` y `artes` (sólo `@/modules/artes/client`, al compartir).

## Áreas

El módulo se parte por **área**; lo que comparten es el **núcleo** (la hoja, guardar, encima, revisiones, historial, fichas, privada, niveles, el motor, el compilador, los validadores). La lista y las carpetas del núcleo: `scripts/guardas/areas-de-cotizaciones.ts`.

- `listado` — `/cotizaciones`, el resumen y la fila de tarjetas de las fichas. Con `?lead=` busca desde 2, por la ruta del lead.
- `tarjeta` — la vista previa, el PDF, la imagen de la tarjeta, «Compartir» y el asistente.
- `plantilla` — el editor de la pestaña «Tarjeta» (sólo la forma 2).
- `formula` — la pestaña «Planilla» y «Versiones».
- `formulas-del-origen` — la barra de la fórmula (`areas/formulas-del-origen/CLAUDE.md`).
- `diseno` — el editor de la pestaña «Hoja» y los colores.
- `tablas` — las tablas de referencia (drawer «Tablas» y edición en la ayuda).
- `aprobada`, `final`, `papelera`, `comprobantes`, `comentarios` — su `areas/<área>/CLAUDE.md`.

Reglas de las áreas:

- Cada una vive en `features|entities|infra/<área>/` con sus entradas `areas/<área>/{index,client,composicion}.ts` (la composición empieza con `import 'server-only'`); una carpeta nueva se suma a un área o al núcleo en la guarda.
- Las entradas de la raíz sólo llevan `export * from './areas/<x>/<mismo nombre>'`; un nombre repetido entre dos áreas es un error de `tsc`.
- Un área importa lo suyo y el núcleo, **nunca otra área**; el núcleo no importa áreas; adentro nadie importa las entradas de la raíz. Cuentan `import type`, `import()` y los tests. Lo que dos áreas necesitan va al núcleo (lo vigila su test).
- La composición del navegador del núcleo queda en la raíz (la nombran los `vi.mock`); la de un área, en `areas/<área>/composicion.client.ts`, la importa sólo su feature y ningún barril la reexporta.
- Lo que un área llena en una pantalla del núcleo es un **hueco** (tipos sin código en `features/hoja/components/huecos.ts`), que `src/app` une por `pantallas/<área>-<pantalla>.ts`; un hueco vacío es un objeto sin componentes.

## Tablas

`formulas_del_origen`, `formulas`, `plantillas_tarjeta`, `tonos`, `cotizaciones_niveles`, `tablas_referencia`, `tablas_referencia_filas`, `cotizaciones` (con `hermana_id` y `tarjeta_retoques`), `cotizaciones_revisiones`, `cotizaciones_comentarios`, `cotizaciones_adjuntos`, `cotizaciones_reportes`, `cotizaciones_favoritos`, `cotizaciones_aprobadas`, `cotizaciones_final_anotaciones`, `comprobantes`, `comprobantes_contadores`, `comprobantes_ajustes`.

## No se rompe

- Una cotización se recalcula siempre con su `formula_id`; el snapshot (`valores`, `fuentes`, `tipos_cambio`, `totales`) es la autoridad.
- Nadie escribe `cotizaciones`, `cotizaciones_revisiones`, `cotizaciones_aprobadas`, las tablas de referencia, comentarios, adjuntos, reportes ni favoritas directo: una escritura nueva es una RPC `security definer`, nunca un grant.
- Una función que pueda devolver lo oculto (`valores|fuentes|totales|tipos_cambio`, el `diff`, `formulas.*`, las tablas de referencia) entra al inventario de `supabase/tests/cotizaciones-visibilidad.sql` y a la matriz por nivel de `cotizacion-hoja.sql`.
- Un nodo nuevo = tipo en `nodos.ts` + caso en `referenciasDe()`, `validar_formula()`, `_diseno_auxiliares()`, `_nodos_en_par()` y el juego.
- `_cotizaciones_lote_del_listado()` es espejo de `cotizaciones_listado()`: si cambia una ruta del listado (o la policy «cotizaciones: leer»), cambia la del lote (`p_cumplen` no entra: la agrupada pregunta aparte).
- La policy de `cotizaciones_aprobadas` espeja «cotizaciones: leer»: si una cambia, cambia la otra.
- La vigencia (`vence_el`, `vencida`) de `cotizaciones_destacadas_del_lead()` es espejo de la de `cotizaciones_listado()`.
- Un lugar de la forma 2 que nombre un dato entra a `_plantilla_cuadricula_datos()` y a su espejo `datosNombrados()` (si no, queda fuera de las reglas y de K4).
- La `variante` de una celda `logo`: espejo `celdas-de-cuadricula.ts` ↔ `_plantilla_cuadricula_forma()`.
- Algo nuevo que la tarjeta dibuje entra a la huella (`cotizacion_imagen_huella()`); un cambio en cómo se dibuja o se resuelve una celda sube `VERSION_DEL_DIBUJO`.
- `actualizadoEn` (y toda versión esperada) es el texto de la base con microsegundos: **nunca pasa por `Date`**.
- Los textos de candado, estado y faltante son propios, nunca el mensaje de la base, salvo los PT409 de guardar, restaurar, publicar, el ⚙, revertir, tablas y `plantilla_*`, y los de comprobantes.
- Con el Modo Live la configuración es de sólo lectura en pantalla (`SOLO_LECTURA_EN_EL_LIVE`); las actions y la RLS usan los permisos reales.
- El asesor de la tarjeta, el PDF y la imagen es quien mira o comparte (`leerAsesorQueMira()`), nunca el autor.
- El Live recorta la ayuda: `ayudaDeLaHoja(…, live)`, `cotizacion_tabla(…, p_bloque)` y `claveDeLaTabla()`.
- El PDF va siempre con cifras (`formatearMonto()`), aunque el Live esté encendido: es lo que se entrega al cliente.

## Ojo

- `recalcularAlAbrir()` va después de leer la hoja.
- La lista del «⋯» de las filas sale por `pantallas/listado.ts`, nunca por `client.ts` (ese barril trae el JS de la hoja).
- Los `loading.tsx` de la hoja importan `pantallas/esqueleto-de-hoja.ts`, nunca el barril de su pantalla.
- `hoja-de-una-guardada.ts` viaja al navegador sin Zod; su lectura de servidor es `hoja-de-una-guardada-lectura.ts`.
- El historial (`composicion-historial.client.ts`) y las revisiones, aparte de `composicion.client.ts`: lo que importa la hoja viaja en frío.
- react-pdf, el dibujo de la imagen y `sharp` se cargan con `import()`: nunca llegan al navegador.
- Quien suma al «⋯» de la guardada (`useAporteAlMenu()`) no lee las líneas: se dibujaría en bucle.
- «Compartir» pide la imagen al abrirse (`adelantarLaImagen()`): la toma sólo la primera lectura; «Reintentar» y releer piden otra.
- Los diálogos del listado van dentro del Drawer del resumen abierto: montados fuera, abrirlos lo cerraría.
- La ranura de la cabecera y el lugar del vehículo reservan con una copia quieta (`CabeceraQuieta`, `TarjetaDelVehiculoQuieta`, sin los `data-` de la tarjeta: los e2e la tomarían por ella), no un alto. La tarjeta baja por `AlLugarDelVehiculo`, un contenedor que se mueve: no se vuelve a montar.
- La hoja del lienzo (`hojaDeLaVistaPrevia()`) no usa `LugaresDeLaHoja`: leería `?ayuda=` y `?panel=` y chocaría con la pestaña.
- Las `key` de los editores de la hoja y de la plantilla no llevan la versión que acaban de guardar; los modales de publicar y descartar viven fuera de esa `key` («Recargar» tras un PT409 no pierde la nota).
- `diseno` replica lectura y escritura de `formula`.
- Componentes y hooks se llaman «color»; tabla, RPC, actions, schemas e infra conservan «tono».
- Lo que va a un `jsonb` o `text` pasa por `revisarTextoParaLaBase()` (un `\u0000`, un surrogate suelto o más de 8 niveles no los lee la base).
- `casos-de-conversion.json` lo genera su test con `ACTUALIZAR_CASOS=1`; Prettier no lo toca.
- `fuentes[id]` pinta la XCell (`override` → anillo, `sugerido` → punto): nunca derivarlo comparando números.
- `pnpm semilla:cotizador` escribe la semilla desde la demo; regenerarla mueve las cifras de `semilla*.test.ts`.
