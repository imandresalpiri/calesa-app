# Pendientes

Lo que falta, para elegir la próxima actualización. Cada entrada: `- **[id]** qué falta — contexto mínimo y salida recomendada`.
Al cerrar una, se borra su línea; lo que aparezca al trabajar se anota en una línea, en su sección.

## Para desplegar (sólo la persona)

- **[—]** Producción: la lista de `docs/DESPLIEGUE.md`; antes del primer `db push`, purgar `actividad` (sus índices sin `concurrently` bloquean).
- **[9-6]** Dos corridas más de `db:carreras` por `workflow_dispatch` (van 3 de 5) para pasarlas al job `base`.
- **[9-11]** Un dispatch con un spec que cae debe dejar en `e2e-fallos/` los cinco archivos de `scripts/ci/volcar-base.sh`.
- **[5a-4b]** El e2e completo con los dos proyectos tarda ≈ 95 min (assert de 25) — va en los 8 bloques del CI.
- **[—]** Con un teléfono real: una foto HEIC de Safari queda WebP; push (`docs/DESPLIEGUE.md` › «6. VAPID»).
- **[—]** Sin verificar contra la nube: `env:check produccion` y qué IP ve `/api/portal/ingresar` tras la reescritura (si es la del sitio, cabecera firmada).
- **[—]** `main` sin ruleset «Require merge queue» (`docs/FLUJO.md` › «GitHub») — que `estado.sh` lo diga.

## Decisiones de producto que esperan a la persona

### Sitio web

- **[—]** `calesa-web` no dibuja `guia-galeria`, `guia-boton` ni `guia-video`.

### Cotizaciones

- **[—]** El dato del vehículo de una tabla no se elige en una guardada (`cotizacion_tabla`): uno por cotización.
- **[—]** Quien no ve el vehículo no puede recalcular — no depender de él o decir por qué.
- **[—]** Una plantilla de la forma 1 que no convierte (`{{` en un texto, > 120 filas) pasa a `sin_plantilla` sin aviso.
- **[—]** «Hoja»: el ⚙ de los años no va junto a sus chips (`item-de-hoja.tsx`); ahí, no en la planilla, se editan los modos de tipo de cambio.
- **[—]** La «Ayuda del total» (`descripcion`) no se edita en la app: la trae la fórmula. «Decimales»: los totales que no son celda quedan
  en 2; el % que absorbe la B de una fila (`=pub*4%`) no tiene propios.
- **[—]** Publicar: una bandera leída sólo por la `prueba` de un `elegir` o un término de `Y`/`O` no pide interruptor; `formula_publicar()` no
  revisa la tabla ni las columnas de un BUSCARV ni la tarjeta contra la versión nueva.
- **[—]** Primera publicación de un origen: el borrador puede nacer sobre una v1 publicada entre medio.
- **[—]** Tablas de referencia: reactivar (su clave queda tomada), renombrar y copiar una compartida con sus filas.
- **[—]** Filtro «Favoritas» e insignia, quién reportó, comentarios en tiempo real, motivo del bloqueo en la papelera; alto de una fila de la
  tarjeta arrastrando su borde.

### Leads y web

- **[9-14a]** Marcar final o editar exige el lead en cartera (`en_cartera`), también a la dueña — mejor dejarlo.
- **[—]** Con `web.cola.participar` sin `leads.crear` ni `web.cola.gestionar` recibe turnos que Inicio no muestra — dejarlo.
- **[—]** Ordenar leads por el último seguimiento o recordatorio — cursor, índice y medición.
- **[—]** Vincular una solicitud web ya contactada (`web_confirmar_contacto` sólo en `asignada`/`vencida`).
- **[—]** Live: «Sólo nombres» no abre `/leads` y con el Live Inicio no trae la bandeja (`docs/DECISIONES.md` › «Equipo»).

### Logística

- **[—]** Inicio: «Documentos por aprobar» sin los de repuestos (`_bandeja_por_aprobar`); falta «Subastas sin resolver».
- **[—]** Avisos sin salida: eliminar una fase no enlaza lo que la frena; «súbelo por partes»; títulos sin paso siguiente.
- **[—]** Publicar en la vitrina mueve la versión de la ficha — `vitrina_actualizado_en` en `vehiculo_vitrina`.
- **[6-4]** Se pide un requisito con su regla apagada (`transporte.*`…) — que `revisar_flujo()` avise o la RPC rechace.
- **[—]** «Qué falta» no marca lo ya pedido ni da acciones en «fuera de regla».
- **[—]** «Nueva declaración» no pide vehículos; la foto de portada no está en la lista de una fase ni en Inicio.
- **[—]** Prorratear un gasto por valor del vehículo (va en partes iguales); vincular un pago a un lead (sin interfaz: `p_lead` nulo).
- **[—]** Borrar una nota propia (RPC que frene una de cambio de fase); `categoria_gasto_eliminar` sin pantalla; pasar un catálogo de propio a compartido.
- **[—]** `/logistica/gastos` sin filtro por vehículo ni proveedor (`gastos_listar`) y abre la unidad en un drawer — a `/logistica/vehiculo/[id]`.
- **[—]** Un embarque o contenedor vacío no se elimina (FK `restrict`); `embarque_guardar`, `contenedor_guardar` y `transporte_asignar` sin tope de unidades.
- **[—]** Por id: la actividad de un transporte nombra embarque y contenedor; la del vehículo, el lead.

### Repuestos

- **[8-13a]** Un ítem no dice «fuera de regla» ni quién lo movió; las esperas no cruzan con la fase del vehículo.
- **[—]** `repuesto_stock_reasignar` no copia fecha de pedido, taller, bodega ni N.º de orden al ítem que crea en el otro proyecto.
- **[—]** El cliente de un proyecto no se cambia; un pago anulado no se ve en la lista de pagos, ni su motivo; stock sin buscar en toda la base
  ni ordenar por columna; «Cotizaciones» del proyecto sin vista de tabla; mover una tabla de ayuda sube la versión de la vecina (`PT409` espurio).
- **[—]** «Compra registrada» no es un paso (¿`repuesto.compra`?); `repuesto.precio` en «Qué falta» no abre `?pestana=cotizaciones`.

### Artes y chat

- **[—]** En una plantilla de la empresa «Biblioteca» ofrece imágenes personales que `_artes_validar_imagenes()` rechaza; las variantes fijas
  del logo entran cuadradas (`leerLogos()` no trae sus medidas); el PDF no dibuja sombras ni borde de texto.
- **[—]** Miembros de un grupo del chat: `chat_grupo_miembros` sin pantalla.

## Seguridad y dinero

- **[—]** `_gasto_validar` acepta `NaN` en la moneda base (el corte de `_pago_validar`); `pago_registrar_proyecto` no mira la regla `pagos` del
  flujo del proyecto (`_dinero_regla_activa`).
- **[—]** Un pago sin confirmar de un proyecto cerrado se corrige o elimina; la policy UPDATE de `repuestos_proyectos` no pide `repuestos.ver`
  ni mira si está cerrado o eliminado.
- **[—]** `lead_campo_impacto` lee valores de leads ajenos con «propios» — contar con `_lead_visible_para`.
- **[—]** `_cotizacion_cadena` devuelve `{"oculta": true}`: delata una privada ajena — saltarla.
- **[—]** Anular el último pago no toma los ítems que entran a una fase con `proyecto.pago_cliente` — carrera sin probar.
- **[—]** `cotizacion_evaluar` con la hoja abierta: una tarifa confirmada después cambia el cálculo (comparar la huella).
- **[—]** Antes de datos reales: un pago confirmado con `confirmado_en` nulo no entra al «Margen del mes» (`check` con relleno); gastos y pagos en otra
  moneda sin `tipo_cambio_id` dan `23502` al corregir.

## Errores conocidos

- **[—]** e2e que no esperan la hidratación caen bajo carga (`data-hidratado`); `configuracion-200-capturas.spec.ts` no espera su `diferido()`.
- **[—]** Intermitentes bajo carga: `agenda:208`, `modales-con-salida:194`, `maquina.test.ts`, `edicion-de-la-tabla-en-la-ayuda`, `leads-ficha-*`,
  `repuestos-pago-y-compra-comprobante:91` (también solo), `chat-menciones:87`, `cotizaciones-listado` (E2), `presupuesto-js` de `/perfil`
  en `movil`, `cotizar-panel-del-cliente:251`, `cotizaciones-final-marcar` (E4, `movil`), `shell-logo-del-menu:179`; en celular, `ERR_NETWORK_CHANGED`
  (`cotizaciones-resumen-en-fichas`, `logistica-unidad-cadena-y-tarjetas:271`).
- **[—]** Hoja: elegir cliente mientras guarda deja lo anterior (barra fuera de `[data-hoja]`); en una guardada, papelera o reactivar
  descarta lo tipeado y tras «Deshacer» da PT409 contra uno mismo.
- **[—]** «Dadas de baja» dice «Por ahora el equipo eres tú…» con personas; `SelectorDeNivel` repite la clave `todos` (la base ya la trae).
- **[—]** Errores crudos: `rbac_eliminar_rol` de un rol en `fases_roles` (`23503`); `declaracion_leer` con id inexistente (`55000`);
  `vehiculo_crear` con su fase recién borrada (`23503`); descartar o publicar la fórmula, si no es PT409; el `PT409` de un tipo de
  cambio (`conflictoDeValor()`); el `22023` con `hint` de un nodo `valor`, bajo «Valor nuevo» del ⚙.
- **[—]** Un enlace tocado justo tras buscar se pierde (`useFiltros` escribe dos veces).
- **[7-5]** La campana sin red pone «Sin conexión…»: una suscripción de fondo no avisa.
- **[—]** Una preferencia de lista no se reintenta si se corta la red; sin secciones no sale el aviso de versión (`SinDatosQueVer`).
- **[—]** Pasar a stock no actualiza la cabecera del proyecto; tras subir en «Documentos» y cerrar, releer puede perder la nota escrita.
- **[—]** En la ayuda, una tabla ancha deja letras sueltas — ancho mínimo. Hoja de repuestos: «Agregar repuesto» y «Agregar desde un ítem»
  repiten nombre accesible en cada bloque; el `role="alert"` va en la celda.
- **[—]** Hoja de repuestos: una Logística escrita (con su ↺) no cabe en los 9 rem de la columna y pierde la «U» de «USD» cuando la tabla queda
  en su ancho mínimo (pantalla angosta o la ayuda al cotizar al costado): `XCell` reserva el ↺ y no achica el texto.
- **[—]** «Nuevo lead»: perdida la respuesta, verificar tarde da «Ya existe… es tuyo» y frena «Reintentar».

## Deuda técnica

### Rendimiento y escala

- **[—]** `listas-por-pagina-volumen` cae en leads (59 KB, 6.164 nodos) e inventario (66,5 KB) — aligerar.
- **[—]** Conteos: `origenes_resumen()` usa `count(*)` (`conteoCorto()` o sin número); `contarLeadsHasta` con 5.001 hace `Seq Scan on leads` (≈ 3 s).
- **[4-77]** La policy de `cotizaciones` paga ≈ 200 buffers fijos (`mis_permisos()`) — sin medir la causa.
- **[—]** Las listas del panel del vehículo leen `from('vehiculos')` para «propios» — como `vehiculos_inventario()`.
- **[—]** `cotizaciones.vehiculo_id` sin índice completo para su `on delete set null` (los dos son parciales).
- **[4-14]** La página profunda del historial de un vehículo muy cotizado ordena — sin assert.
- **[4-65]** La pestaña de una clase de lead ajena recorre la cartera (≈ 400 ms con 80.000).
- **[—]** Logística: `leerCatalogosDeTransporte` lee 200 de todos los orígenes y descarta `hayMas`; cada página lee el flujo de cada origen;
  `logistica_bandeja` con «propios» recorre la fase y pasados 10.001 no dice que cortó (`_logistica_lo_propio`).
- **[—]** Sin medir con volumen: `gastos_listar` y `pagos_listar` (≈ 50.000), «Leads sin seguimiento» de Inicio; con poco, las papeleras de
  vehículos y leads; 10 % de privadas en las de cotizaciones (sin `Seq Scan`, ≤ 50 ms).
- **[8-13c]** Índice `(fase_id, fase_desde, id)` en `repuestos_items` si llegan a miles; buscar vehículos para una declaración, sin índice (130–350 ms con 300.000).
- **[—]** La planilla de la fórmula tarda ≈ 2 s con 2.000 filas (`textoVigente()` por lote); vincular un vehículo o cambiar un recordatorio relee
  todos los bloques del lead.
- **[—]** El job de la papelera toma los 50 lotes más viejos (50 sin purgar frenan a los nuevos); `limpieza_avisar()` sin tope de filas.
- **[4-73]** Presupuestos al borde (`docs/ESTADO.md` › «Al borde») — lo nuevo con `diferido()`.
- **[—]** Mediciones: pasan su tope en `main` `medir-cotizacion-hoja.sql` (a veces: TOAST de `formulas`), `-hoja-guardada.sql` y
  `medir-validar-diseno.sql`; caen `medir-vehiculos-inventario-cierre.sql` la primera vez tras `-situacion`, `medir-importacion-volumen.sql` si
  la segunda pasada es más rápida y `medir-bajas.sql` (5a-42) si `fsync` tarda; `medir-jobs.sql` (`now() + 12 h`) no mide de 12 a 15 h;
  `medir-cotizaciones-de-este-vehiculo.sql` sin `analyze`; `medir-cotizacion-crear.sql` y `-guardar.sql` sin caso en par.
- **[—]** `subasta_usa` tiene 40 ítems, justo el tope (`_diseno_maximo_de_items()`).

### Archivos y funciones sobre el tope

- **[—]** `vehiculos/entities/vitrina.ts` (358), `leads/entities/oportunidad.ts` (309), `e2e/leads-ficha-edicion.spec.ts` (349),
  `e2e/soporte/cotizar-formula.ts` (332), `scripts/carreras.mjs` (465) y `eslint.config.mjs` (400).
- **[—]** `supabase/tests/`: `cotizaciones-visibilidad` 1.986, `cotizacion-hoja` 819 y otros siete; funciones SQL de más de 80 líneas, al tocarlas.

### Limpieza y código

- **[—]** Sin uso: `FilaDelItem` (`fila-del-item.tsx`, con su entrada del glosario), `use-guardar-leyenda.ts`, `cotizaciones.moneda_mostrar` y `.plantilla_id`, `crear_lead(p_seguimiento, p_recordatorio)`,
  `tiposDeSeguimiento` del contexto del alta, `vehiculo_interesados()` y `lead_telefonos_leer()` con sus sondas.
- **[—]** Textos: «con las demás desplegables», «resumen plegable» y «Texto base» (es «Texto base del origen») en `seccion-del-texto-base.tsx`;
  el comentario de `contenido-de-tipos-cambio.tsx` contradice a `docs/UX.md` (el Live no conserva el lápiz); `e2e/soporte/presupuestos.ts` con historia.
- **[—]** Repetidos a unir: `FILAS_POR_PEDIDO`, `valorTipeado`, `diasParaLaPurga` y la subida por hash, a `shared`; `_catalogo_clave()` y
  `_nombre_de_catalogo()` con sus espejos; los arrastres dnd-kit (`use-asa-de-fila.ts`, `shared/ui/campos/arrastre/`); la rejilla de la hoja
  con la de `shared/`; `ver-comprobante.ts`; las guardas de áreas; los registros de `<Confirmar>`, `<Drawer>` y RPC paginadas; en artes,
  `unidadesQueSeMueven()` con `unidadesDe()` y la variante `'principal'` del logo.
- **[—]** `useGuardarElUltimo`: si falla uno, no sale el que esperaba; `XCell` sin `emptyLabel`; repuestos llama `subirPorHash` desde el hook.
- **[—]** El lienzo de la hoja no dibuja la variante en par (`hojaDeLaVistaPrevia()`); en la vista previa de las hermanas «Copiar texto» copia una sola.
- **[—]** `VAPID_PRIVATE_KEY` y `VAPID_SUBJECT` en `esquemaDelServidor`: son de `esquemaDeLasFunciones`.
- **[—]** La importación lee «2.125» como 2125 en un `numero` de 3 decimales.
- **[—]** Las ramas `p_repuesto` de logística se prueban sólo con filas sembradas; el e2e de compras, sin comprobante.
- **[4-95]** El `creado_en` de una revisión es `now()`: «Ir a una fecha» puede errar — `clock_timestamp()`.
- **[4-74]** `schemas/edicion.ts` cuenta `notas` en UTF-16; `cotizar-guardada-guardar.spec.ts` con `waitForTimeout`.
- **[—]** `como-se-ve-el-color.tsx` usa `_color_tinta_de_la_tarjeta()` y la tarjeta `auto` — alinear.
- **[7-3]** El `aplicado_en` de `chat.participar` y `chat.moderar` no nombra sus RPC.
- **[—]** `fase_mover` con `orden` repetido deja la movida detrás; `scripts/demo/sembrar.mjs` sin eventos, tareas ni otras fases.

### Flujo

- **[—]** Cola: los arreglos esperan a que termine una tarea (2–4 h: ¿un carril reservado?); `por_arreglar` no se limpia si el PR se integra
  antes; un issue con `Closes #n` de un PR integrado queda omitido (`mergedAt`); `orquestador.sh` vacía el `TMPDIR` en una retoma; sin
  el paquete `yaml` en la carpeta principal, `spec-issue.mjs` no lee ningún issue y la cola queda quieta sin AVISO (`cola-github.sh`).
- **[—]** Avisos: el «Final del log» puede llegar vacío (`actions/jobs/<job>/logs`); `ES_INFRA` sin «address already in use»; un e2e que
  pasa al reintentar no avisa (urgente si suma 2 en 24 h); el de la noche calla un job cortado; `demo.yml` en rojo seguido no avisa.
- **[—]** Hooks: los de Bash leen como comando lo citado y los heredocs; `bloquear-esperas.sh` no ve otras esperas (`tasks/<id>.output`,
  `echo esperando`, `tail --pid=N -f /dev/null`, un `cmd &` que suelta el aviso); `bloquear-peligrosos.sh` no frena escribir en `/tmp` ni ve un agregar escondido (`dependencias-aprobadas.txt` en el CI).
  Rechaza `pnpm exec supabase link`, la forma de `docs/DESPLIEGUE.md` (lo lee como `pnpm link`); `npx --no-install supabase link` pasa.
- **[—]** Aplastado: nada comprueba antes que la demo tenga las migraciones que la base reemplaza (`demo.yml` despliega cada 10).
- **[—]** Prompts: `tarea.md` no pide Edit (se edita con heredoc o `sed -i`) y `planificar.md` no prohíbe el e2e completo en local; el plan
  entero va en el prompt (que lo lea de `plan.md`); que `plantilla-tarea.md` parta una tarea con modal, editor y configuración (US$45–85);
  la receta del recorrido con capturas (una config temporal de Playwright) no está en el repo (la leen 7 de 15 sesiones de la memoria
  local): va a `.claude/rules/e2e.md` o a un guion; un PR sin «Decisiones tomadas sin preguntar» pasa (#947).
- **[—]** Guardas que faltan: un término o título repetido en `docs/GLOSARIO.md`; una migración que redefine lo que `main` redefinió (`db:revisar`);
  una cambiada tras `db:types` cae en «Base» (`db:types` en el `Stop` hook); `limpiar-ramas.mjs` corre con una opción desconocida (`--help`);
  unir sin sesión el choque de un registro de `scripts/guardas/*` donde los dos lados sólo agregan (`ES_UNIBLE`).
- **[—]** Docs: traer el flujo del kit repega las lecciones `(kit)` que ya están. Con `AUTOCOMPACT_SESION=300000` una sesión larga compacta igual (hasta 8 veces, ≈ 2 min cada una):
  medir qué llena el contexto antes de proponer un arreglo.

### Límites aceptados

- **[—]** Una fase rara del filtro «Fase» recorre el origen; la baja de 200.000 leads tarda 15 s (ningún update de `cartera` es HOT).
- **[—]** Limpieza: retiene una no ganada en una fase de subasta no inicial; su aviso no se repite tras «Conservar» (con `aviso_dias` > 90, dos veces).
- **[—]** «Finales» del tablero cuenta por cohorte de creación; «De este vehículo» puede quedar con título y sin filas.
- **[—]** `cambiar_fase` acepta `p_fase_esperada` nulo; despublicar no revoca la URL; «Ver como» no acota filas.
- **[—]** `storage-gc`, `apibara` e `importar-csv` fuera de lint; `lead_dormido_meses` sin interfaz; restaurar un lead mira sólo su teléfono principal.

### Storage (`docs/RENDIMIENTO.md` › «Storage»)

- **[—]** `importaciones`: un error repetido reintenta 24 h.
- **[—]** Un archivo idéntico a un huérfano por borrar reusa el objeto: la fila puede nombrar uno que ya no está.
- **[—]** Decide la persona: purgar tras un plazo los comprobantes y los ítems de repuestos eliminados.
- **[—]** Bajar topes: `vehiculos`, `repuestos` a 2 MB; `cotizaciones`, `importaciones` a 10; `avatares` a 1 (guarda contra originales);
  fotos de `comprobantes` a WebP.

## Pulido de interfaz

- **[—]** Celular: bajo «Datos», el esqueleto de la ficha del lead se sale por la derecha (su índice no se encoge).
- **[—]** En escritorio un aviso largo con botón («Marcaste la n.º N como final…») sale en una columna angosta: el ancho de la barra lateral.
- **[—]** Al 200 %: «Quitar» del elegido pisa ↗; la tarjeta Dinero corta «Pago sin confirmar»; la barra del vehículo de la hoja desborda; el pie
  de Identidad y Ajustes ocupa medio panel; en escritorio el tipo de cambio de la barra no se dibuja; la vitrina y el «⋯» tapan la flecha del
  carrusel; el aviso de escritorio tapa la última fila de una lista (también en la hoja de repuestos); el modal «Avanzado» de la hoja apila (16 rem por pieza); en la tarjeta
  del lead sin abierta, «Sin oportunidad abierta» se corta en «Sin o…» (`FilaDeLaOportunidad`).
- **[—]** Celular al 200 %: la barra de fórmula tapa la cuadrícula, el «⋯» de la fase pisa la ✕ y la cabecera del resumen lo llena; en la ficha
  del vehículo el costo estimado desborda a lo ancho; en la ranura de la ficha del lead se corta el monto.
- **[—]** Celular: un paso de la puesta en marcha ocupa media pantalla; «+ Nuevo» tapa «Buscar»; los flotantes de compartir y chat tapan
  controles al pie (`data-pie-de-panel`); la ayuda con edición parte el año; «y otros que no puedes ver» de «Transporte» baja la ruta.
- **[—]** Foco: «Ayuda» por la URL lo deja en «Elegir mis enlaces»; «Compartir la cotización» en el texto o el PDF, en «Ver la imagen»; tras
  sumar un teléfono va a «Nombre»; tras publicar, al `body` (`LugarDelAjuste` no recuerda la celda).
- **[—]** Saltos al llegar: el esqueleto de Aduana, Embarques y Gastos sin la línea de introducción; «Vista y opciones» del embudo abierto sobre
  el esqueleto se cierra; «Editado a mano» de una guardada entra tarde; la imagen grande del resumen, un instante vacía (`img.decode()`).
- **[—]** Con «Ver como», lo pegajoso fuera de los listados queda bajo el aviso (`--alto-del-aviso`) y la franja desplaza la unidad
  (`--alto-del-detalle`). Recargado `&extra=nuevo`, dos «atrás» seguidos dejan el modal.
- **[—]** Acordeón exceptuado en `sin-acordeones.test.ts` (`archivadas.tsx`) — a drawer o modal; la guarda no ve una sección dentro de otra.
- **[—]** Artes: en «Textos» los botones de variables empujan el campo y «Guardar»; la barra en sólo lectura a 1024 px corta el motivo; «Capas»
  con filas de 36 px y tres paradas de Tab cada una; los atajos del «?» pasan 900 px y abren al fondo.
- **[—]** A 1280 px desborda `/logistica/aduana` y «Revisar qué falta» se corta; la planilla de la fórmula con la tarjeta deja fuera C y Ejemplo.
- **[—]** «Los primeros.» de embarques no dice el orden (ETA); la tarjeta del asistente de IA desborda 74 px a 1440×900.
- **[—]** Margen: el desglose sin «Reintentar» ni, sin `logistica.margen.ver`, por qué; sin gastos dice «Real USD 0,00» («Sin gastos»).
- **[—]** Diagrama del flujo: una caja tapa la etiqueta de una flecha; minimapa sin tokens; con 7 fases corta. ¿«Subir» y «Bajar» de las fases
  a la vista o en el «⋯»?
- **[—]** «Navieras» con dos columnas «Estado» (`columnaDeUso`); el tirador de los bordes casi no se ve; `<ListaDeCatalogo>` en un drawer
  elige tabla por la pantalla (`@container`); en `<Opciones>` el radio `sr-only` sin `relative` cae bajo otra etiqueta.
- **[—]** El selector de embudo no se cierra al elegir (`cerrarAlElegir`); «Nueva oportunidad…» del «⋯» no ofrece vehículo.
- **[—]** El motivo de una sub-sección apagada de Configuración ocupa cinco renglones; «Cotizar» de «Cotizaciones de este vehículo» sin borde
  (`buttonVariants()` sin `cn()`).
- **[—]** De «Nuevo lead» a «Nuevo proyecto» se apilan dos avisos; con sólo no ganadas el inventario dice el vacío de primera vez.
- **[—]** Con el tema oscuro, la caja «Claro» de la muestra del menú lateral (Empresa) toma los tokens oscuros: falta un envoltorio que fuerce el claro.
- **[R7]** Blancos táctiles bajo 44 px (`Tabs`, `Switch`…) — vaciar `BLANCOS_CONOCIDOS`; R7 dura sólo en `RUTAS_DE_LAS_FASES_5_A_9`: a toda la app.
- **[4-47]** La ayuda de una tabla corta en 1.000 filas sin enlace; una congelada sin copia sale con claves.
- **[—]** Las 200 compras con `<AvisoDeTope>` sin camino a lo antiguo; en un campo privado los avisos cuentan sólo tu cartera.

## Decisión de la persona

Versiones mayores que la tarea mensual de dependencias no instala (`scripts/orquestador/README.md`).

- @electric-sql/pglite 0.5.17 → 0.6.1
- @testing-library/jest-dom 7.0.1 → 8.0.0
- @types/node 20.19.43 → 26.6.11
- @vitejs/plugin-react 5.2.0 → 6.3.0
- @xyflow/react 12.12.1 → 13.0.3
- cn 0.4.0 → 0.5.2
- jsdom 30.1.3 → 31.0.1
- supabase 2.122.1 → 3.4.0
- typescript 6.0.3 → 7.0.2
- vitest 4.1.12 → 5.1.2
- web-push 3.6.7 → 4.0.0

## Fuera de alcance

- Multiidioma, offline real, directorio de contactos, API de WhatsApp/Meta, multi-empresa y la web pública (repo aparte, esquema `web`).
- «Visto» en agenda e Inicio; exportar fuera de CSV; importar seguimientos, repuestos o cotizaciones; deshacer una importación.
- Cambiar los permisos, la matriz de Roles o los embudos; métricas sin `tablero.metricas.ver`; la cola desde el tablero; lectores de pantalla.

Lo que se vuelva necesario se discute y se agrega explícitamente; no se cuela en otro trabajo.
