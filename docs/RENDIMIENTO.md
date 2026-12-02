# Rendimiento

Los topes vigentes de cada superficie que crece, su índice y el comando que los mide. La regla está en `.claude/rules/escala.md`. Un
presupuesto no se sube para hacer pasar una medición: se explica o se arregla (salvo la regla del 5 % de `.claude/rules/e2e.md`, que se
anota aquí con una línea). Tope = lo que se dibuja o se lee de una vez; presupuesto = lo que asserta la medición.

- **Dónde están los números:** tamaños de página en `src/shared/lib/paginacion.ts`; JS en frío y documentos en
  `e2e/soporte/presupuestos.ts`; ms, buffers y bytes de cada medición en su `supabase/tests/medir-*.sql` o su spec (con el motivo). Aquí
  van la ruta, el índice, la medición y los límites; un número sólo si no vive en el código.

## Cómo se mide

- `pnpm db:medir` (`scripts/medir-listado.mjs`, títulos en `scripts/mediciones.mjs`): cada `medir-*.sql` en una transacción que se
  revierte, como `authenticated`, plan genérico (`force_generic_plan`), `EXPLAIN (ANALYZE, BUFFERS)`, mediana de 5 de 7; asserta la forma
  del plan (índice nombrado, sin recorrer la tabla, lo descartado). `MEDIR_SOLO=<archivo>` corre uno.
- `pnpm db:sembrar-volumen` (62.000 leads, `-- --leads 200000` → 212.000; 10.000 vehículos, 50.000 cotizaciones; termina en
  `vacuum analyze`) y `pnpm db:medir:volumen` (`medir-escala.sql`, la
  dueña con «todos» y Ana con «propios», y las demás de volumen); después, `pnpm db:reset`. Lo que siembra en su transacción hace
  `vacuum` antes y después; lo que siembra cotizaciones vacía la tabla con `truncate … cascade` adentro.
- Buffers por relación (`pg_stat_get_xact_blocks_fetched`), nunca totales: el autovacuum de las tablas de permisos los mueve.
- «No crece con N» = con 250.000 ≤ máx(1,5 × t; t + 3 ms) y buffers ≤ 1,2 × + 20 de los de 50.000. Cada guarda se prueba con una
  versión mala (cuadrática, N+1, sin el índice) que debe caer.
- Pantalla: `E2E_VOLUMEN=1 pnpm test:e2e` (volumen por SQL en `e2e/soporte/sql.ts`): pedidos, bytes y nodos, sin cronómetros (salvo
  «Compartir», que la persona pidió en segundos). JS en frío: los `.js` gzip que nombra el documento (`e2e/soporte/js-en-frio.ts`), en
  `e2e/presupuesto-js.spec.ts`.
- Jobs y baja con transacciones de verdad (`medir-jobs.sql`, `medir-bajas.sql`; pausa el cron `equipo-bajas`); `pnpm db:carreras` para
  los candados. Lo que escribe a disco depende de un `fsync` lento: si cae sin que cambie el trabajo (lotes, buffers), se anota con su
  carga; no se afloja el tope ni se reintenta a ciegas.
- Sin volumen ni `medir-*.sql` (no crecen): `eventos`, `tareas`, `conversaciones`, `mensajes`, `repuestos_*`, `artes_*`, `visitados`,
  `importaciones_leads` y las de configuración.

## Al borde

A menos del 5 % de su tope en la última medición (medido / tope):

- JS en frío (KB gz): `/leads/[id]` 602,9 / 610 · `/vehiculos/[id]` 546,2 / 550 · `/cotizaciones/nuevo` 489,3 / 490 ·
  `/cotizaciones/[id]` 496,3 / 500 · `/cotizaciones` 404,2 / 410 · `/cotizaciones/papelera` 445,6 / 450 · `/logistica/vehiculo/[id]`
  481,1 / 490 · `/logistica` 378,0 / 390 · `/vehiculos` 509,9 / 530 · del origen `/fases` 460,2 / 470, `/planilla` 511 / 520, `/hoja`
  424,5 / 430, `/tarjeta` 432 / 440, `/campos` 420,1 / 430, `/categorias` 420,8 / 430, `puesta-en-marcha/formula` 462,5 / 470.
- Documento: `/perfil` 133,2 / 139 KB; la ficha del vehículo sobre `/perfil` 69,3 / 73 KB; `/cotizaciones/papelera` 488,5 / 490 KB.
- Nodos y bytes: inventario con 100 filas 6.150 / 6.300 nodos; listado de leads con 100, 3.435 / 3.610; «De este vehículo» 5.327 /
  5.600 B; vista previa de la tarjeta 17.929 / 18.700 B; pestaña «Tarjeta» con volumen 267.903 / 280.700 B; el ⚙ en la subasta 565 /
  585 nodos.

## Seguimientos de un lead

- Ficha: los últimos 3 (`PRIMEROS_DE_SEGUIMIENTOS`, `lead_seguimientos(p_tamano := 3)`, uno de más para «Ver todos»); «Ver todos»
  (`?todos=seguimientos`) por `TAMANO_DE_VER_MAS` hasta `TOPE_DE_LO_CARGADO` y luego «Ir a una fecha».
- Índices: `seguimientos_lead_autor_idx (lead_id, usuario_id, ocurrido_en desc, id desc)` y `seguimientos_lead_publicos_idx` (parcial).
  «Recargar» tras un conflicto: primera página + `lead_seguimiento(p_lead, p_id)` por la PK.
- Nada al llegar a la ficha; 1 pedido al abrir; nodos acotados por `content-visibility: auto` por ítem. Mide `db:medir` (página 1 y 501) y `e2e/leads-rapido-volumen.spec.ts` (20.000).

## Recordatorios de un lead

- Ficha: los 3 pendientes más próximos (`PRIMEROS_DE_RECORDATORIOS`, `lead_recordatorios(p_lead, false, null, null, 3)`); «Ver todos»
  (`?todos=recordatorios`) como seguimientos, por lista; «Completados» se lee al abrirse; por id, `recordatorios_vista`. Cada cambio hace
  `router.refresh()` (por el aviso de vencidos, que `lead_ficha()` cuenta hasta 21).
- Índices (parciales): `recordatorios_lead_pendientes_idx (usuario_id, lead_id, recordar_en, id)` y
  `recordatorios_lead_completados_idx (usuario_id, lead_id, completado_en desc, id desc)`; ningún plan descarta filas. Mide como
  seguimientos.

## Actividad

- `/actividad` y la «Actividad reciente»: cursor sobre `id`, `TAMANO_DE_VER_MAS` (`_acotar_pagina(p_tamano, 20, 100)`) hasta
  `TOPE_DE_LO_CARGADO` e «Ir a una fecha»; la reciente, `TAMANO_DE_ACTIVIDAD_RECIENTE` + 1. Ningún total.
- Índices por ruta: `actividad_pkey` («Ir a una fecha» ancla por `actividad_fecha_idx`), `actividad_actor_id_idx`,
  `actividad_tabla_id_idx`, `actividad_registro_id_idx`, `actividad_accion_id_idx`. Registro y primer cambio se leen por la PK de las 20
  elegidas (`_actividad_registro`, CTE `materialized`), nunca filtran ni ordenan; el detalle, al desplegar (`actividad_diff`).
- Mide `medir-actividad-listar.sql` (300.000 filas, sin `Seq Scan` ni `Sort`).

## Agenda

- Calendario: `agenda_rango()`, un pedido por rango ≤ 45 días, tope 200 por clase (`limit 201`, `hay_mas`). Índices: `eventos_inicio_idx`,
  `tareas_responsable_idx` o `tareas_vence_idx` (`agenda.ver_todo`), `recordatorios_usuario_idx`, `vehiculos_cierre_subasta_idx` por
  origen. Límite sin assert: con «propios» la RLS descarta adentro los vehículos ajenos de las subastas vivas del rango.
- Pendientes: tras su `<Suspense>`, `TAMANO_DE_VER_MAS` por grupo (`_acotar_pagina(…, 20, 50)`): `agenda_pendientes()`
  (`tareas_pendientes_idx`, `recordatorios_usuario_idx`) y `agenda_tareas_sin_fecha()` (`tareas_sin_fecha_idx`). Los índices de tareas
  son parciales en `estado = 'pendiente'`: la RPC lleva el literal en plpgsql (por PostgREST el plan genérico no los usa).
- «¿A quién?»: `agenda_quienes_reciben()`, ≥ 3 letras, tope 20, sobre `perfiles`.

## Embarques y contenedores

- `embarques_listar()` y `contenedores_listar()` (definer, `p_origen`): cursor sobre booking o número, `TAMANO_DE_PAGINA_POR_DEFECTO`
  (`_acotar_pagina(p_tope, 50, 100)`), por `embarques_origen_booking_idx` y `contenedores_origen_numero_idx`. El estado es calculado:
  se filtra por fechas y se confirma **mirando ≤ 500 por llamada** (`cortada`, «Seguir buscando»).
- Por fila, en plpgsql y con el alcance de `logistica.ver` resuelto una vez por llamada (nunca `puede_vehiculo()` por vehículo):
  contenedores `limit 101` (`contenedores_embarque_idx`), vehículos ≤ 100 de los primeros 1.000 y «Algo que falta» con **200 evaluaciones
  por llamada** repartidas (`{ n, hay_mas }`).
- `embarque_leer()`, `contenedor_leer()`, `transporte_unidades()` (≤ 200, por id), la lista de una fase filtrada por contenedor o
  embarque: sin `Seq Scan` de `embarques` ni `contenedores`. Bandeja del día: tres rutas con su `order by … limit`
  (`transportes_llegadas_idx`, `transportes_salidas_idx`, `embarques_llegadas_idx`, `embarques_salidas_idx`). `transporte_leer` cuenta
  hasta 100 y lee ≤ 1.000 unidades.
- `_embarques_desde_textos` (120.000 transportes) ≤ 60 s; sus índices sin `concurrently` (`docs/DESPLIEGUE.md` › «4. Migraciones»).
- Mide `medir-logistica.sql` › «entidades».

## Gastos y pagos

- `gastos_listar()` y `pagos_listar()` (definer), siempre con el origen elegido, cursor `(fecha desc, id desc)`,
  `TAMANO_DE_PAGINA_POR_DEFECTO` + 1, por `gastos_fecha_idx` y `pagos_fecha_idx` (parciales vivos). **Sin medir con volumen**
  (`docs/PENDIENTES.md`): con «propios» el `en_cartera` por fila puede descartar al profundizar; sin presupuesto hasta medirlo.
- En un hueco de la unidad (`gastos_vehiculo_idx`, `pagos_vehiculo_idx`): 50 + 1 con aviso y «Ver todos en Gastos».

## Chat

- `chat_conversaciones()`: 20 por «Ver más» (máx. 50), cursor `(ultimo_mensaje_en, id)`, desde `conversaciones_miembros_usuario_idx`;
  no leídos ≤ 100 entradas de `mensajes_hilo_idx` por fila. `chat_no_leidos()` corta en 100; una al montar y otra por ráfaga (≥ 250 ms).
- Hilo, en el navegador: 21 por `mensajes_hilo_idx (conversacion_id, creado_en desc, id desc)`, tope 500 con `<IrAUnaFecha>`; ≤ 500
  burbujas. La cita de un respondido se lee **aparte** por `mensajes_pkey` (≤ 21 ids).
- Límite sin assert: editar uno más viejo que los 20 más nuevos no se refresca en la otra sesión.
- Selector `#`: `chat_menciones_buscar`, 5 por clase (máx. 20), tope de recorrido de 2.000 por `recordatorios_usuario_vivos_idx`,
  `eventos_inicio_idx`, `tareas_creado_idx` y `repuestos_proyectos_numero_key`; más allá no se encuentra (más texto, o `/agenda` y
  `/repuestos`). Son 2.000 **visibles**: sin `agenda.ver_todo`, quien ve pocos eventos o tareas recorre los ajenos con su policy hasta
  juntarlas (si crece, acotar por fecha). Chips de esas clases: por PK, una lectura por clase y tanda de 100, más una
  `chat_menciones_eliminadas` por tanda si falta alguno.

## Inicio: la bandeja

- Tres `limit 6` tras su `<Suspense>`: `recordatorios_vista` (`recordatorios_usuario_idx`), `leads_cartera_vista`
  (`leads_asesores_listado_idx`), `perfiles` (`perfiles_vigentes_orden_idx`); ninguna recorre `leads`. `turnos-web`: dos `limit 6` por
  `solicitudes_contacto_web_usuario_id_idx` y `solicitudes_web_asesor_abiertas_idx`; su panel (`?panel=turnos`), `limit 21` por cursor
  `(vence_en, id)` hasta `TOPE_DE_TURNOS_CARGADOS`.
- «Personas sin rol»: `equipo_lista(p_estado => 'sin_rol')`, antijunta por `perfiles_vigentes_orden_idx`, corta en 101.
- `repuestos-por-mover` y `esperas-repuestos`: `limit 6` por `repuestos_items_fase_id_idx` (sin índice propio: `docs/PENDIENTES.md`).

## Inventario de escala

Mide `medir-escala.sql` salvo que se diga otro.

### Leads

- Listado: `MAXIMO_DE_PAGINA_DE_LEADS` por cursor, `leads_listado_idx`, 30 ms la página 1 y 150 la profunda; la policy se estima con
  `_lead_visible_para()`. Ningún índice, trigger ni columna nueva en `leads` sin medir alta (80 ms), 500 filas importadas (≤ 2 s) y la
  baja de 200.000.
- «Sin seguimiento» (`?sin_seguimiento=si|no`): columnas de la fila sobre el orden del listado, sin índice propio (100 / 150 ms).
- La cartera corta («la chica», o «todos» con `leads_cartera_corta()` ≤ 5.000) va por `leads_cartera_vista` e
  `leads_asesores_listado_idx (usuario_id, lead_creado_en desc, lead_id desc) include (tipo_acceso, revocado_en) where revocado_en is null`
  (`fuenteDelListado()`): ≤ 3.000 descartes con 62.000 y 212.000.
- Tarjetas de `/leads`: `leads_de_la_pagina(ids)`, una llamada por página (hasta `MAXIMO_DE_PAGINA_DE_LEADS` ids), las oportunidades abiertas por
  `oportunidades_lead_abiertas_idx` con `limit 10` por lead y el dueño por `leads_asesores`; ninguna consulta por tarjeta. Sólo se dibuja la vista
  elegida (`<UnaSolaVista>`): el documento de la tabla no cambia. La tarjeta del celular pesa ~55 nodos: 3.056 con 50 por página y 5.557 con 100
  (`e2e/leads-escala.spec.ts`).
- Último seguimiento y próximo recordatorio (`medir-leads-ultimo-contacto.sql`): subconsultas `limit 1` por `seguimientos_lead_fecha_idx`
  y `recordatorios_lead_pendientes_idx`; el costo por fila no cambia con 40 seguimientos por lead.
- «Míos» por lo más reciente (`leerMios`, `medir-cartera-reciente.sql`): `leads_asesores_reciente_idx`, sin `Sort`. **Límite aceptado:**
  con miles de leads y ninguno de una clase, la pestaña recorre la cartera. Cada seguimiento reescribe las filas de cartera de su lead.
- Panel del cliente de la hoja (`e2e/cotizar-panel-del-cliente.spec.ts`): cambiar de pestaña o página no pide al servidor.
- Nombre y filtros en dos pasos: `leads_candidatos(p_filtros)` (definer, `{ ids, completa, hasta }`, 300 candidatos; etapa W ≤ 4.000
  filas, 10.000 en un campo público con «todos»; etapa I por `leads_busqueda_idx`, GIN con `fastupdate = on` y
  `gin_pending_list_limit = 256`) y `leads_vista_por_ids(p_leads)` (invocador, SQL, `stable`, sin `strict`: se inlinea).
  `condicionesDeLaPagina()` no repite en el paso 2 lo del paso 1. Presupuestos iguales con 62.000 y 212.000; Berta lee ≤ 40 bloques del
  heap buscando un nombre ajeno (sin oráculo). Huella: `busqueda-leads.sql` y `busqueda-volumen.sql` comparan filas por md5.
- Mínimo del nombre: 3 letras o dígitos (`_leads_candidatos_indexable()`); con menos, 0 pedidos.
- Teléfonos extra: ≤ 20 por lead (`telefonos_extra_maximo`); `_lead_verificar()` busca por `leads_telefonos_telefono_idx` sólo si el
  número no es principal de nadie. Choques (`telefonos_extra_choques()`, `medir-telefonos-choques.sql`): cursor sobre
  `leads_telefonos_pkey` de a 20 (máx. 50), ≤ 10.000 filas por llamada («Seguir buscando»).
- Filtros por origen, tipo, atributo público, favoritos, tachados y etiqueta: 100 ms cada uno, sin índice compuesto; con más de
  ~1.000.000 de leads, volver a medir (`-- --leads 1000000`). `#n`: `leads_ids_del_numero()`, ≤ 100 ids, ≤ 5 ms;
  `tiene_permiso('leads.numero_global.ver')` una vez por consulta.
- Ficha: «más de 100 vehículos» (`vehiculos_lead_id_idx`); `leerVehiculosDelLead` con `cache()`. Oportunidades: 10 en el servidor, cursor
  de a 20 por `oportunidades_lead_abiertas_idx` y `…_cerradas_idx` (`medir-lead-oportunidades.sql`).
- Papelera: `LOTES_POR_PAGINA`, `PRIMEROS_DEL_LOTE` y «Mostrar los N» (≤ 200), `lotes_papelera_tipo_idx`, 400 ms. «Quién lo tiene» y
  candidatos de cartera (`limit 500`) 50 ms; `leads_catalogos()` 30; etiquetas 50 por persona, «En N leads» hasta 1.001, 300 ms.
- Alta: `lead_alta_contexto` y `leads_campos` desde el navegador al abrir, catálogos al tope de 100 (`_origenes_lead_tope()`,
  `_tipos_lead_tope()`, `_tipos_seguimiento_tope()`); ningún documento los lleva. El acomodo viaja con el contexto (tope 32 KB, unos
  2 KB típicos). «¿Algún lead lo usa?», un `exists` por rango. «Lead
  creado» no lee nada; tras recargar o al tomar del limbo, una fila de `leads_vista` por `leads_pkey`.
- Exportar: lotes de 500, hasta 5.000, 5 por hora. Importar: vista previa `FILAS_DE_VISTA_PREVIA`, lotes `FILAS_POR_LOTE`, 500 por
  archivo; `medir-importacion-volumen.sql` (el tiempo por fila no crece con `actividad`) y `medir-importacion.sql` (`db:medir`, base
  recién reseteada). `_lead_crear` busca la adopción sólo con `adoptar` (`actividad_intento_adopcion_idx`).

### Vehículos, orígenes, equipo y empresa

- **Relacionados** (`vehiculo_relacionados()`, `lead_relacionados()` y sus `*_pagina()`; `medir-relacionados.sql`): un definer por
  bloque, 3 por grupo y ventana de 101 («100+»); «Ver todos» de a 20 por `(fecha, id)` hasta 500, recorrido ≤ 2.000 (`cortada`). Índices
  `vehiculos_interesados_vehiculo_reciente_idx`, `…_lead_reciente_idx`, `vehiculos_vinculos_lead_abierto_idx`,
  `cotizaciones_relacion_vehiculo_idx`, `…_lead_idx`, `…_par_idx`. Llevan `set random_page_cost = 1.1`.
- Inventario: `MAXIMO_DE_PAGINA_DE_VEHICULOS` por cursor, `vehiculos_origen_listado_idx` (20 ms; búsqueda y limpieza 100 / 150).
  `medir-vehiculos-lectura.sql`. Quien ve «propios» lee por `vehiculos_inventario()`: por PostgREST quien tiene vehículos sin lead
  recorre el origen.
- **`vehiculos_inventario()`** (`medir-vehiculos-inventario*.sql`; plpgsql invocadora que planea en cada llamada): R1 el origen
  (`vehiculos_origen_listado_idx`; «todos» o cartera > 5.000), R2 lo creado (`vehiculos_creador_idx`), R3 la cartera corta (lateral por
  lead sobre `vehiculos_lead_id_idx`). El tiempo no se compara entre volúmenes. «Situación»: una propia por `vehiculos_situacion_idx`;
  varias, una ruta por rama con `union all` (nunca `= any`). Por cierre: `vehiculos_subasta_viva_cierre_idx`,
  `vehiculos_subasta_viva_sin_fecha_idx` y el del origen; la forma se exige sólo con 250.000.
- Límites del inventario sin assert: R3 crece con los vehículos de la cartera; un filtro sin coincidencias recorre lo creado. **Límite
  aceptado:** con la limpieza apagada se leen las no ganadas intercaladas (crece con su densidad, no con N).
- Alta del vehículo (`?panel=nuevo`, la hoja de cotizar): la fila de `vehiculos_alta_por_origen` por su PK desde el navegador al abrir,
  un minuto en memoria; ningún documento la lleva. El acomodo, tope 32 KB. «Vehículo creado» no lee nada; tras recargar, una lectura del
  vehículo por su id. El modal, la edición y «Vehículo creado» viajan con `diferido()`: `/vehiculos` 509,9 KB en frío.
- Panel del vehículo de la hoja (`TAMANO_DE_VER_MAS` + 1): «Últ. cotización» por `vehiculos_cotizado_idx`, «Cierre subasta» por
  `vehiculos_cierre_subasta_idx`, historial por `cotizaciones_vehiculo_creado_idx` (`medir-panel-*.sql`, `medir-historial-del-vehiculo.sql`).
- Dato del vehículo en la hoja: una `cotizacion_tabla` por tabla, recordada 5 min (`memoriaDeLectura()`); ≤ `TOPE_DE_OPCIONES` opciones.
- «Cotizaciones de este vehículo» de `/vehiculos/[id]`: `TARJETAS_EN_LA_FICHA` + la aprobada, al acercarse
  (`e2e/vehiculos-cotizaciones.spec.ts`). **«De este vehículo»** (`cotizaciones_de_este_vehiculo()`): `TAMANO_DE_ESTE_VEHICULO` + 1 por
  `cotizaciones_vehiculo_creado_idx`, la aprobada por `cotizaciones_aprobadas_pkey`, hasta `TOPE_DE_ESTE_VEHICULO`
  (`medir-cotizaciones-de-este-vehiculo.sql`, `e2e/cotizaciones-de-este-vehiculo.spec.ts`).
- Revisiones de una guardada (`e2e/cotizar-guardada-revisiones.spec.ts`): cursor `p_antes` por `cotizaciones_revisiones_cotizacion_idx`;
  no envolver cada cambio en otro `<span>`. Los nombres de un cambio de vehículo: **una** lectura por página por PK, nunca una por fila.
  «Ir a una fecha» (`medir-cotizacion-revisiones-fecha.sql`) por `cotizaciones_revisiones_cotizacion_creado_idx`; supone que el id crece
  con `creado_en` (`docs/PENDIENTES.md`).
- «Compartir la cotización»: fotos ≤ 24 miniaturas de 480 px y la completa sólo de lo marcado; las plantillas, de a una a `pixelRatio` 1.
- Papeleras de vehículos y cotizaciones: como la de leads, 200 ms. «Le queda alguna en la papelera»: una sonda `limit 1` por lote
  (`cotizaciones_lote_papelera_idx`), nunca un `exists`. `e2e/cotizaciones-papelera.spec.ts`: igual (± 2 %) con lotes de 21 que de 200.
  «Más de 1.000» archivos por borrar (`cola_gc_storage_edad_idx`).
- Requisitos de una fase: `requisito_impacto()` y `flujo_fuera_de_regla()` ≤ 1.000 unidades por fase (`revisadas`), cortan en `tope + 1` (50, máx. 100); exentos.
- Equipo: `TOPE_DEL_EQUIPO` (`equipo_lista()` lee 101), etapa W de 2.000 e I por trigram (`perfiles_vigentes_orden_idx`,
  `perfiles_estado_orden_idx`, `perfiles_busqueda_idx`; `unaccent` declarada `immutable`: `reindex` si cambia); < 3.500 nodos
  (`e2e/equipo-tope.spec.ts`); `medir-equipo.sql`.
- Roles: `roles_personas()` hasta 1.001 (`usuarios_roles_rol_idx`). La matriz no pagina: 80 filas + 18 de niveles (`_niveles_tope()` = 10).
- Modo Live: «Por rol» `TOPE_DE_ROLES_PARA_ELEGIR`; `live_personas()` por `live_ajustes_personas_actualizado_idx`.

### Baja de una persona

- Vista previa: hasta 1.001 por `leads_asesores_usuario_vigente_idx` (`_bajas_en_curso()` en `(select …)::uuid[]`, un InitPlan).
- Baja: lotes de 5.000 por cursor; el job `equipo-bajas` corta cada corrida a 1,5 s (`medir-bajas.sql`, 200.000 leads). Cuenta el
  trabajo (≈ 40 lotes); con lotes de 1.000 la guarda cae.
- Ningún update de la baja es HOT: `cartera` está en `leads_busqueda_idx`; sacarla del GIN dejaría leer leads ajenos.

### Jobs (100.000 filas por purgar)

Mide `medir-jobs.sql`; los presupuestos son 10 a 30 veces lo típico.

- `papelera-purgar` (cada hora): 50 lotes por corrida, `lotes_papelera_pendientes_idx`, refcount por `cotizaciones_adjuntos_ruta_idx`.
- `limpieza-automatica`: mueve 200 y revisa 1.000. `situacion-al-cerrar` (cada 10 min): ≤ 500, un origen a la vez, por
  `vehiculos_situacion_idx`. **Límite aceptado:** marcar «Es la subasta» recalcula en `fase_guardar` la fase y los «sin fase» del origen.
- `importaciones-vinculos-purgar`, `importaciones-filas-purgar`, `apibara-consultas-purgar`: lotes de 10.000, 10 por corrida;
  `leads-campos-privacidad`: 5.000, 10. `importaciones-continuar` (cada 2 min): 5 detenidas y 50 sin avance por corrida.
- `importar-csv` (edge): ≤ 45 s por invocación; archivo ≤ 10 MB y 20.000 filas; el navegador convierte de a 500
  (`convertir-por-tramos.ts`). La lista: sondeo cada 5 s con ≤ 21 ids, sólo con una en curso.

## Storage

Se borra sólo por la cola: `_encolar_para_limpiar()` encola si `storage_refcount()` da 0 y `storage-gc` (cada hora) borra lo encolado hace
≥ 24 h (`_gracia_de_storage()`; 100 por ronda, 5 rondas). El **barrido de huérfanos** (`storage_gc_encolar_huerfanos()`: una ventana de
10.000 nombres por bucket, cursor en `cola_gc_barrido`) recorre los diez buckets en cada llamada a `storage_gc_reclamar()`
(`_storage_gc_barrer()`), empezando por el que lleva más tiempo sin barrer; antes de cada bucket que no es el primero, corta si ya pasaron
2 s, y lo que no entró va primero en la llamada siguiente. Un bucket tomado por otra pasada se salta (`skip locked`). Cada bucket tiene su
rama (un `not exists` por índice); uno sin rama (creado a mano en la nube) no se barre y deja un `warning` en el log. Una **miniatura sin
foto** cuenta como huérfana, en la rama y en `storage_refcount()`. El navegador sigue quitando lo suyo al momento (`quitarSiHuerfano()`).
Ningún sembrado sube archivos: en local, sin medir; lo que crece sale del tope y lo real, de la consulta de abajo. «Imágenes» = jpeg, png y
webp. Arreglos: `docs/PENDIENTES.md` › «Storage».

- `vehiculos` (pública, 5 MB, imágenes): fotos WebP ≤ 1600 px y miniatura de 480 (`vehiculos_imagenes.ruta`, `ruta_miniatura`), ≤ 24 por
  vehículo. Borrar una foto encola las dos; purgar el vehículo, todo; lo no guardado, el barrido. Opciones: dejarlo · tope a 2 MB.
- `cotizaciones` (privada, 25 MB, pdf, imágenes, docx): adjuntos (`cotizaciones_adjuntos.ruta`), ≤ 20 por cotización; las imágenes, a
  WebP. Quitar y purgar encolan; lo no guardado, el barrido. Opciones: dejarlo · tope a 10 MB.
- `artes` (privada, 5 MB, imágenes y svg): imágenes y miniatura de 480 (`artes_imagenes.ruta`, `miniatura_ruta`; con transparencia, PNG;
  un SVG es su miniatura) y miniaturas de plantillas (`artes_plantillas.miniatura_ruta`). Cola o barrido. Opciones: dejarlo.
- `repuestos` (pública, 5 MB, imágenes): WebP ≤ 1600 sin miniatura (`repuestos_items_imagenes.ruta`), ≤ 8 por ítem. Borrar la fila
  encola; lo de un `agregarImagenes` fallido, el barrido. La imagen de un ítem eliminado (suave, sin restaurar) tiene fila: queda.
  Opciones: purgar lo eliminado.
- `documentos` (privada, 25 MB, pdf, imágenes, mp4, doc, docx): de logística, sin comprimir (`documentos.ruta`; el refcount cuenta las
  filas vivas), un objeto para ≤ 100 filas. Eliminar (suave) encola el archivo: se va a las 24 h y la fila queda. Lo de un
  `documento_registrar` fallido, el barrido. El barrido no toca un archivo con fila, aunque esté eliminada. Opciones: bajar el tope (un mp4
  es el peor caso).
- `comprobantes` (privada, 10 MB, pdf e imágenes): de `gastos`, `pagos` y `repuestos_compras` (`comprobante_ruta`; el refcount cuenta las
  eliminadas), sin comprimir, subidos al elegirlos. Nada encola: lo cancelado o reemplazado (sin fila que lo nombre), el barrido; lo de una
  fila eliminada (suave) queda. Opciones: purgar lo eliminado tras un plazo · fotos a WebP.
- `avatares` (pública, 2 MB, imágenes): 512 px y miniatura de 96 (`perfiles.avatar_ruta`, `avatar_miniatura_ruta`). El viejo lo quita el
  navegador y su miniatura, el trigger; lo de una red caída y la miniatura sin foto, el barrido. Opciones: tope a 1 MB.
- `marca` (pública, 2 MB, imágenes y svg): logos (`ajustes_empresa.logo_ruta`, `logo_oscuro_ruta`, `logos_empresa.ruta`) e iconos
  (`ajustes_empresa.iconos`), ≤ 1024 px en su formato (más grande, a PNG). El navegador quita lo viejo; lo que no alcanzó, el barrido.
  Opciones: dejarlo.
- `web` (pública, 5 MB, imágenes): guías (`web_guias.portada_ruta`, `cuerpo_doc`) y testimonios (`web_testimonios.foto_ruta`), WebP
  ≤ 1600 px. Las imágenes de una guía nunca guardada, el barrido. Opciones: dejarlo.
- `importaciones` (privada, 50 MB, csv): el CSV convertido (`importaciones.archivo_ruta`). `importar-csv` lo borra al terminar o fallar; lo
  que quede cuenta (refcount y barrido) hasta que vence el detalle de su importación (`_vida_del_detalle_de_importacion()`, 30 días, la
  misma de `importaciones_filas_purgar()`) y después lo barre. Opciones: tope a 10 MB (el de la app).

Presupuestos (`supabase/tests/medir-jobs.sql`): la pasada de `vehiculos` que encola 5.000 miniaturas sin foto, ≤ 4.000 ms, y la misma
ventana ya encolada ≤ 1.000 (por `vehiculos_imagenes_miniatura_idx` y el índice `(bucket_id, name)` de `storage.objects`, sin recorrer
`vehiculos_imagenes`); la de `web` con 200 guías que encola 9.000, ≤ 4.000, y ya encolada ≤ 1.000; `reclamar(100)` con 8 buckets
atrasados (10.001 huérfanos cada uno), ≤ 4.000 (en local entran los diez); con la cola lenta (0,7 s por inserción) corta antes de los 8,
≤ 4.000, y la llamada siguiente empieza por los que la primera no alcanzó.

Bytes, huérfanos de más de 24 h y miniaturas sin foto por bucket, de sólo lectura (editor SQL del proyecto; muchos huérfanos de más de
25 h = `storage-gc` no corre):

```sql
with o as (
  select b.id as bucket, x.name, (x.metadata->>'size')::bigint as bytes,
         x.created_at < now() - interval '24 hours' and public.storage_refcount(b.id, x.name) = 0 as huerfano
  from storage.buckets b left join storage.objects x on x.bucket_id = b.id
), sin_foto as (
  select f.bucket, count(*) as n from (
    select 'vehiculos' as bucket, ruta as foto from public.vehiculos_imagenes where ruta_miniatura <> ruta
    union all select 'artes', ruta from public.artes_imagenes where miniatura_ruta <> ruta
    union all select 'avatares', avatar_ruta from public.perfiles where avatar_miniatura_ruta is not null
  ) f where not exists (select 1 from storage.objects x where x.bucket_id = f.bucket and x.name = f.foto)
  group by f.bucket
)
select o.bucket, count(o.name) as objetos, pg_size_pretty(coalesce(sum(o.bytes), 0)) as tamano,
       count(*) filter (where o.huerfano) as huerfanos,
       pg_size_pretty(coalesce(sum(o.bytes) filter (where o.huerfano), 0)) as tamano_huerfanos,
       coalesce(max(s.n), 0) as miniaturas_sin_foto
from o left join sin_foto s on s.bucket = o.bucket
group by o.bucket order by o.bucket;
```

## Ítems por página: qué lista lo admite y su máximo

Se miden con `db:medir:volumen` y `e2e/listas-por-pagina-volumen.spec.ts`. El selector vive en «Vista y opciones» (no se dibuja hasta
abrirse).

- Listado de leads: 100 (`leads-escala.spec.ts`). La fila no lleva «+ Oportunidad» (va en el «⋯»).
- Inventario de vehículos: 100, el tope de nodos un 5 % sobre 6.000. El `dt` y el `dd` van directo en la grilla, sin envoltorio por
  fila; el «⋯» y sus paneles, uno por lista.
- Listado de cotizaciones: **50** (`MAXIMO_DE_PAGINA_DE_COTIZACIONES`): con 100 la tarjeta (≈ 40 nodos) pasa el tope por más del 5 %.
- Sin selector: papeleras, «Ver más», la columna del kanban (`TAMANO_DE_COLUMNA`, tope 500) y las de tope fijo.
- En la base (`_acotar_pagina`): seguimientos y recordatorios 20 hasta 50; papeleras 6 hasta 51; `embudo_tablero` 50 hasta 100 por
  columna y 500 hasta 1.000 de total; `embudo_etapa_pagina` 50 hasta 100; `vehiculos_inventario()` 100. Leads y el inventario con «todos»
  van por PostgREST (`max_rows` = 1.000). `escala.sql` llama las RPC con 100000, 51, 30, 0, -1 y nulo.

## Kanban y oportunidades

- Tablero: 6 × `TAMANO_DE_COLUMNA`, «500+», `oportunidades_tablero_idx`; la policy pregunta por fila `_lead_vivo_en_mi_cartera(lead_id)`. Tablero 800 ms,
  «Ver más» 500, buscar 700 / 200; una columna, «Ver más» y total acotado ≤ 25 ms y ≤ 200 descartes.
- Por lead (`?lead=`): `embudo_tablero_del_lead` y `embudo_etapa_pagina_del_lead` por `oportunidades_lead_etapa_idx`
  (`medir-lead-oportunidades.sql`). «Una abierta por lead y embudo»: `limit 1` por `oportunidades_lead_abiertas_idx` tras un candado.
- Nodos con una columna en el tope: ≤ 10.300 en escritorio y 6.000 en celular (`leads-escala.spec.ts`); el «⋯» de una tarjeta, 3 nodos.
  El servidor dibuja una sola distribución. Ficha: el documento igual con 10 o 1.000 (`e2e/leads-oportunidades-ver-todas.spec.ts`).

## Vistos

- `vistos_de(módulo, tipo, ids)`: una lectura por pantalla, ≤ 100 ids por llamada (≤ 200 por tipo), por la PK y `vistos_ultimo_idx`. La
  lista recortada va a una variable antes de consultar.
- `medir-vistos.sql` (2.000 y 20.000 por persona). `vistos_purgar()` cada hora por `vistos_usuario_visto_idx`, lotes de 5.000 y 50.000
  por corrida; techo 20.000 por persona, contado sólo al insertar.

## Alertas y bandeja de logística

- `logistica_bandeja(5)` (definer, máx. 20): demoradas, un rango `limit 50` de `vehiculos_cadena_idx` por par (origen, fase); trabados ≤ 50
  `evaluar_requisitos`; por aprobar `documentos_por_revisar_idx`. Con «propios» recorre la fase (`docs/PENDIENTES.md`).
- `alertas_demora()` (cada hora): ≤ 2.000 por corrida de a 200 por `(fase_desde, id)`; avisos y cierre al mover por
  `notificaciones_referencia_idx`. **Límite aceptado:** con más de 2.000 demoradas, las nuevas esperan.
- `documentos_vencimientos()`: ≤ 2.000 por corrida por `documentos_vencen_idx`, repuestos incluidos. `trg_notificaciones_push`: un
  `pg_net` por insert.

## La cadena de logística

- Todo por cursor, con tope y sin total (`1.000+`). Sesión, orígenes y flujos una vez por pedido (`origenDeLaPagina`, `cache()`).
  «Dónde está»: `logistica_donde_esta()`, 10 + 1; un texto corto no llama a la base.
- **Gráfica:** `logistica_cadena_resumen()`, `limit tope + 1` por fase sobre
  `vehiculos_cadena_idx (origen_id, fase_id, fase_desde, id) where eliminado_en is null and situacion <> 'no_ganada'` (cada consulta lleva
  el literal y el `order by` del índice); con «propios», desde `_logistica_lo_propio` (≤ 10.001 ids).
- **Lista de una fase:** `logistica_cadena_columna()`, `TAMANO_DE_LA_FASE` por `(fase_desde, id)`; nada por fila. Lote de mover ≤ 200
  (`TOPE_DEL_LOTE`) en una llamada.
- **Bandeja del día:** `logistica_bandeja_grupo()`, `p_origen` obligatorio, un índice por grupo; `PRIMERAS_DE_LA_BANDEJA` con conteo hasta
  `TOPE_DE_LA_BANDEJA`, página `TAMANO_DE_LA_BANDEJA`; lo fechado para a las 2.000 (`cortada`), trabados evalúa 200.
- Mide `medir-logistica.sql` (300.000 vivos, pesimista sin VACUUM).
- **Página de la unidad** (`/logistica/vehiculo/[id]`), en el servidor y en paralelo: la unidad, `leerVehiculo`, las pasadas
  (`TOPE_DE_PASADAS` + 1 por `historial_fases_vehiculo_idx`) y un resumen acotado por tarjeta tras su `Suspense` (50 + 1; la última nota
  por `notas_vehiculo_vivas_idx`), y los teléfonos del cliente tras su `Suspense` (`logistica_cliente_telefonos()`: el vehículo y el lead
  por su PK, los extras, ≤ 20, por `leads_telefonos_unico`). **Ninguna tarjeta lee en el navegador**
  (`e2e/logistica-unidad-cadena-y-tarjetas.spec.ts`): sólo «Qué falta» y los drawers, por cursor hasta `TOPE_DE_LO_CARGADO`. Cada parte
  desplaza dentro de su marco.
- Miniatura de un documento sólo si pesa ≤ **1,5 MB** (`TOPE_DE_PESO_DE_LA_MINIATURA`); URLs en una `createSignedUrls` por lista.
- Filtros del historial: `historial_fases_vehiculo_fase_idx` y `…_quien_idx` (parciales; `medir-historial-de-fases.sql`).

## Buscador

Cada sección por su RPC, `_acotar_pagina(p_tamano, 5, 20)` + 1, mínimo `MINIMO_DE_BUSQUEDA` (`_buscador_interpretar()`); ≤ 4 pedidos en
paralelo, 250 ms entre teclas.

- Leads: `leads_candidatos()` + `leads_ids_del_numero()` + `leads_vista_por_ids()`. Vehículos: una ruta por origen por
  `vehiculos_origen_listado_idx`. **Límite sin assert:** un texto que no coincide recorre los vivos de cada origen.
- Cotizaciones (`buscador_cotizaciones()`, `medir-buscador.sql`): número por `cotizaciones_numero_key`; título por
  `cotizaciones_titulo_trgm`, ≤ 1.000 candidatas, más las propias por `cotizaciones_creador_idx` sólo con «propios» sin «todos».
  **Límites:** con un título común el GIN crece con las coincidencias; con el plan a medida va por `Seq Scan` con `limit 1000` (se queda).
- Listado de cotizaciones (`cotizaciones_buscar()`, `medir-cotizaciones-buscar.sql`): cada fuente (cliente, vehículo, autor, título por
  `_cotizaciones_ids_por_titulo()`) nombra ≤ 50 ids y de cada una una página por su índice, fundidas. **Límites:** con «propios», por
  autor sólo las propias; con más de 1.000 títulos, las 50 más nuevas de las candidatas (`acotada`), y los filtros se aplican sobre ellas.
- Últimos abiertos: ≤ 16 por `visitados_usuario_visto_idx`, se muestran 8; `visitados` ≤ 50 por persona.

## Repuestos

- `repuestos_proyectos_listar()`: cursor sobre `repuestos_proyectos_numero_key`, 50 (máx. 100) + 1; cuentas de ítems ≤ 201. **Límite sin
  assert:** un texto sin coincidencias recorre los proyectos vivos.
- `repuestos_stock_listar()`: `(en_stock_desde, id)` sobre `repuestos_items_en_stock_idx`, 50 (máx. 100) + 1. Movimientos de un ítem
  hasta `TOPE_DE_LO_CARGADO` sin «Ir a una fecha» (un ítem tiene pocos).
- Compras de un proyecto 200 + 1 (no crece); `repuestos_pendientes_de_vehiculo()` 50 (máx. 200) + 1. Cadena: una consulta por fase
  (≤ 30), `TAMANO_DE_COLUMNA + 1` por `repuestos_items_fase_id_idx`; un índice `(fase_id, fase_desde, id)` si llega a miles.
- `/repuestos/[id]`: progreso, grupos, buscador y filtros los arma el navegador sobre ≤ 200 filas (O(n)); ningún total («37+ de 200+»).
  Imágenes de un ítem `limit 9` (el trigger cuenta `limit 8` bajo candado). **Excepción a «nunca el original»:** sin miniatura, cada
  imagen baja el WebP de ≤ 1600 px (≤ 8 por panel).
- Configuración: catálogos de logística `limit 201`; cotizador, la vigente 20 + 1 y tramos y cajas 200 + 1; cotizaciones de un proyecto
  `limit 51`, líneas ≤ 200.

## Artes

- `artes_plantillas` y `artes_imagenes`: cursor `(actualizado_en, id)`, `TAMANO_DE_VER_MAS` + 1 hasta `TOPE_DE_LO_CARGADO`, por
  `artes_plantillas_recientes_idx`, `…_origen_idx`, `…_autor_idx`, `artes_imagenes_recientes_idx`. «Ver más» es una Server
  Action. Usos de una imagen: `artes_imagen_usos` hasta 101.
- Editor: ≤ 300 capas y 100 grupos por página, 200 nodos por trazo, 512 KiB (cliente y base); historial de 100 pasos.
- PDF de un arte: 20 páginas (`MAXIMO_DE_PAGINAS`), pedido ≤ 600 KB, 500 líneas por página (`MAXIMO_DE_LINEAS_POR_PAGINA`, mirado al
  armar la geometría: sin él el dibujo no termina); ≤ 100 imágenes y 20 fotos, de a 4, ≤ 10 MB y 4 s cada una, lado ≤ 2 × el de la hoja.
  react-pdf, fontkit y `sharp` sólo con `import()` en el servidor; `pdfjs-dist` sólo en `e2e/`.

## Tablero: métricas

- `tablero_leads()`, `tablero_cotizaciones()`, `tablero_margen()`, `tablero_cola_web()`: período ≤ 366 días, lineal en lo del período
  por índice de fecha; sin `EXPLAIN` en `db:medir:volumen`; `/tablero` ≤ 4 RPC por carga.

## JS en frío (con gzip, lo que el documento nombra)

- Topes en `e2e/soporte/presupuestos.ts` (lo medido más un 5 % a la decena); `/cotizaciones/papelera`, en su spec; `/logistica/bandeja`,
  provisional. Documento crudo (HTML + RSC): `/perfil`, la ficha del lead y la del vehículo sobre `/perfil` (iguales con 1 o 1.000 de
  cada bloque; la resta sube cuando `/perfil` se aligera) y el RSC al abrir la ficha desde el listado.
- Sin tope propio: `/agenda`, `/repuestos`, `/repuestos/[id]`, `/configuracion/*` fuera de `presupuestos.ts` y la guía (el editor de
  bloques entero va con `diferido()`).
- La hoja no lleva `diseno.ts` ni su Zod (las constantes en `rejilla-de-la-hoja.ts`); dnd-kit sólo en los `diferido()` de «Hoja»,
  «Tarjeta» y el editor del acomodo del alta; `@xyflow/react` sólo en el del diagrama (`scripts/guardas/xyflow-diferido.test.ts`).
- **Trampa:** con `loading.tsx` importando el barril de pantallas, un Client Component nuevo baja dos chunks casi iguales; por eso
  `pantallas/esqueleto-de-hoja.ts` y `pantallas/agenda-esqueletos.ts`. Se ve comparando `entryJSFiles` de
  `page_client-reference-manifest.js` entre dos builds.
- El marco viaja en toda pantalla: en frío sólo sus botones; el cliente de Supabase, Realtime, popovers y paneles, con `diferido()`. El
  Live: en frío sólo su CSS. «Vista y opciones»: sólo el botón (viaja con `FilterShell`).

## Cotizador (fórmula, diseño, cotizaciones)

Mide `pnpm db:medir` sobre la semilla salvo que se diga otro; el tope en ms es la mayor mediana de varias corridas × 3, el de buffers lo
medido + 20 %, y la razón entre tamaños la fija el pedido.

- `validar_formula()`, `evaluar_formula()`, `validar_diseno()`, publicar (`medir-publicar.sql`, se repite sin `db:reset`) y
  `_nodos_visibles()`: lineales, razón 200 → 2.000 ≤ 12 en ms y buffers. `validar_formula()` es `STABLE` y va sobre una subconsulta con
  `offset 0` (inmutable caería en el Planning Time). Ninguna consulta del bucle nombra un arreglo (lo recibiría entero); una guarda de
  texto en `evaluar-formula.sql` cae si la pasada lee un argumento dentro de un bucle. Límite: con textos de ≈ 2.000 caracteres
  `validar_diseno()` pasa el tope desde unas 450 filas.
- Sondas de uso (`_tono_en_uso`, `_nivel_uso`; `formulas_tonos_idx`, `formulas_tonos_del_diseno_idx`, `formulas_niveles_idx`, CTE
  `materialized` para que el GIN conduzca): 1.800 versiones más suman ≤ 1/3 de una copia sin GIN.
- `cotizacion_hoja()` (`medir-cotizacion-hoja.sql`): ≤ 16 KB y 10 ms con aspecto y ayuda en bloques; 0 bloques de `cotizaciones`; un
  diseño publicable tiene ≤ 40 ítems (`demasiados_items`). Una sola función SQL por nodo: cada llamada de más con `set search_path`
  cuesta ~50 µs por ítem. `cotizacion_tabla()`: 1.000 filas (`tablas_referencia_filas_tabla_orden_idx`, `limit 1001`); quien configura
  recibe las filas sin recortar. Con el Live, las filas ocultas del bloque (≤ 500, `MAXIMO_DE_FILAS_OCULTAS_EN_EL_LIVE`) salen por un
  anti-join de igualdad de jsonb antes del tope; la hoja nunca las lleva. El inspector lee hasta 2.001 filas por cursor (`(orden, id)`, ≤ 3
  pedidos) al montar el bloque y dibuja 50 por página.
- `cotizacion_hoja_guardada()`, `cotizacion_evaluar()` (`medir-evaluar.sql`: guarda de ARMAR ≤ `1,2 × (páginas + 4 × (hojas + 3) + costo
fijo)` buffers), `cotizacion_crear()`, `cotizacion_guardar()`, `cotizacion_encima()` y la lectura (`medir-cotizaciones-lectura.sql`):
  0 recorridos (`pg_stat_xact_user_tables.seq_scan`), no crecen con N, 0 llamadas por fila a `en_cartera`, `alcance_de` y `mis_leads()`. En par cuestan dos altas.
- Listado (`cotizaciones_listado()`, `medir-cotizaciones-listado.sql`): «todos» por `cotizaciones_listado_idx`
  (`cotizaciones_finales_idx`) o un lateral por origen sobre `cotizaciones_origen_creado_idx`; lo propio por `cotizaciones_creador_idx`;
  la cartera, lateral por lead de `mis_leads()` sobre `cotizaciones_lead_creado_idx`; el vehículo por `cotizaciones_vehiculo_creado_idx`.
  La clase nunca es columna de índice (`enum_eq` no es leakproof). Una privada ajena se descarta sobre la fila leída (la siembra no tiene
  privadas: `docs/PENDIENTES.md`).
- Agrupado por vehículo (`medir-cotizaciones-listado-por-vehiculo.sql`): lotes de `_cotizaciones_lote_del_listado()` desde 4 × la página
  hasta 2.020 (`cortada`); la cabeza por `cotizaciones_pkey` y `cotizaciones_aprobadas_pkey` en laterales con `limit`. Aprobada
  (`medir-cotizaciones-aprobadas.sql`): tres lecturas de ≤ 100 ids por página; `_aprobada_reponer()` no crece.
- Pantalla del listado (`e2e/cotizaciones-listado.spec.ts`): ≤ 39.500 B y ≤ 2.200 nodos, iguales tras diez «Siguiente»; el resumen no
  relee la página; nombres en tres lecturas por PK de ≤ 100 ids; pestañas del resumen al elegirlas hasta `TOPE_DE_LO_CARGADO`.
- Límites sin assert del listado: ≈ 160–240 buffers fijos de `mis_permisos()` (`docs/PENDIENTES.md`); un `en_cartera()` por ajena con un
  vehículo muy cotizado; los `count(*)` de `origenes_resumen()` y del borrado de un origen.
- Versiones de la fórmula (`consulta-de-versiones.ts`): 20 + 1 por `formulas_formula_del_origen_id_version_key`, sin las columnas
  pesadas; tope 500 con «Ir a la versión»; plan en `areas/formula/versiones-por-cursor.sql` (falta su `EXPLAIN` de volumen).
- Pestaña «Tarjeta» (`e2e/configuracion-cotizacion-tarjeta-volumen.spec.ts`): 500 miembros y la cuadrícula mayor; «Dato» dibuja 50.
- Planilla (`e2e/configuracion-cotizacion-formula-planilla-volumen.spec.ts`): una fila por PK; nada se relee al editar; hasta
  `TOPE_DE_LO_CARGADO` filas con «Buscar fila»; el «⋯» y las sugerencias son una instancia. El resultado al lado evalúa una vez por pausa
  de 150 ms, O(filas) (`resultado-al-lado.escala.test.ts`); el estado de las filas O(filas × nodos) una vez por fórmula. Vista previa ≤ 8
  pedidos, tablas de ≤ 999 filas. Borrador < 1 MiB (`use-guardar-borrador.soporte.test.ts`). Abierto: miles de filas pasan de 1 s.
- La hoja dibujada (`e2e/cotizar-hoja-200.spec.ts`): ≤ 525 nodos sin ⚙ (~12 por celda), ≤ 585 con ⚙ (`cotizar-ajuste-constante.spec.ts`);
  lo que sume nodos va con `diferido()` y, si pasa, se recorta. Aspecto y posición van en clases y variables. Al abrir, 2 llamadas del
  servidor en un `Promise.all`; después un pedido por pausa, 1 en vuelo (`e2e/cotizar-hoja.spec.ts`). Cada ⚙ son 3 nodos.
- Vista previa (`e2e/cotizar-vista-previa.spec.ts`): una `cotizacion_tarjeta()` por versión, recordada 5 min. PDF (`e2e/cotizar-pdf.spec.ts`):
  el logo ≤ 1 MB con 2 s; con una plantilla de arte por defecto (`artes_por_defecto`), el PDF del arte.
- **Imagen de la tarjeta** (`GET /cotizaciones/<id>/imagen`): una `cotizacion_imagen_huella()` y, con la ETag igual, 304; si no, el WebP
  (`sharp`). La página pide **a lo sumo cuatro a la vez** y sólo las de la vista (`useCargaDeLaImagen()` sobre `crearCola()`), a 480 px
  (`?ancho=480`); `private, no-cache` con `Server-Timing` (`e2e/cotizaciones-imagen-de-la-tarjeta.spec.ts`).
- **Compartir: la imagen dibujada en ≤ 1,5 s** (`e2e/compartir-presupuesto-de-tiempo.spec.ts`, escritorio): del clic a la imagen, mediana
  de 5 en frío, con la tarjeta y con una plantilla de arte por defecto. Lo sostienen la imagen pedida a la par de los datos
  (`adelantarLaImagen()`) y `diferido()` sin el freno de Suspense; el resto es dibujarla en el servidor (`Server-Timing`). Dos versiones
  se comparan en la misma sesión, intercaladas.
- Tarea de oro 2 (`e2e/cotizar-tarea-de-oro*.spec.ts`): robot < 30 s, KLM ≤ 90 s; teclas de control hasta el PDF ≤ 29 (con enlace de
  subasta, exactamente 33; con cliente nuevo ≤ 30). Una parada nueva en el camino las rompe.
- Comentarios (sin medir): raíces por `cotizaciones_comentarios_raices_idx` y 20 respuestas por raíz
  (`cotizaciones_comentarios_respuestas_idx`), ≤ 21 × 21 por llamada; presupuesto a fijar al medir. Adjuntos ≤ 20 por cotización;
  comprobantes `TAMANO_DE_VER_MAS` + 1 (no crecen).

## La rueda por rol

- `web.solicitar_asesor` y `web_expirar_solicitudes` evalúan `puede_estar_en_la_rueda()` por candidata; las abiertas por
  `solicitudes_web_asesor_abiertas_idx`. Mide `medir-rueda.sql` (500 en la cola, 50.000 y 200.000 solicitudes): crece la cola, no las
  solicitudes.
- `cola_web_tablero()`: ≤ 201 (`_acotar_pagina(p_tope, 100, 200)`), conteo exacto a propósito (cupo ≤ 50). `cola_web_solicitudes()`: 21
  por `solicitudes_contacto_web_estado_creado_idx`; «Ver más» hasta 500.

## Formas de pantalla (cajas, al 100 y al 200 %)

- Filtros al costado si el contenedor mide ≥ 40 rem (15 + 1 + 24); si no, hoja. Nada se ensancha al 200 % (`sinScrollHorizontal()`), el
  texto no se corta (`sinTextoCortado()`, `exigirMarcadorQueCabe`); botones del pie del modal de 44 px.
- Barra del listado: buscador de 44 × 44 px, «Buscar» entero desde 24 rem (`barra-de-filtros-200.spec.ts`, `barra-compacta.spec.ts`). Matriz de Roles a 412 px al 200 %: ningún control fuera de la vista.
- `E2E_ESTRES=1` repite «ítems por página» con la lectura lenta al tocar `shared/ui/filtros` o la preferencia.
