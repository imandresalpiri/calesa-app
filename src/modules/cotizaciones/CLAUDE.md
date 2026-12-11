# cotizaciones

Cotizador configurable: fórmulas por origen (grafo de nodos versionado), XCell con ⚙ de default global, tablas de referencia, snapshot por cotización, preventa/final, versiones, comentarios, adjuntos, reportes, plantilla de tarjeta, PDF y comprobantes.

Dominio: `docs/COTIZADOR.md`; rutas, RPC y pantallas: `docs/MAPA.md`.

## Entra y sale

- Entra: `/cotizaciones`, `/cotizaciones/nuevo?origen=&lead=&vehiculo=`, `/cotizaciones/[id]` (y `pdf`, `imagen`, `compartir`), `/cotizaciones/comparar`, las pestañas Planilla · Hoja · Tarjeta de `/configuracion/origenes/[id]/` (`?formula=`; sin él, la fórmula de trabajo) y el bloque «Cotizaciones» de la matriz de Roles. Los orígenes llegan por props de `src/app`.
- Sale: `index.ts`, `client.ts`, `pantallas/<área>-<pantalla>.ts`.
- Desde un vehículo: `?panel=compartir-vehiculo&para=<id>` (`FuenteDeCompartir`).
- Depende de `leads`, `vehiculos`, `empresa`, `equipo` y `artes` (sólo `@/modules/artes/client`, al compartir).

## Áreas

El módulo se parte por **área**; lo compartido es el **núcleo** (hoja, guardar, encima, revisiones, historial, fichas, privada, niveles, motor, compilador, validadores). Lista y carpetas del núcleo: `scripts/guardas/areas-de-cotizaciones.ts`.

- `listado` — `/cotizaciones`, el resumen y la fila de tarjetas de las fichas. Con `?lead=` busca desde 2, por la ruta del lead.
- `tarjeta` — la vista previa, el PDF, la imagen de la tarjeta, «Compartir» y el asistente.
- `plantilla` — el editor de la pestaña «Tarjeta» (sólo la forma 2).
- `formula` — la pestaña «Planilla» y «Versiones».
- `formulas-del-origen` — la barra de la fórmula (`areas/formulas-del-origen/CLAUDE.md`).
- `diseno` — el editor de la pestaña «Hoja» y los colores.
- `tablas` — las tablas de referencia (drawer «Tablas» y edición en la ayuda).
- `aprobada`, `final`, `papelera`, `comprobantes`, `comentarios` — su `areas/<área>/CLAUDE.md`.

Reglas de las áreas:

- Cada una vive en `features|entities|infra/<área>/`, con entradas `areas/<área>/{index,client,composicion}.ts` (la composición empieza con `import 'server-only'`); una carpeta nueva se suma a un área o al núcleo en la guarda.
- Las entradas de la raíz sólo llevan `export * from './areas/<x>/<mismo nombre>'` (un nombre repetido entre áreas: error de `tsc`).
- Un área importa lo suyo y el núcleo, **nunca otra área**; el núcleo no importa áreas; adentro nadie importa las entradas de la raíz (cuentan `import type`, `import()` y los tests). Lo que usan dos áreas va al núcleo (lo vigila su test).
- La composición del navegador del núcleo, en la raíz (la nombran los `vi.mock`); la de un área, en `areas/<área>/composicion.client.ts`: sólo la importa su feature y ningún barril la reexporta.
- Lo que un área llena en una pantalla del núcleo es un **hueco** (tipos sin código en `features/hoja/components/huecos.ts`); `src/app` lo une por `pantallas/<área>-<pantalla>.ts`; vacío, es un objeto sin componentes.

## Tablas

`formulas_del_origen`, `formulas`, `plantillas_tarjeta`, `tonos`, `cotizaciones_niveles`, `tablas_referencia`, `tablas_referencia_filas`, `cotizaciones` (con `hermana_id` y `tarjeta_retoques`), `cotizaciones_revisiones`, `cotizaciones_comentarios`, `cotizaciones_adjuntos`, `cotizaciones_reportes`, `cotizaciones_favoritos`, `cotizaciones_aprobadas`, `cotizaciones_final_anotaciones`, `comprobantes`, `comprobantes_contadores`, `comprobantes_ajustes`.

## No se rompe

- Una cotización se recalcula siempre con su `formula_id`; el snapshot (`valores`, `fuentes`, `tipos_cambio`, `totales`) es la autoridad.
- Nadie escribe `cotizaciones`, `cotizaciones_revisiones`, `cotizaciones_aprobadas`, las tablas de referencia, comentarios, adjuntos, reportes ni favoritas directo: una escritura nueva es una RPC `security definer`, nunca un grant.
- Una función que pueda devolver lo oculto (`valores|fuentes|totales|tipos_cambio`, el `diff`, `formulas.*`, las tablas de referencia) entra al inventario de `supabase/tests/cotizaciones-visibilidad.sql` y a la matriz por nivel de `cotizacion-hoja.sql`.
- Un nodo nuevo = tipo en `nodos.ts` + caso en `referenciasDe()`, `validar_formula()`, `_diseno_auxiliares()`, `_nodos_en_par()` y el juego.
- `_cotizaciones_lote_del_listado()` es espejo de `cotizaciones_listado()`: si cambia una ruta del listado (o la policy «cotizaciones: leer»), cambia la del lote (`p_cumplen` no entra: la agrupada pregunta aparte).
- Espejos (si uno cambia, cambia el otro): la policy de `cotizaciones_aprobadas` y «cotizaciones: leer»; la vigencia (`vence_el`, `vencida`) de `cotizaciones_destacadas_del_lead()` y la de `cotizaciones_listado()`.
- Un lugar de la forma 2 que nombre un dato entra a `_plantilla_cuadricula_datos()` y a su espejo `datosNombrados()` (si no, queda fuera de las reglas y de K4).
- La `variante` de una celda `logo`: espejo `celdas-de-cuadricula.ts` ↔ `_plantilla_cuadricula_forma()`.
- Algo nuevo que la tarjeta dibuje entra a la huella (`cotizacion_imagen_huella()`); un cambio en cómo se dibuja o se resuelve una celda sube `VERSION_DEL_DIBUJO`.
- `actualizadoEn` (y toda versión esperada) es el texto de la base con microsegundos: **nunca pasa por `Date`**.
- Los textos de candado, estado y faltante son propios, nunca el mensaje de la base, salvo los PT409 de guardar, restaurar, publicar, el ⚙, revertir, tablas y `plantilla_*`, y los de comprobantes.
- Con el Modo Live la configuración es de sólo lectura en pantalla (`SOLO_LECTURA_EN_EL_LIVE`; actions y RLS usan los permisos reales) y la ayuda se recorta (`ayudaDeLaHoja(…, live)`, `cotizacion_tabla(…, p_bloque)`, `claveDeLaTabla()`); el PDF va siempre con cifras (`formatearMonto()`): es lo que recibe el cliente.
- El asesor de la tarjeta, el PDF y la imagen es quien mira o comparte (`leerAsesorQueMira()`), nunca el autor.

## Ojo

- `recalcularAlAbrir()`, después de leer la hoja.
- La lista del «⋯» de las filas sale por `pantallas/listado.ts`, nunca por `client.ts` (ese barril trae el JS de la hoja).
- `hoja-de-una-guardada.ts` viaja al navegador sin Zod; su lectura de servidor, `hoja-de-una-guardada-lectura.ts`.
- El historial (`composicion-historial.client.ts`) y las revisiones, aparte de `composicion.client.ts`: lo que importa la hoja viaja en frío.
- react-pdf, el dibujo de la imagen y `sharp`, sólo por `import()` en el servidor.
- Quien suma al «⋯» de la guardada (`useAporteAlMenu()`) no lee las líneas (se dibujaría en bucle).
- «Compartir» pide la imagen al abrirse (`adelantarLaImagen()`): la toma sólo la primera lectura; «Reintentar» y releer piden otra.
- Los diálogos del listado, dentro del Drawer del resumen abierto (fuera, abrirlos lo cerraría).
- La ranura de la cabecera y el lugar del vehículo reservan con una copia quieta (`CabeceraQuieta`, `TarjetaDelVehiculoQuieta`, sin los `data-` de la tarjeta, que los e2e tomarían), no con un alto. La tarjeta baja por `AlLugarDelVehiculo`, un contenedor móvil: no se remonta.
- La hoja del lienzo (`hojaDeLaVistaPrevia()`) no usa `LugaresDeLaHoja`: leería `?ayuda=` y `?panel=` y chocaría con la pestaña.
- La `key` de los editores de la hoja y de la plantilla no lleva la versión recién guardada; los modales de publicar y descartar, fuera de esa `key` («Recargar» tras un PT409 no pierde la nota).
- `diseno` replica lectura y escritura de `formula`.
- Componentes y hooks se llaman «color»; tabla, RPC, actions, schemas e infra conservan «tono».
- Lo que va a un `jsonb` o `text` pasa por `revisarTextoParaLaBase()` (la base no lee un `\u0000`, un surrogate suelto ni > 8 niveles).
- `casos-de-conversion.json` lo genera su test con `ACTUALIZAR_CASOS=1`; Prettier no lo toca.
- `pnpm semilla:cotizador` escribe la semilla desde la demo: regenerarla mueve las cifras de `semilla*.test.ts`.
