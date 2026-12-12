# repuestos

Proyectos de repuestos (por vehículo o externos), sus ítems en el flujo del origen, imágenes, stock, compras (costos) y cotizador versionado.

Abierto: `docs/PENDIENTES.md`.

## Entra y sale

- Entra: `/repuestos` (`?origen=`, `?vista=stock|cadena`), `/repuestos/[id]` (`?ayuda=` en una cotización; en la hoja `?vista=tabla|tarjetas`, `?fase=`, `?orden=`), `/repuestos/configuracion/*`; sale
  por sus entradas (`docs/MAPA.md`).
- No importa ningún módulo: `vehiculos`, `leads`, `buscador`, `logistica` y `equipo` los compone `src/app/(app)/repuestos/`
  (render prop, hueco, props o `fuentes-del-alta.ts`).
- Las actions **no salen por los barriles** y comprueban su permiso con `puede()` antes de la base.
- Se parte por **área** como `logistica` (las carpetas de `entities/`): `features|entities|infra/<área>/`, `areas/<área>/{index,client,composicion}.ts`, `pantallas/<área>[-<pantalla>].ts`; las entradas de la raíz sólo hacen
  `export *`. **Un área no importa otra y el núcleo no importa ningún área** (`areas-de-repuestos.test.ts`).

## Archivos clave

- `entities/cotizador/formula.ts`: importado = costo × factor + logística + caja; local = (costo + logística + caja) × (1 + recargo); el unitario al
  múltiplo de `redondeo` (mitad hacia arriba) × cantidad. Exacta con `decimal.ts` (nunca `float`). `casos-del-cotizador.json` corre
  en `formula.test.ts` y `areas/repuestos/cotizador.sql` (`casos.test.ts` cae si difieren); la de la base, `_repuesto_cotizacion_linea`:
  cambiar una exige la otra y el JSON.
- `entities/cotizador/costo-por-factor.ts`: «Costo × factor» (`decimal.ts`, 2 decimales): sólo se ve, nunca viaja en `pedidoDeGuardar`.
- `entities/cotizador/destino-de-la-cifra.ts`: la celda de una cifra de la ayuda (en Caja, sólo una del snapshot).
- `entities/cotizador/hoja-editable.ts`: lo de una `XCell` pasa a texto exacto (`montoDeCelda`); `pedidoDeGuardar` nunca manda totales ni sugerencias (↺ =
  `null`); el error de una línea llega a su celda por `details` + `hint`.
- `infra/items/guardar.ts`: una celda es un `update` por columna versionado (`.eq('actualizado_en', …)`): cero filas nunca es éxito; `colaPorClave` pone
  en fila las celdas de un ítem.
- La hoja «Pedidos»: `entities/items/columnas-de-la-tabla.ts` fija las 16 columnas (Proveedor sólo con `repuestos.costos.ver`) y `features/items/components/celdas-de-la-tabla.tsx`
  dibuja cada una, igual en la tabla y en las tarjetas. La vista (`repuestos.items_vista`) la elige `useVistaDeItems`; la fila lleva `transporte` (de `logistica`) y el proveedor
  llega aparte desde `src/app`. Contenedor, salida y llegada estimada abren el popover de `logistica` por el hueco `transporte` de `HuecoDeLaHoja`.
- Panel del ítem (`?item=`): cabecera, «Estado y seguimiento» («Paso» de `logistica`, «Cotización al cliente» de `cotizador` y la línea de tiempo corta de `logistica`; los une `src/app`; sin clave no lee cotizaciones: vacío no es «Por cotizar»), «Datos del pedido» (las celdas de la tabla en su lugar) y «Transporte» (el popover de `logistica` lo dibuja el propio panel por `ContextoDelItemAbierto`); lo que no cabe, «Editar …» en el «⋯» (`?editar=`).

## Tablas

`repuestos_catalogos`, `repuestos_proyectos`, `repuestos_items`,
`repuestos_items_imagenes`, `repuestos_stock_movimientos`, `repuestos_compras`, `repuestos_cotizador_config`, `repuestos_tramos_logistica`,
`repuestos_cajas`, `repuestos_cotizaciones`, `repuestos_cotizaciones_lineas`, `repuestos_cotizador_ayudas` (+ `_filas`).

## No se rompe

- **El flujo sale de `repuestos_proyectos.flujo_id`** (fijo desde que se crea), nunca del vehículo, que quien mira puede no ver. Cuáles se
  ofrecen, `repuestos_flujos_visibles()`; `/repuestos` entero es de uno (`entities/flujo/origen-de-repuestos.ts`).
- Un origen sin «Usa repuestos» o sin fases no deja crear (`repuesto_proyecto_crear`, 23514, `detail` `origen_sin_repuestos|origen_sin_fases:<id>`).
- Es el **ítem**, no el proyecto, el que recorre el flujo (`cambiar_fase(repuesto_id)`); el estado del proyecto se deriva. Nace en la única fase inicial
  activa (si hay cero, varias o algo que decidir, sin fase).
- Ningún costo vive en `repuestos_items` (RLS no esconde columnas): compras y pagos tienen su tabla y `repuestos.costos.*`. Proveedor del ítem: su compra
  viva más reciente (`repuestos_proveedores_de_items`).
- Proyectos e ítems se crean, cierran, eliminan y restauran **sólo por RPC** con `repuestos.editar` (`eliminado_en`, `cerrado_en`, `vehiculo_id`, `fase_id`,
  `stock_cantidad` sin grant de UPDATE). Un proyecto sólo se elimina vacío. El `update` de un ítem lo vigila `repuestos_item_escritura`: ítem vivo (`PT409`),
  proyecto vivo y abierto (23514), valor activo de su catálogo (22023, hint = columna) y cantidad ≥ lo entrado por `sobrante`.
- `ap_vence_el` (Vencimiento AP) sólo por `repuesto_proyecto_ap_guardar`. La página lee `repuestos_items_del_proyecto()` (una llamada, ≤ 201 filas);
  el transporte del ítem es de `logistica`.
- Un ítem con historial, documentos, compras, gastos o stock no se borra: pasa a stock o se marca perdido.
- Imágenes: **tope 8 por ítem** (`repuestos_imagen_integridad`), insert y delete sólo de un ítem vivo de un proyecto abierto. La app **no borra objetos**
  (`repuestos_imagen_encolar` por refcount; Storage sin policy de borrar); subir pasa por `puede_objeto_de_repuesto`.
- Un valor de catálogo en uso no se borra: se desactiva. Bajo `repuestos.configurar` se actualiza sólo `nombre`, `activo` y `orden`.
- El cliente de un proyecto lo valida el trigger `lead_visible_al_escribir`. La cabecera manda el lead y dice su teléfono como su ficha (`clienteDeLaCabecera`): el de
  `leads_vista` (enmascarado fuera de la cartera) o, con el proyecto abierto y `repuestos.cliente.ver`, el de la ficha por trabajo (id, nombre y teléfono, recortados
  en `src/app`); nunca un `select` a `leads`. Sin lead, lo escrito (`cliente_telefono`); sin acceso, «Cliente que no puedes ver» sin dato alguno. En la lista, `repuestos_proyectos_listar()`.
- **El stock se mueve sólo por RPC** (`repuesto_stock_mover|reasignar`, ítem `for update`, `PT409` si cambió): nunca negativo; `sobrante`
  no pasa de la cantidad; `en_stock_desde` lo fija y limpia la base (con stock, el ítem no cuenta para la espera); el destino cerrado no recibe.
  Va `p_unidades` (`p_cantidad` es tamaño en `escala.sql`).
- **Las compras se escriben sólo por RPC** (`repuesto_compra_guardar`, idempotente por id). `monto_base` y el tipo de cambio los pone la base (el por
  defecto vigente) y se congelan; mandarlos da 22023. Proyecto cerrado: 23514.
- **El margen** (`repuestos_proyecto_margen`) lo calcula la base por moneda (`entities/compras/margen.ts` no suma); un ítem vivo sin precio o moneda la vuelve nula.
- Un pago de proyecto no lleva lead (22023, hint `lead_id`); `pago_anular|eliminar` no quitan el último si un ítem vivo está en una fase con
  `proyecto.pago_cliente`.
- Costos (Pagos, Compras, «Proveedor», hito de pago): `puede(permisos, 'repuestos.costos.ver')`, nunca el rol; sin él no se leen.
  «Cotizaciones» pide `repuestos.cotizar`; su lista trae repuestos por bloque y creador en la misma lectura (`entities/cotizador/lista-del-proyecto.ts`). Cada botón del siguiente pide la clave de la base.
- Ningún nombre de fase arma los pasos: un hito sale de `CLAVES_DE_HITO` y va antes de la primera fase activa que lo pide.
- `repuestos_cotizador_config` es append-only (vigente = id más alto); una cotización congela `config_snapshot`. Tramos y cajas se desactivan, no se borran;
  dos tramos activos de una moneda no se cruzan (`trg_tramo_sin_solape`, 23P01). Decimales como texto canónico (`decimalCanonico`; «2.000» es 2000 en es-BO).
- Tablas de ayuda: sólo por RPC (`repuestos_cotizador_ayuda_guardar|mover`), fuera del snapshot y de la fórmula; topes en la base y
  `entities/cotizador/ayuda.ts`.
- **Las cotizaciones se escriben sólo por RPC** (`repuestos_cotizacion_crear|guardar|aceptar|anular`, `repuestos.cotizar` y proyecto abierto): `_guardar`
  recalcula con **su** snapshot (mandar `total` da 22023); **una sola aceptada por proyecto**; `_anular` no revierte precios; aceptada o anulada no se
  edita. `<HojaDeLectura>` muestra lo guardado, nunca recalcula.
- `itemAbiertoDe()` lee `?item=` **sólo sin `?panel=`**. `leerItemDelPanel()` dice igual «no existe», «en la papelera», «no se ve» y «su proyecto no se ve».
- Listas: la Cadena, una consulta por fase (`TAMANO_DE_COLUMNA + 1`, nunca por tarjeta) y «Ver más» por `(fase_desde, id)`; los números del Modo Live,
  `TOPE_DE_LOS_NUMEROS + 1`; Inicio, `TOPE_DE_INICIO`. «Por mover» es «en vuelo», no «listo».

## Ojo

- Las esperas vehículo↔repuestos (`fases_requisitos.espera_fase_id`) viven en `_repuesto_ante_espera` (rama `hijos` de `evaluar_requisitos`, `flujos`): si la recrea, la conserva. Lo que terminó sin llegar no frena.
- Las esperas en la unidad no escuchan `logistica:unidad-cambio`; su tipo es estructural (cast en `huecos-de-la-unidad.tsx`).
- Por encima del último tramo no hay sugerencia: «Sin total · Falta la logística», nunca 0.
- La policy de leer proyectos está copiada en `_chat_mencion_visible` (`chat`): si cambia, cambia allí.
