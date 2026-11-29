# datos

Exportación e importación CSV: cada persona lo suyo, el dueño todo; vista previa por fila, importa las válidas y deja el informe.

## Entra y sale

- `/datos` (pestañas Exportar e Importar; «Importar» apagada con «Tu rol no importa datos.» sin permiso, y pedirla así abre «Exportar») y
  `POST /datos/exportar` (exportar todo por un flujo). Entidades: `leads`, `vehiculos` (`origen` obligatorio) y `cotizaciones` (`origen` optativo).
- **Los listados no dependen de `datos`:** el CSV de lo propio vive en `leads` (`shared/lib/csv`); aquí, el **todo del dueño**
  (`datos.exportar.todo`, `datos.importar.todo`) e `importar-csv`. La importación total convierte en el navegador con las reglas de los dueños.
- Recorrido: R7 de `e2e/fase-9-recorrido.spec.ts`, con `datos-importar-funcion.spec.ts` contra `importar-csv` servida.

## Archivos clave

- `entities/plantillas.ts` — el **archivo normalizado** (columnas y validadores por entidad, `LIMITES_DEL_ARCHIVO`, `FILAS_POR_LOTE`), sin un
  solo import: la función edge lleva una copia exacta.
- `infra/importar.ts` + `composicion.ts` — el pase se pide en la acción con la sesión del pedido y la función se despierta en `after()`;
  `llamarImportarCsv` manda sólo el pase, sin ninguna clave.
- `features/importar/actions/crear.ts` (`crearConPermiso`) — `motivoParaNoImportar` (espejo de `importacion_crear`) antes de la base; un destino
  igual a quien importa va `null`; la ruta la arma el servidor (`rutaDelArchivo`).
- `features/importar/lanzar.ts` — subir → crear → quitar el objeto sólo ante un rechazo seguro (`sin_permiso`, `regla`, `validacion`); con un
  fallo dudoso queda, y reintentar con el mismo id y texto da `repetido`. `convertir-por-tramos.ts`: de a 500, cediendo el hilo.
- `use-sondeo-de-avance` — cada 5 s y sólo con alguna importación en curso; el informe de las rechazadas se lee de a 1.000.
- `infra/cliente-del-flujo.ts` — `prepararSesion()` y el cliente de token fijo del flujo (ver «Ojo»).
- `infra/exportacion.ts`, `vehiculos.ts`, `cotizaciones.ts` — de a 1.000 de `datos_exportar_leads()` y de las tablas (no `vehiculos_inventario()`
  ni `cotizaciones_listado()`); nombres por `leads_vista_por_ids` y `vehiculos` de a `IDS_POR_CONSULTA_DE_NOMBRES`.
- `features/exportar/lecturas.ts` — el orden de exportar todo, escrito una vez (`seguirCon`): una entidad sólo trae su fuente
  (`fuente-de-<entidad>.ts`, `columnas-de-<entidad>.ts`).

## Tablas

- `importaciones`, `importaciones_filas` (lo que no entró, con campo y motivo): se leen desde el navegador bajo la RLS de quien mira, sin `mapeo`
  ni `archivo_ruta`. `importaciones_pases` (sólo `service_role`).
- `perfiles` (`infra/personas.ts`): sólo `id, nombre` de las activas sin bloqueo, hasta 100. Nunca el correo.
- `datos_exportacion_registrar()` (definer): exige `datos.exportar.todo`, ≤ 250.000 filas, filtros `desde`/`hasta`/`origen`, 3 por hora por persona y
  entidad (`{ok: false, libre_en}`); deja `datos.exportado` en `actividad` sin datos de nadie.
- `datos_exportar_leads()` (invocadora, se inlinea en PostgREST): **no le pongas** `strict`, `search_path`, `security definer`, `volatile` ni
  `begin atomic`. La RLS decide; no pide el permiso.
- `importacion_crear()` (idempotente por id) exige los permisos; `importacion_empezar`, `_procesar_lote` y `_terminar` son **sólo `service_role`**
  y vuelven a mirar los permisos de quien importa en cada lote. `importacion_pase_emitir` (5 min) e `importacion_abrir` (un uso, 10 min).
- Jobs `importaciones-continuar` (cada 2 min; sin avance en 24 h → `fallida`) e `importaciones-filas-purgar` (informe a los 30 días, pases a los 7).

## No se rompe

- Exportar respeta RLS y va con la sesión: el teléfono completo sale sólo de la propia cartera; «todo» no trae lo privado de carteras ajenas.
- Importar nunca pisa: un teléfono existente es «ya existe» sin nombrar a nadie, y lo del limbo no se adopta en bloque (`adoptar` es por lead).
- En la total el lead lo crea el destino (`asignar_a`) en su cartera; perder el permiso o el destino a mitad deja `fallida`, nunca cambia de
  dueño. La identidad se repone en cada salida (`_importacion_previo`, `_importacion_fijar`, `_importacion_volver`: sólo los ejecuta su dueño).
- `/leads` no toma una total: `leads_importar_lote` y `leads_importacion_terminar` dan 42501 y `leads_importaciones_recientes` no la lista;
  `importaciones.archivo_ruta` es nulo sólo en la de `leads`.
- Deshacer una total: sólo terminada o fallida, con `datos.importar.todo` si tuvo destino, ≤ 2.000 leads, «intacto» contra el destino.
- El CSV usa `;` o `,` detectado; al exportar, UTF-8 con BOM (Excel en español).
- El bucket `importaciones` guarda el archivo normalizado; `importar-csv` sigue la marca `procesadas` de la base (nunca su cuenta) y borra el
  CSV al terminar o fallar.
- **`plantillas.ts` y `shared/lib/csv/leer.ts` tienen copia exacta en `supabase/functions/importar-csv/`**: se edita `src/` y se copia
  (`scripts/guardas/areas-c/importar-csv-copias.test.ts`).
- Una fila normalizada por cada fila de la persona, también la rechazada (la `n` del archivo es la `n + 1` de la persona), validada con
  `plantillas.ts`; los motivos que repiten la celda quedan sólo en `importaciones_filas`, nunca en un log.
- Convertir por tramos da **exactamente** lo de una pasada (lo visto de teléfonos cruza los tramos). Reintentar reusa el id sólo con el mismo
  texto, entidad, mapeo, destino y origen. El destino no se filtra por `leads.crear`: lo rechaza `importacion_crear`.
- Las rechazadas nunca nombran a la dueña de un lead existente; las celdas salen sólo del archivo en memoria. «En pausa» se mira antes que
  «Esperando». `crearImportacion` no revalida: si la lista pasa al servidor, se suma.
- Exportar todo: permiso → sesión → layout y catálogos → conteo hasta `TOPE_POR_ENTIDAD` + 1 → **registrar** → flujo. Con más del tope o
  ninguna fila no se registra; 42501 o cupo gastado dan 403 o 429 sin leer; nunca dos registros ni más filas que las registradas (mismo
  instante de corte). Lo prueba `route.test.ts`.
- Vehículos y cotizaciones bajo la RLS de quien exporta; un origen que no está da 404 `vacia` sin contar ni registrar; uno inactivo exporta;
  los nombres sólo de lo que se ve y lo que no llega va vacío (`route-vehiculos.test.ts`, `route-cotizaciones.test.ts`,
  `supabase/tests/areas/datos/`).
- La pantalla no decide: el permiso, el cupo y las filas los exige la base. `EXPORTACIONES_POR_HORA` espeja el 3 de
  `datos_exportacion_registrar`.
- Un fallo a mitad del flujo, o un token a menos de 30 s de vencer, corta con error: nunca un CSV que parezca entero.

## Ojo

- `datos.exportar.todo` / `datos.importar.todo` ven datos de otros en bloque: sólo para el dueño. Exportar sin `datos_exportacion_registrar`
  salta el permiso y el límite.
- **`getSession()` sólo en `prepararSesion()`**: el token crudo se toma de la sesión y se verifica ese mismo con `getClaims(token)`. El flujo lee
  con un token fijo (refrescar a mitad rotaría el refresh token y cerraría la sesión); con menos de 5 min se renueva dentro del pedido, antes de
  crear la `Response`.
