# cotizaciones

Cotizador configurable: fórmulas por origen (una activa, la que se cotiza) como grafo de nodos versionado, XCell con ⚙ de default global, tablas de referencia, snapshot por cotización, preventa/final, versiones, comentarios, adjuntos, reportes, plantilla de tarjeta y PDF, comprobantes.

Dominio (motor, niveles, hoja, tarjeta): `docs/COTIZADOR.md`. Rutas, API, RPC y pantallas: `docs/MAPA.md`.

## Entra y sale

- Entra: `/cotizaciones`, `/cotizaciones/nuevo?origen=&lead=&vehiculo=`, `/cotizaciones/[id]` (y `pdf`, `imagen`, `compartir`), `/cotizaciones/comparar`, las pestañas Planilla · Hoja · Tarjeta de `/configuracion/origenes/[id]/` (`?formula=`; sin él, la fórmula de trabajo) y el bloque «Cotizaciones» de la matriz de Roles. Los orígenes entran por props desde `src/app`.
- Sale: `index.ts` (`recalcularAlAbrir()`, `rutaDeLaHoja()`, `contarCotizacionesDelVehiculo()`, `datosDelVehiculoDeLaHoja()`, `leerAprobadasDeVehiculos()`…), `client.ts` (`useLectorDeOpciones()`, `useTituloDeLaCotizacion()`…) y `pantallas/<área>-<pantalla>.ts`.
- Desde un vehículo: `?panel=compartir-vehiculo&para=<id>` (`FuenteDeCompartir`).
- Depende de `leads`, `vehiculos`, `empresa`, `equipo` y `artes` (sólo `@/modules/artes/client`, al compartir).

## Áreas

El módulo se parte por **área**; lo que comparten es el **núcleo** (la hoja, guardar, encima, revisiones, historial, fichas, privada, niveles, el motor, el compilador, los validadores). La lista y las carpetas del núcleo: `scripts/guardas/areas-de-cotizaciones.ts`.

- `listado` — `/cotizaciones`, el resumen y la fila de tarjetas de las fichas.
- `tarjeta` — la vista previa, el PDF, la imagen de la tarjeta, «Compartir» y el asistente.
- `plantilla` — el editor de la pestaña «Tarjeta» (sólo la forma 2).
- `formula` — la pestaña «Planilla» y «Versiones».
- `formulas-del-origen` — la barra de la fórmula (`areas/formulas-del-origen/CLAUDE.md`).
- `diseno` — el editor de la pestaña «Hoja» y los colores.
- `tablas` — las tablas de referencia (drawer «Tablas» y edición desde la ayuda).
- `aprobada`, `final`, `papelera`, `comprobantes`, `comentarios` — su `areas/<área>/CLAUDE.md`.

Reglas de las áreas:

- Cada una vive en `features|entities|infra/<área>/` con sus entradas `areas/<área>/{index,client,composicion}.ts` (la composición empieza con `import 'server-only'`); una carpeta nueva se suma a un área o al núcleo en la guarda.
- Las entradas de la raíz sólo llevan `export * from './areas/<x>/<mismo nombre>'`; un nombre repetido entre dos áreas es un error de `tsc`.
- Un área importa lo suyo y el núcleo, **nunca otra área**; el núcleo no importa áreas; adentro nadie importa las entradas de la raíz. Cuentan `import type`, `import()` y los tests. Lo que dos áreas necesitan va al núcleo (lo vigila `scripts/guardas/areas-de-cotizaciones.test.ts`).
- La composición del navegador del núcleo queda en la raíz (la nombran los `vi.mock`); la de un área, en `areas/<área>/composicion.client.ts`, la importa sólo su feature y ningún barril la reexporta.
- Lo que un área llena en una pantalla del núcleo es un **hueco** (tipos sin código en `features/hoja/components/huecos.ts`), que `src/app` une por `pantallas/<área>-<pantalla>.ts`; un hueco vacío es un objeto sin componentes.

## Tablas

`formulas_del_origen`, `formulas`, `plantillas_tarjeta`, `tonos`, `cotizaciones_niveles`, `tablas_referencia`, `tablas_referencia_filas`, `cotizaciones` (con `hermana_id` y `tarjeta_retoques`), `cotizaciones_revisiones`, `cotizaciones_comentarios`, `cotizaciones_adjuntos`, `cotizaciones_reportes`, `cotizaciones_favoritos`, `cotizaciones_aprobadas`, `comprobantes`, `comprobantes_contadores`, `comprobantes_ajustes`.

## No se rompe

- Una cotización se recalcula siempre con su `formula_id`; el snapshot (`valores`, `fuentes`, `tipos_cambio`, `totales`) es la autoridad.
- Nadie escribe `cotizaciones`, `cotizaciones_revisiones`, `cotizaciones_aprobadas`, las tablas de referencia, comentarios, adjuntos, reportes ni favoritas directo: una escritura nueva es una RPC `security definer`, nunca un grant.
- Una función que pueda devolver lo oculto (`valores|fuentes|totales|tipos_cambio`, el `diff`, `formulas.*`, las tablas de referencia) entra al inventario de `supabase/tests/cotizaciones-visibilidad.sql` y a la matriz por nivel de `cotizacion-hoja.sql`.
- Un nodo nuevo = tipo en `nodos.ts` + caso en `referenciasDe()`, `validar_formula()`, `_diseno_auxiliares()`, `_nodos_en_par()` y el juego.
- `_cotizaciones_lote_del_listado()` es espejo de `cotizaciones_listado()`: si cambia una ruta del listado (o la policy «cotizaciones: leer»), cambia la del lote; la clase nunca es columna de un índice (`enum_eq` no es leakproof).
- La policy de `cotizaciones_aprobadas` espeja «cotizaciones: leer»: si una cambia, cambia la otra.
- Un lugar de la forma 2 que nombre un dato entra a `_plantilla_cuadricula_datos()` y a su espejo `datosNombrados()` (si no, queda fuera de las reglas y de K4).
- Algo nuevo que la tarjeta dibuje entra a la huella (`cotizacion_imagen_huella()`); un cambio en cómo se dibuja o se resuelve una celda sube `VERSION_DEL_DIBUJO`.
- `actualizadoEn` (y toda versión esperada) es el texto de la base con microsegundos: **nunca pasa por `Date`**.
- Los textos de candado, estado y faltante son propios, nunca el mensaje de la base, salvo los PT409 de guardar, publicar, el ⚙, revertir, tablas y `plantilla_*`, y los de comprobantes.
- Con el Modo Live la configuración es de sólo lectura en pantalla (`SOLO_LECTURA_EN_EL_LIVE`); las actions y la RLS usan los permisos reales.
- El asesor de la tarjeta, el PDF y la imagen es quien mira o comparte (`leerAsesorQueMira()`), nunca el autor.
- Con el Live, la ayuda se arma sin lo oculto en el servidor (`ayudaDeLaHoja(crudo, live)`, `live` desde `src/app`) y la tabla la recorta `cotizacion_tabla(p_nodo, p_bloque)`; la memoria de tablas lleva ese bloque en la clave y `_cotizacion_hoja` nunca copia `filas_ocultas_en_live`.
- El PDF va siempre con cifras (`formatearMonto()`), aunque el Live esté encendido: es lo que se entrega al cliente.

## Ojo

- `recalcularAlAbrir()` va después de leer la hoja.
- La lista del «⋯» de las filas sale por `pantallas/listado.ts`, nunca por `client.ts` (ese barril trae el JS de la hoja).
- Los `loading.tsx` de la hoja importan `pantallas/esqueleto-de-hoja.ts`, nunca el barril de su pantalla.
- `hoja-de-una-guardada.ts` viaja al navegador sin Zod; su lectura de servidor es `hoja-de-una-guardada-lectura.ts`.
- El historial (`composicion-historial.client.ts`) y las revisiones van aparte de `composicion.client.ts`: lo que importa la hoja viaja en frío.
- react-pdf, el dibujo de la imagen y `sharp` se cargan con `import()`: nunca llegan al navegador.
- Quien suma al «⋯» de la guardada (`useAporteAlMenu()`) no lee las líneas: se dibujaría en bucle.
- «Compartir» pide la imagen al abrirse (`adelantarLaImagen()`): la toma sólo la primera lectura; «Reintentar» y releer piden otra.
- Los diálogos del listado van dentro del Drawer del resumen mientras está abierto: montados fuera, abrirlos lo cerraría.
- La ranura de la cabecera reserva su lugar con `CabeceraQuieta`: un alto reservado no alcanza.
- La hoja del lienzo (`hojaDeLaVistaPrevia()`) no usa `LugaresDeLaHoja`: leería `?ayuda=` y `?panel=` y chocaría con la pestaña.
- Las `key` de los editores de la hoja y de la plantilla no llevan la versión que acaban de guardar; los modales de publicar y descartar viven fuera de esa `key` («Recargar» tras un PT409 no pierde la nota).
- `diseno` replica la lectura y escritura de `formula`: un área no importa otra.
- Componentes y hooks se llaman «color»; tabla, RPC, actions, schemas e infra conservan «tono».
- Lo que va a un `jsonb` o `text` pasa por `revisarTextoParaLaBase()` (un `\u0000`, un surrogate suelto o más de 8 niveles no los lee la base).
- `casos-de-conversion.json` lo genera su test con `ACTUALIZAR_CASOS=1`; Prettier no lo toca.
- `fuentes[id]` pinta la XCell (`override` → anillo, `sugerido` → punto): nunca derivarlo comparando números.
- `comprobantes_contadores` es tabla, no sequence: la numeración no puede tener huecos.
- Cambiar una fórmula del seed = cambiar su caso del juego (`semilla.test.ts`) y su diseño.
