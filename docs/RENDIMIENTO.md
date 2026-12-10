# Rendimiento

Los topes vigentes de cada superficie que crece, su índice y el comando que los mide. La regla está en `.claude/rules/escala.md`. Un
presupuesto no se sube para hacer pasar una medición: se explica o se arregla (salvo la regla del 5 % de `.claude/rules/e2e.md`, que se
anota aquí). Tope = lo que se dibuja o se lee de una vez; presupuesto = lo que asserta la medición.

- **Dónde están los números:** tamaños de página en `src/shared/lib/paginacion.ts`; JS en frío y documentos en
  `e2e/soporte/presupuestos.ts`; ms, buffers y bytes de cada medición en su `supabase/tests/medir-*.sql` o su spec.

## Cómo se mide

- `pnpm db:medir` (`scripts/medir-listado.mjs`): cada `medir-*.sql` en una transacción que se
  revierte, como `authenticated`, plan genérico (`force_generic_plan`), `EXPLAIN (ANALYZE, BUFFERS)`, mediana de 5 de 7; asserta la forma
  del plan (índice nombrado, sin recorrer la tabla, lo descartado). `MEDIR_SOLO=<archivo>` corre uno.
- `pnpm db:sembrar-volumen` (62.000 leads, `-- --leads 200000` → 212.000; 10.000 vehículos, 50.000 cotizaciones) y
  `pnpm db:medir:volumen` (`medir-escala.sql`: la dueña con «todos», Ana con «propios»…); después, `pnpm db:reset`. Lo que siembra
  en su transacción hace `vacuum` antes y después.
- Buffers por relación (`pg_stat_get_xact_blocks_fetched`), nunca totales: el autovacuum los mueve.
- «No crece con N» = con 250.000 ≤ máx(1,5 × t; t + 3 ms) y buffers ≤ 1,2 × + 20 de los de 50.000. Cada guarda, con una
  versión mala que debe caer.
- Pantalla: `E2E_VOLUMEN=1 pnpm test:e2e` (volumen por SQL en `e2e/soporte/sql.ts`): pedidos, bytes y nodos, sin cronómetros (salvo
  «Compartir»). JS en frío: los `.js` gzip que nombra el documento (`e2e/presupuesto-js.spec.ts`).
- Jobs y baja con transacciones de verdad (`medir-jobs.sql`, `medir-bajas.sql`; pausa el cron `equipo-bajas`); `pnpm db:carreras` para
  los candados. Si cae por un `fsync` lento, se anota sin aflojar el tope.
- Sin medición (no crecen): `eventos`, `tareas`, `conversaciones`, `mensajes`, `repuestos_*`, `artes_*`, `visitados`,
  `importaciones_leads` y las de configuración.

## Al borde

A menos del 5 % de su tope (medido / tope):

- JS en frío (KB gz): `/leads/[id]` 625,2 / 630 · `/leads` 562,8 / 590 · `/vehiculos/[id]` 539,1 / 550 · `/cotizaciones/nuevo` 502,7 / 510 ·
  `/cotizaciones/[id]` 512,7 / 520 · `/cotizaciones` 413,6 / 420 · `/cotizaciones/papelera` 447 / 450 ·
  `/logistica` 395,5 / 400, `/fase/[fase]` 395,1 / 400 · `/vehiculos` 515,7 / 530 · del origen `/fases` 465,8 / 470, `/planilla`
  515,7 / 520, `/hoja` 430,5 / 440, `/tarjeta` 435,2 / 440, `/campos` 423,2 / 430, `/categorias` 423,9 / 430, `puesta-en-marcha/formula` 469,3 / 470.
- Documento: `/perfil` 133,2 / 139 KB; `/cotizaciones/papelera` 488,5 / 490 KB.
- Nodos y bytes: inventario con 100 filas 6.150 / 6.300 nodos; listado de leads con 100, 3.435 / 3.610; «De este vehículo» 5.327 /
  5.600 B; vista previa de la tarjeta 17.929 / 18.700 B; pestaña «Tarjeta» con volumen 267.903 / 280.700 B; la hoja de la subasta,
  516 / 525 nodos sin ⚙ y 588 / 600 con ⚙.

## Seguimientos de un lead

- Ficha: los últimos 3 (`PRIMEROS_DE_SEGUIMIENTOS`, `lead_seguimientos(p_tamano := 3)`, uno de más para «Ver todos»); «Ver todos»
  (`?todos=seguimientos`) por `TAMANO_DE_VER_MAS` hasta `TOPE_DE_LO_CARGADO` y luego «Ir a una fecha».
- Índices: `seguimientos_lead_autor_idx` y `seguimientos_lead_publicos_idx` (parcial). «Recargar» tras un conflicto: primera página +
  `lead_seguimiento(p_lead, p_id)` por la PK.
- Nada al llegar; 1 pedido al abrir; `content-visibility` por ítem. Mide `db:medir` (1 y 501) y `e2e/leads-rapido-volumen.spec.ts` (20.000).

## Recordatorios de un lead

- Ficha: los 3 pendientes más próximos (`PRIMEROS_DE_RECORDATORIOS`, `lead_recordatorios(p_lead, false, null, null, 3)`); «Ver todos»
  (`?todos=recordatorios`) como seguimientos, por lista; «Completados» se lee al abrirse; por id, `recordatorios_vista`. Cada cambio hace
  `router.refresh()` (por el aviso de vencidos, que `lead_ficha()` cuenta hasta 21).
- Índices (parciales): `recordatorios_lead_pendientes_idx` y `recordatorios_lead_completados_idx`; ningún plan descarta filas. Mide
  como seguimientos.

## Búsqueda en los bloques de la ficha del lead

- Desde 2 caracteres, 300 ms tras la última tecla; gana la última respuesta; sin término, la consulta de siempre; ningún conteo exacto.
- Seguimiento (3 + 1) y el drawer: los ids de `_seguimientos_del_lead_que_coinciden()` (definidora: la policy pregunta `puede_lead()`
  por fila, ≈ 0,4 ms) por `seguimientos_lead_autor_idx` y `…_publicos_idx`; la página, por la PK. Los recordatorios, de quien mira: el
  plan genérico los lee todos y ordena (1.000: 5 ms). Cotizaciones: 10 + 1 por `cotizaciones_lead_creado_idx`, el vehículo en una
  subconsulta escalar (un `exists` en el `or` es un SubPlan con hash sobre todos los vehículos). Vehículos: 3 por grupo, ventana de 11.
- `MEDIR_SOLO=medir-ficha-del-lead-buscar pnpm db:medir:volumen`, sin coincidencias (recorre todo lo del lead): Seguimiento y el drawer
  ≈ 70 ms (≤ 100), el resto ≤ 35 (≤ 40), recordatorios ≈ 5 (≤ 10). Si Seguimiento pasa de 100: una columna `stored` sin tildes.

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
  origen. Con «propios» la RLS descarta adentro los vehículos ajenos (sin assert).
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
  (`docs/PENDIENTES.md`).
- En un hueco de la unidad (`gastos_vehiculo_idx`, `pagos_vehiculo_idx`): 50 + 1 con aviso y «Ver todos en Gastos».

## Chat

- `chat_conversaciones()`: 20 por «Ver más» (máx. 50), cursor `(ultimo_mensaje_en, id)`, desde `conversaciones_miembros_usuario_idx`;
  no leídos ≤ 100 entradas de `mensajes_hilo_idx` por fila. `chat_no_leidos()` corta en 100; una al montar y otra por ráfaga (≥ 250 ms).
- Hilo, en el navegador: 21 por `mensajes_hilo_idx`, tope 500 con `<IrAUnaFecha>`; ≤ 500
  burbujas. La cita, aparte por `mensajes_pkey` (≤ 21 ids).
- Selector `#`: `chat_menciones_buscar`, 5 por clase (máx. 20), tope de recorrido de 2.000 por `recordatorios_usuario_vivos_idx`,
  `eventos_inicio_idx`, `tareas_creado_idx` y `repuestos_proyectos_numero_key`; más allá no se encuentra. Son 2.000 **visibles**: sin
  `agenda.ver_todo` se recorren los ajenos con su policy hasta juntarlas. Chips: por PK, una lectura por clase y tanda de 100, más una
  `chat_menciones_eliminadas` si falta alguno.

## Inicio: la bandeja

- Tres `limit 6`: `recordatorios_vista` (`recordatorios_usuario_idx`), `leads_cartera_vista`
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
- «Sin seguimiento» y «Último seguimiento» (`?ultimo_seguimiento=`): sobre el orden del listado, sin índice propio (100 / 150 ms).
- «Ordenar»: ≤ 2 lecturas, los que cumplen y el resto (de la vista, sin índice propio; ≤ 46 ms con 62.000).
  **Límite aceptado:** un campo privado que cumple casi toda la cartera: `atributos_lead()` por cada uno que salta (≈ 1 s con
  7.000).
- La cartera corta («la chica», o «todos» con `leads_cartera_corta()` ≤ 5.000) va por `leads_cartera_vista` y
  `leads_asesores_listado_idx` (parcial, `fuenteDelListado()`): ≤ 3.000 descartes con 62.000 y 212.000.
- Tarjetas de `/leads`: `leads_de_la_pagina(ids)`, una llamada por página: las abiertas de quien mira por `oportunidades_lead_abiertas_idx`
  (`limit 10` por lead, con la pista y los embudos) y el dueño por `leads_asesores`; 100 ids, ≈ 51 ms (`medir-leads-de-la-pagina`).
  Sólo la vista elegida (`<UnaSolaVista>`); la tarjeta del celular, ~58 nodos (`leads-escala`).
- Último seguimiento y próximo recordatorio (`medir-leads-ultimo-contacto.sql`): `limit 1` por `seguimientos_lead_fecha_idx` y
  `recordatorios_lead_pendientes_idx`; no crece con 40 seguimientos por lead.
- «Míos» por lo más reciente (`leerMios`, `medir-cartera-reciente.sql`): `leads_asesores_reciente_idx`, sin `Sort`. **Límite aceptado:**
  con miles de leads y ninguno de una clase, la pestaña recorre la cartera.
- Nombre y filtros en dos pasos: `leads_candidatos(p_filtros)` (definer, 300 candidatos; etapa W ≤ 4.000
  filas, 10.000 en un campo público con «todos»; etapa I por `leads_busqueda_idx`, GIN con `fastupdate = on` y
  `gin_pending_list_limit = 256`) y `leads_vista_por_ids(p_leads)` (invocador, SQL, `stable`, sin `strict`: se inlinea).
  `condicionesDeLaPagina()` no repite en el paso 2 lo del paso 1. Berta lee ≤ 40 bloques del heap buscando un nombre ajeno (sin
  oráculo).
- Mínimo del nombre: 3 letras o dígitos (`_leads_candidatos_indexable()`); si no, 0 pedidos.
- Teléfonos extra: ≤ 20 por lead (`telefonos_extra_maximo`); `_lead_verificar()` busca por `leads_telefonos_telefono_idx` sólo si el
  número no es principal de nadie. Choques (`telefonos_extra_choques()`, `medir-telefonos-choques.sql`): cursor sobre
  `leads_telefonos_pkey` de a 20 (máx. 50), ≤ 10.000 filas por llamada («Seguir buscando»).
- Filtros por origen, tipo, atributo público, favoritos, tachados y etiqueta: 100 ms cada uno, sin índice compuesto; con más de
  ~1.000.000 de leads, volver a medir (`-- --leads 1000000`). `#n`: `leads_ids_del_numero()`, ≤ 100 ids, ≤ 5 ms;
  `tiene_permiso('leads.numero_global.ver')` una vez por consulta.
- Ficha por trabajo (`lead_ficha_por_trabajo()`): `exists` por `vehiculos_lead_id_idx` o `repuestos_proyectos_lead_id_idx`.
- Ficha: «más de 100 vehículos» (`vehiculos_lead_id_idx`), con `cache()`. Oportunidades: 10 en el servidor, cursor
  de a 20 por `oportunidades_lead_abiertas_idx` y `…_cerradas_idx` (`medir-lead-oportunidades.sql`).
- Papelera: `LOTES_POR_PAGINA`, `PRIMEROS_DEL_LOTE` y «Mostrar los N» (≤ 200), `lotes_papelera_tipo_idx`, 400 ms. «Quién lo tiene» y
  candidatos de cartera (`limit 500`) 50 ms; `leads_catalogos()` 30; etiquetas 50 por persona, «En N leads» hasta 1.001, 300 ms.
- Alta: `lead_alta_contexto` y `leads_campos` desde el navegador al abrir, catálogos al tope de 100 (`_origenes_lead_tope()`,
  `_tipos_lead_tope()`, `_tipos_seguimiento_tope()`); ningún documento los lleva. El acomodo viaja con el contexto (tope 32 KB).
  «¿Algún lead lo usa?», un `exists` por rango. «Lead creado» no lee nada; tras recargar, una fila por `leads_pkey`.
- Exportar: lotes de 500, hasta 5.000, 5 por hora. Importar: vista previa `FILAS_DE_VISTA_PREVIA`, lotes `FILAS_POR_LOTE`, 500 por
  archivo; `medir-importacion-volumen.sql` (el tiempo por fila no crece con `actividad`) y `medir-importacion.sql` (`db:medir`, base
  recién reseteada). `_lead_crear` busca la adopción sólo con `adoptar` (`actividad_intento_adopcion_idx`).

### Vehículos, orígenes, equipo y empresa

- **Relacionados** (`vehiculo_relacionados()`, `lead_relacionados()` y sus `*_pagina()`; `medir-relacionados.sql`): un definer por
  bloque, 3 por grupo y ventana de 101 («100+»); «Ver todos» de a 20 por `(fecha, id)` hasta 500, recorrido ≤ 2.000 (`cortada`). Índices
  `vehiculos_interesados_vehiculo_reciente_idx`, `…_lead_reciente_idx`, `vehiculos_vinculos_lead_abierto_idx`,
  `cotizaciones_relacion_vehiculo_idx`, `…_lead_idx`, `…_par_idx`.
- Inventario: `MAXIMO_DE_PAGINA_DE_VEHICULOS` por cursor, `vehiculos_origen_listado_idx` (20 ms; búsqueda y limpieza 100 / 150).
  `medir-vehiculos-lectura.sql`. Quien ve «propios» lee por `vehiculos_inventario()`: por PostgREST quien tiene vehículos sin lead
  recorre el origen.
- **`vehiculos_inventario()`** (`medir-vehiculos-inventario*.sql`; plpgsql invocadora que planea en cada llamada): R1 el origen
  (`vehiculos_origen_listado_idx`; «todos» o cartera > 5.000), R2 lo creado (`vehiculos_creador_idx`), R3 la cartera corta (lateral por
  lead sobre `vehiculos_lead_id_idx`). «Situación»: una propia por `vehiculos_situacion_idx`;
  varias, una ruta por rama con `union all` (nunca `= any`). Por cierre: `vehiculos_subasta_viva_cierre_idx`,
  `vehiculos_subasta_viva_sin_fecha_idx` y el del origen; la forma se exige sólo con 250.000. «Ordenar»: ≤ 2 lecturas (`-ordenar.sql`, 20 ms);
  **límite:** si casi todo cumple, llegar al resto salta fila a fila (105 ms con 250.000).
- Límites sin assert: R3 crece con la cartera; un filtro sin coincidencias recorre lo creado; con la limpieza apagada se leen las no
  ganadas intercaladas.
- Alta del vehículo (`?panel=nuevo`, la hoja de cotizar): la fila de `vehiculos_alta_por_origen` por su PK desde el navegador al abrir,
  un minuto en memoria; el acomodo, tope 32 KB. «Vehículo creado» no lee nada; tras recargar, el vehículo por su id.
- Panel del vehículo de la hoja (`TAMANO_DE_VER_MAS` + 1): «Últ. cotización» por `vehiculos_cotizado_idx`, «Cierre subasta» por
  `vehiculos_cierre_subasta_idx`, historial por `cotizaciones_vehiculo_creado_idx` (`medir-panel-*.sql`, `medir-historial-del-vehiculo.sql`).
- Dato del vehículo en la hoja: una `cotizacion_tabla` por tabla, recordada 5 min (`memoriaDeLectura()`); ≤ `TOPE_DE_OPCIONES` opciones.
- «Cotizaciones de este vehículo» de `/vehiculos/[id]`: `TARJETAS_EN_LA_FICHA` + la aprobada, al acercarse
  (`e2e/vehiculos-cotizaciones.spec.ts`). **«De este vehículo»** (`cotizaciones_de_este_vehiculo()`): `TAMANO_DE_ESTE_VEHICULO` + 1 por
  `cotizaciones_vehiculo_creado_idx`, la aprobada por `cotizaciones_aprobadas_pkey` y la que se mira por `cotizaciones_pkey`, hasta `TOPE_DE_ESTE_VEHICULO`
  (`medir-cotizaciones-de-este-vehiculo.sql`, `e2e/cotizaciones-de-este-vehiculo.spec.ts`).
- Destacadas de la ficha del lead (`cotizaciones_destacadas_del_lead()`): `TARJETAS_EN_LA_FICHA` + 1 finales por
  `cotizaciones_lead_finales_idx` y las aprobadas por `cotizaciones_aprobadas_lead_idx` (`medir-cotizaciones-destacadas-del-lead.sql`).
- Revisiones de una guardada (`e2e/cotizar-guardada-revisiones.spec.ts`): cursor `p_antes` por `cotizaciones_revisiones_cotizacion_idx`;
  no envolver cada cambio en otro `<span>`. Los nombres de un cambio de vehículo, una lectura por página. El tope de nodos cuenta el
  «Restaurar esta…» de cada fila (20 filas: 260; tope 273).
  «Ir a una fecha» (`medir-cotizacion-revisiones-fecha.sql`) por `cotizaciones_revisiones_cotizacion_creado_idx`; supone que el id crece
  con `creado_en` (`docs/PENDIENTES.md`). Restaurar una revisión lee ≤ 501 revisiones por el mismo índice (más atrás, 22023); los nombres de
  los leads de una página, por `leads_pkey` (≤ 2 por revisión).
- «Compartir la cotización»: ≤ 24 miniaturas de 480 px, la completa sólo de lo marcado; las plantillas, de a una.
- Papeleras de vehículos y cotizaciones: como la de leads, 200 ms. «Le queda alguna en la papelera»: una sonda `limit 1` por lote
  (`cotizaciones_lote_papelera_idx`), nunca un `exists`. `e2e/cotizaciones-papelera.spec.ts`: igual (± 2 %) con lotes de 21 que de 200.
  «Más de 1.000» archivos por borrar (`cola_gc_storage_edad_idx`).
- Requisitos de una fase: `requisito_impacto()` y `flujo_fuera_de_regla()` ≤ 1.000 unidades por fase (`revisadas`), cortan en
  `tope + 1` (50, máx. 100); exentos.
- Equipo: `TOPE_DEL_EQUIPO` (`equipo_lista()` lee 101), etapa W de 2.000 e I por trigram (`perfiles_vigentes_orden_idx`,
  `perfiles_estado_orden_idx`, `perfiles_busqueda_idx`; `unaccent` declarada `immutable`: `reindex` si cambia); < 3.500 nodos
  (`e2e/equipo-tope.spec.ts`); `medir-equipo.sql`.
- Roles: `roles_personas()` hasta 1.001 (`usuarios_roles_rol_idx`). La matriz no pagina: 80 filas + 18 de niveles (`_niveles_tope()` = 10).
- Modo Live: «Por rol» `TOPE_DE_ROLES_PARA_ELEGIR`; `live_personas()` por `live_ajustes_personas_actualizado_idx`.

### Baja de una persona

- Vista previa: hasta 1.001 por `leads_asesores_usuario_vigente_idx` (`_bajas_en_curso()` en `(select …)::uuid[]`, un InitPlan).
- Baja: lotes de 5.000 por cursor; el job `equipo-bajas` corta cada corrida a 1,5 s (`medir-bajas.sql`, 200.000 leads).
- Ningún update de la baja es HOT: `cartera` está en `leads_busqueda_idx`; sacarla del GIN dejaría leer leads ajenos.

### Jobs (100.000 filas por purgar)

Mide `medir-jobs.sql`; los presupuestos son 10 a 30 veces lo típico.

- `papelera-purgar` (cada hora): 50 lotes por corrida, `lotes_papelera_pendientes_idx`, refcount por `cotizaciones_adjuntos_ruta_idx`.
- `limpieza-automatica`: mueve 200 y revisa 1.000. `situacion-al-cerrar` (cada 10 min): ≤ 500, un origen a la vez, por
  `vehiculos_situacion_idx`.
- `importaciones-vinculos-purgar`, `importaciones-filas-purgar`, `apibara-consultas-purgar`: lotes de 10.000, 10 por corrida;
  `leads-campos-privacidad`: 5.000, 10. `importaciones-continuar` (cada 2 min): 5 detenidas y 50 sin avance por corrida.
- `importar-csv` (edge): ≤ 45 s por invocación; archivo ≤ 10 MB y 20.000 filas; el navegador convierte de a 500
  (`convertir-por-tramos.ts`). La lista: sondeo cada 5 s con ≤ 21 ids, sólo con una en curso.

## Storage

Se borra sólo por la cola: `_encolar_para_limpiar()` encola si `storage_refcount()` da 0 y `storage-gc` (cada hora) borra lo encolado hace
≥ 24 h (`_gracia_de_storage()`; 100 por ronda, 5 rondas). El **barrido de huérfanos** (`storage_gc_encolar_huerfanos()`: 10.000 nombres
por bucket, cursor en `cola_gc_barrido`) recorre los diez buckets en cada `storage_gc_reclamar()`, del más atrasado al más nuevo; a los
2 s corta y lo que faltó va primero la vez siguiente. Un bucket tomado se salta (`skip locked`); uno sin rama no se barre y deja un
`warning`. Una **miniatura sin foto** es huérfana. El navegador quita lo suyo al momento (`quitarSiHuerfano()`). «Imágenes» = jpeg, png
y webp. Qué ahorrar: `docs/PENDIENTES.md` › «Storage».

- `vehiculos` (pública, 5 MB, imágenes): fotos WebP ≤ 1600 px y miniatura de 480 (`vehiculos_imagenes.ruta`, `ruta_miniatura`), ≤ 24 por
  vehículo. Borrar una foto encola las dos; purgar el vehículo, todo; lo no guardado, el barrido.
- `cotizaciones` (privada, 25 MB, pdf, imágenes, docx): adjuntos (`cotizaciones_adjuntos.ruta`), ≤ 20 por cotización; las imágenes, a
  WebP. Quitar y purgar encolan; lo no guardado, el barrido.
- `artes` (privada, 5 MB, imágenes y svg): imágenes y miniatura de 480 (`artes_imagenes.ruta`, `miniatura_ruta`; con transparencia, PNG;
  un SVG es su miniatura) y miniaturas de plantillas (`artes_plantillas.miniatura_ruta`). Cola o barrido.
- `repuestos` (pública, 5 MB, imágenes): WebP ≤ 1600 sin miniatura (`repuestos_items_imagenes.ruta`), ≤ 8 por ítem. Borrar la fila
  encola; lo de un `agregarImagenes` fallido, el barrido. La imagen de un ítem eliminado (suave) tiene fila: queda.
- `documentos` (privada, 25 MB, pdf, imágenes, mp4, doc, docx): de logística, sin comprimir (`documentos.ruta`; el refcount cuenta las
  filas vivas), un objeto para ≤ 100 filas. Eliminar (suave) encola el archivo y la fila queda; el barrido no toca un archivo con fila.
- `comprobantes` (privada, 10 MB, pdf e imágenes): de `gastos`, `pagos` y `repuestos_compras` (`comprobante_ruta`; el refcount cuenta las
  eliminadas), sin comprimir, subidos al elegirlos. Nada encola: lo cancelado o reemplazado (sin fila que lo nombre), el barrido; lo de una
  fila eliminada (suave) queda.
- `avatares` (pública, 2 MB, imágenes): 512 px y miniatura de 96 (`perfiles.avatar_ruta`, `avatar_miniatura_ruta`). El viejo lo quita el
  navegador y su miniatura, el trigger; lo demás, el barrido.
- `marca` (pública, 2 MB, imágenes y svg): logos (`ajustes_empresa.logo_ruta`, `logo_oscuro_ruta`, `logos_empresa.ruta`) e iconos
  (`ajustes_empresa.iconos`), ≤ 1024 px en su formato (más grande, a PNG). El navegador quita lo viejo; lo que no alcanzó, el barrido.
- `web` (pública, 5 MB, imágenes): guías (`web_guias.portada_ruta`, `cuerpo_doc`) y testimonios (`web_testimonios.foto_ruta`), WebP
  ≤ 1600 px. Las de una guía nunca guardada, el barrido.
- `importaciones` (privada, 50 MB, csv): el CSV convertido (`importaciones.archivo_ruta`). `importar-csv` lo borra al terminar o fallar; lo
  que quede cuenta (refcount y barrido) hasta que vence el detalle de su importación (`_vida_del_detalle_de_importacion()`, 30 días) y
  después lo barre.

Mide `medir-jobs.sql` (ahí los topes): las pasadas de `vehiculos` y `web`, encolando o con todo ya encolado (por
`vehiculos_imagenes_miniatura_idx` y `(bucket_id, name)`, sin recorrer `vehiculos_imagenes`), y `reclamar(100)` con 8 buckets atrasados
y con la cola lenta.

Bytes y huérfanos por bucket en la nube: la consulta de `docs/DESPLIEGUE.md` › «Storage por bucket».

## Ítems por página: qué lista lo admite y su máximo

Se miden con `db:medir:volumen` y `e2e/listas-por-pagina-volumen.spec.ts`. El selector vive en «Vista y opciones» (no se dibuja hasta
abrirse).

- Listado de leads: 100 (`leads-escala.spec.ts`). La fila no lleva «+ Oportunidad» (va en el «⋯»).
- Inventario de vehículos: 100, el tope de nodos un 5 % sobre 6.000. El `dt` y el `dd`, directo en la grilla; el «⋯» y sus
  paneles, uno por lista.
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
  `notificaciones_referencia_idx`; con más demoradas, las nuevas esperan.
- `documentos_vencimientos()`: ≤ 2.000 por corrida por `documentos_vencen_idx`, repuestos incluidos. `trg_notificaciones_push`: un
  `pg_net` por insert.

## La cadena de logística

- Todo por cursor, con tope y sin total (`1.000+`). Sesión, orígenes y flujos una vez por pedido (`origenDeLaPagina`, `cache()`).
  «Dónde está»: `logistica_donde_esta()`, 10 + 1; un texto corto no llama a la base.
- **Fila:** `logistica_cadena_resumen()`, `limit tope + 1` por fase sobre `vehiculos_cadena_idx` (parcial: cada consulta lleva su
  `where` literal y su `order by`); con «propios», desde `_logistica_lo_propio` (≤ 10.001 ids).
- **Lista de una fase:** `logistica_cadena_columna()`, `TAMANO_DE_LA_FASE` por `(fase_desde, id)`; nada por fila. Lote de mover ≤ 200
  (`TOPE_DEL_LOTE`) en una llamada.
- **Bandeja del día** (a la par): `logistica_bandeja_grupo()`, `p_origen` obligatorio, un índice por grupo; `PRIMERAS_DE_LA_BANDEJA` con conteo hasta
  `TOPE_DE_LA_BANDEJA`, página `TAMANO_DE_LA_BANDEJA`; lo fechado para a las 2.000 (`cortada`), trabados evalúa 200.
- Mide `medir-logistica.sql` (300.000 vivos, sin VACUUM: pesimista).
- **Página de la unidad** (`/logistica/vehiculo/[id]`), en el servidor y en paralelo: la unidad, `leerVehiculo`, las pasadas
  (`TOPE_DE_PASADAS` + 1 por `historial_fases_vehiculo_idx`) y un resumen acotado por tarjeta tras su `Suspense` (50 + 1; la última nota
  por `notas_vehiculo_vivas_idx`), y los teléfonos del cliente tras su `Suspense` (`logistica_cliente_telefonos()`: el vehículo y el lead
  por su PK, los extras, ≤ 20, por `leads_telefonos_unico`). **Ninguna tarjeta lee en el navegador**
  (`e2e/logistica-unidad-cadena-y-tarjetas.spec.ts`): sólo «Qué falta» y los drawers, por cursor hasta `TOPE_DE_LO_CARGADO`.
- Miniatura de un documento sólo si pesa ≤ **1,5 MB** (`TOPE_DE_PESO_DE_LA_MINIATURA`); URLs en una `createSignedUrls` por lista.
- Filtros del historial: `historial_fases_vehiculo_fase_idx` y `…_quien_idx` (parciales; `medir-historial-de-fases.sql`).

## Buscador

Cada sección por su RPC, `_acotar_pagina(p_tamano, 5, 20)` + 1, mínimo `MINIMO_DE_BUSQUEDA` (`_buscador_interpretar()`); ≤ 4 pedidos en
paralelo, 250 ms entre teclas.

- Leads: `leads_candidatos()` + `leads_ids_del_numero()` + `leads_vista_por_ids()`. Vehículos: una ruta por origen por
  `vehiculos_origen_listado_idx`. **Límite sin assert:** un texto que no coincide recorre los vivos de cada origen.
- Cotizaciones (`buscador_cotizaciones()`, `medir-buscador.sql`): número por `cotizaciones_numero_key`; título por
  `cotizaciones_titulo_trgm`, ≤ 1.000 candidatas, más las propias por `cotizaciones_creador_idx` sólo con «propios» sin «todos».
  **Límite:** con un título común el GIN crece con las coincidencias.
- `cotizaciones_buscar()` (`medir-cotizaciones-buscar.sql`): cada fuente (cliente, vehículo, autor, título por
  `_cotizaciones_ids_por_titulo()`) nombra ≤ 50 ids y de cada una una página por su índice, fundidas. **Límites:** con «propios», por
  autor sólo las propias; con más de 1.000 títulos, las 50 más nuevas de las candidatas (`acotada`), y los filtros se aplican sobre ellas.
- Últimos abiertos: ≤ 16 por `visitados_usuario_visto_idx`, se muestran 8; `visitados` ≤ 50 por persona.

## Repuestos

- `repuestos_proyectos_listar()`: cursor `numero` por `repuestos_proyectos_flujo_idx`, 50 (máx. 100) + 1; ítems ≤ 201; «Ordenar», ≤ 2
  llamadas. **Límite sin assert:** un texto sin coincidencias recorre el flujo.
- `repuestos_stock_listar()`: `repuestos_items_en_stock_idx`, 50 (máx. 100) + 1; **crece con el stock de otros flujos**. Movimientos de un
  ítem hasta `TOPE_DE_LO_CARGADO` sin «Ir a una fecha».
- Alta: un `vehiculos_inventario()` por origen.
- Compras de un proyecto 200 + 1; `repuestos_pendientes_de_vehiculo()` 50 (máx. 200) + 1. Cadena: una consulta por fase
  (≤ 30) **de un flujo**, `TAMANO_DE_COLUMNA + 1` por `repuestos_items_fase_id_idx`.
- Proyectos abiertos de un origen ≤ 201 (`repuestos_proyectos_flujo_idx`); flujos, dos por origen más uno (`TOPE_DE_FLUJOS`).
- `/repuestos/[id]`: progreso, grupos, buscador y filtros los arma el navegador sobre ≤ 200 filas; ningún total («37+ de 200+»).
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
  armar la geometría); ≤ 100 imágenes y 20 fotos, de a 4, ≤ 10 MB y 4 s cada una, lado ≤ 2 × el de la hoja.
  react-pdf, fontkit y `sharp` sólo con `import()` en el servidor; `pdfjs-dist` sólo en `e2e/`.

## Tablero: métricas

- `tablero_leads()`, `tablero_cotizaciones()`, `tablero_margen()`, `tablero_cola_web()`: período ≤ 366 días, lineal en lo del período
  por índice de fecha; sin `EXPLAIN` en `db:medir:volumen`; `/tablero` ≤ 4 RPC por carga.

## JS en frío (con gzip, lo que el documento nombra)

- Topes en `e2e/soporte/presupuestos.ts` (lo medido más un 5 % a la decena); `/cotizaciones/papelera`, en su spec. Documento
  crudo (HTML + RSC): `/perfil`, la ficha del lead y la del vehículo sobre `/perfil` (iguales con 1 o 1.000 de
  cada bloque) y el RSC al abrir la ficha desde el listado.
- Sin tope propio: `/agenda`, `/repuestos`, `/repuestos/[id]`, `/configuracion/*` fuera de `presupuestos.ts` y la guía.
- El marco no importa `lib/filtros` sino `lib/filtros/claves.ts`: el barril lleva Zod (31 KB).
- La hoja no lleva `diseno.ts` ni su Zod (las constantes en `rejilla-de-la-hoja.ts`); dnd-kit sólo en los `diferido()` de «Hoja»,
  «Tarjeta» y el editor del acomodo del alta; `@xyflow/react` sólo en el del diagrama.
- Un `loading.tsx` importa su esqueleto (`pantallas/esqueleto-de-hoja.ts`, `pantallas/agenda-esqueletos.ts`), nunca el barril de
  pantallas: bajaría dos chunks casi iguales.
- El marco viaja en toda pantalla: en frío sólo sus botones; el cliente de Supabase, Realtime, popovers y paneles, con `diferido()`. El
  Live: en frío sólo su CSS. «Vista y opciones»: sólo el botón (viaja con `FilterShell`).

## Cotizador (fórmula, diseño, cotizaciones)

Mide `pnpm db:medir` sobre la semilla salvo que se diga otro; el tope en ms es la mayor mediana de varias corridas × 3, el de buffers lo
medido + 20 %, y la razón entre tamaños la fija el pedido.

- `validar_formula()`, `evaluar_formula()`, `validar_diseno()`, publicar (`medir-publicar.sql`, se repite sin `db:reset`) y
  `_nodos_visibles()`: lineales, razón 200 → 2.000 ≤ 12 en ms y buffers. `validar_formula()` es `STABLE` y va sobre una subconsulta con
  `offset 0` (inmutable caería en el Planning Time). Ninguna consulta del bucle nombra un arreglo (lo recibiría entero); una guarda de
  texto en `evaluar-formula.sql` cae si la pasada lee un argumento dentro de un bucle.
- Sondas de uso (`_tono_en_uso`, `_nivel_uso`; `formulas_tonos_idx`, `formulas_tonos_del_diseno_idx`, `formulas_niveles_idx`, CTE
  `materialized` para que el GIN conduzca): 1.800 versiones más suman ≤ 1/3 de una copia sin GIN.
- `cotizacion_hoja()` (`medir-cotizacion-hoja.sql`): ≤ 16 KB y 10 ms con aspecto y ayuda en bloques; 0 bloques de `cotizaciones`; un
  diseño publicable tiene ≤ 40 ítems (`demasiados_items`). Una sola función SQL por nodo. `cotizacion_tabla()`: 1.000 filas (`tablas_referencia_filas_tabla_orden_idx`, `limit 1001`); quien configura
  recibe las filas sin recortar. Con el Live, las filas ocultas del bloque (≤ 500, `MAXIMO_DE_FILAS_OCULTAS_EN_EL_LIVE`) salen por un
  anti-join de igualdad de jsonb antes del tope; la hoja nunca las lleva. El inspector lee hasta 2.001 filas por cursor (`(orden, id)`, ≤ 3
  pedidos) al montar el bloque y dibuja 50 por página.
- `cotizacion_hoja_guardada()`, `cotizacion_evaluar()` (`medir-evaluar.sql`: guarda de ARMAR ≤ `1,2 × (páginas + 4 × (hojas + 3) + costo
fijo)` buffers), `cotizacion_crear()`, `cotizacion_guardar()`, `cotizacion_encima()` y la lectura (`medir-cotizaciones-lectura.sql`):
  0 recorridos (`pg_stat_xact_user_tables.seq_scan`), no crecen con N, 0 llamadas por fila a `en_cartera`, `alcance_de` y `mis_leads()`. En par, dos altas.
- Listado (`cotizaciones_listado()`, `medir-cotizaciones-listado.sql`): «todos» por `cotizaciones_listado_idx`
  (`cotizaciones_finales_idx`) o un lateral por origen sobre `cotizaciones_origen_creado_idx`; lo propio por `cotizaciones_creador_idx`;
  la cartera, lateral por lead de `mis_leads()` sobre `cotizaciones_lead_creado_idx`; el vehículo por `cotizaciones_vehiculo_creado_idx`.
  Una privada ajena se descarta sobre la fila leída (la siembra no tiene: `docs/PENDIENTES.md`). «Ordenar»: ≤ 2 lecturas; el resto
  (`p_cumplen` falso) de una clase es la otra, por su índice; el de «mías» salta las propias. **Límite:** quien hizo casi todas.
- Agrupado por vehículo (`medir-cotizaciones-listado-por-vehiculo.sql`): lotes de `_cotizaciones_lote_del_listado()` desde 4 × la página
  hasta 2.020 (`cortada`); la cabeza por `cotizaciones_pkey` y `cotizaciones_aprobadas_pkey` en laterales con `limit`. «Ordenar»: el
  resto pregunta por lote si el vehículo tiene una que cumple (`cotizaciones_vehiculo_creado_idx`); **límite:** uno muy cotizado se
  recorre entero. Aprobada (`medir-cotizaciones-aprobadas.sql`): tres lecturas de ≤ 100 ids por página; `_aprobada_reponer()` no crece.
- Pantalla del listado (`e2e/cotizaciones-listado.spec.ts`): ≤ 39.500 B y ≤ 2.200 nodos, iguales tras diez «Siguiente»; el resumen no
  relee la página; nombres en tres lecturas por PK de ≤ 100 ids; pestañas del resumen al elegirlas hasta `TOPE_DE_LO_CARGADO`.
- Límites sin assert del listado: los buffers fijos de `mis_permisos()` y los `count(*)` de `origenes_resumen()` (`docs/PENDIENTES.md`); un
  `en_cartera()` por ajena con un vehículo muy cotizado.
- Versiones de la fórmula (`consulta-de-versiones.ts`): 20 + 1 por `formulas_formula_del_origen_id_version_key`, sin las columnas
  pesadas; tope 500 con «Ir a la versión»; plan en `areas/formula/versiones-por-cursor.sql` (falta su `EXPLAIN` de volumen).
- Pestaña «Tarjeta» (`e2e/configuracion-cotizacion-tarjeta-volumen.spec.ts`): 500 miembros y la cuadrícula mayor; «Dato» dibuja 50.
- Planilla (`e2e/configuracion-cotizacion-formula-planilla-volumen.spec.ts`): una fila por PK; nada se relee al editar; hasta
  `TOPE_DE_LO_CARGADO` filas con «Buscar fila»; el «⋯» y las sugerencias son una instancia. El resultado al lado evalúa una vez por pausa
  de 150 ms, O(filas) (`resultado-al-lado.escala.test.ts`); el estado de las filas O(filas × nodos) una vez por fórmula. Vista previa ≤ 8
  pedidos, tablas de ≤ 999 filas. Borrador < 1 MiB (`use-guardar-borrador.soporte.test.ts`).
- La hoja dibujada (`e2e/cotizar-hoja-200.spec.ts`): ≤ 525 nodos sin ⚙ (~12 por celda), ≤ 600 con ⚙ (`cotizar-ajuste-constante.spec.ts`);
  al abrir, 2 llamadas del servidor en un `Promise.all`; después un pedido por pausa, 1 en vuelo (`e2e/cotizar-hoja.spec.ts`).
- Vista previa (`e2e/cotizar-vista-previa.spec.ts`): una `cotizacion_tarjeta()` por versión, recordada 5 min. PDF (`e2e/cotizar-pdf.spec.ts`):
  el logo ≤ 1 MB con 2 s; con una plantilla de arte por defecto (`artes_por_defecto`), el PDF del arte.
- **Imagen de la tarjeta** (`GET /cotizaciones/<id>/imagen`): una `cotizacion_imagen_huella()` y, con la ETag igual, 304; si no, el WebP (`sharp`).
  La página pide **a lo sumo cuatro a la vez** y sólo las de la vista (`useCargaDeLaImagen()`), a 480 px (`?ancho=480`); `private, no-cache` con `Server-Timing` (`e2e/cotizaciones-imagen-de-la-tarjeta.spec.ts`).
- **Compartir: la imagen dibujada en ≤ 1,5 s** (`e2e/compartir-presupuesto-de-tiempo.spec.ts`, escritorio): del clic a la imagen, mediana
  de 5 en frío, con la tarjeta y con una plantilla de arte por defecto. La imagen se pide a la par de los datos (`adelantarLaImagen()`).
- Tarea de oro 2 (`e2e/cotizar-tarea-de-oro*.spec.ts`): robot < 30 s, KLM ≤ 90 s; teclas de control hasta el PDF ≤ 36 (con enlace de
  subasta, exactamente 40; con cliente nuevo ≤ 37).
- Comentarios (sin medir): `cotizaciones_comentarios_{raices,respuestas}_idx`, ≤ 21 × 21 por llamada. Adjuntos ≤ 20 por cotización;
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
- Barra del listado: buscador de 44 × 44 px, «Buscar» entero desde 24 rem (`barra-de-filtros-200.spec.ts`, `barra-compacta.spec.ts`).
