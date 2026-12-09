# Pendientes

Lo que falta, para elegir la próxima actualización. Cada entrada: `- **[id]** qué falta — contexto mínimo y salida recomendada`.
Al cerrar una, se borra su línea; lo que aparezca al trabajar se anota en una línea, en su sección.

## Para desplegar (sólo la persona)

- **[—]** Producción: variables, secretos, el primer `db push` y la lista de `docs/DESPLIEGUE.md`.
- **[9-6]** Dos corridas más de `db:carreras` por `workflow_dispatch` (van 3 de 5) para pasarlas al job `base`.
- **[9-11]** Un dispatch con un spec que cae debe dejar en `e2e-fallos/` los cinco archivos de `scripts/ci/volcar-base.sh`.
- **[5a-4b]** El e2e completo con los dos proyectos tarda ≈ 95 min (assert de 25) — va en los 8 bloques del CI.
- **[—]** iPhone real: una foto HEIC desde Safari se ve y queda WebP (`capture` de `<ZonaDeArchivos>`).
- **[—]** Push a un teléfono real: claves VAPID en Vercel y en `push` (`docs/DESPLIEGUE.md` › «6. VAPID»).
- **[—]** Los contratos de `env:check produccion` sin verificar contra la nube — la primera corrida con credenciales.
- **[—]** Índices de `actividad` sin `concurrently` bloquean con volumen — purgar la tabla antes del `db push`.
- **[—]** Qué IP ve `/api/portal/ingresar` tras la reescritura — si es la del sitio, cabecera firmada.
- **[—]** `main` sin ruleset «Require merge queue» (`docs/FLUJO.md` › «GitHub») — la persona; que `estado.sh` lo diga.

## Decisiones de producto que esperan a la persona

### Sitio web

- **[—]** `calesa-web` no dibuja `guia-galeria`, `guia-boton` ni `guia-video` (`web/entities/contenido/doc-bloques.ts`).

### Cotizaciones

- **[—]** El dato del vehículo de una tabla no se elige en una guardada (`cotizacion_tabla`) — uno por cotización.
- **[—]** Quien no ve el vehículo no puede recalcular («No se pudo recalcular») — no depender de él o decir por qué.
- **[—]** Una plantilla de la forma 1 que no convierte (`{{` en un texto, > 120 filas) pasa a `sin_plantilla` sin aviso.
- **[—]** El ⚙ de los años no va junto a sus chips (`item-de-hoja.tsx`).
- **[—]** Los modos de tipo de cambio se editan en «Hoja», no en la planilla de la fórmula.
- **[—]** La `descripcion` del total (la «Ayuda del total») no se edita desde la app: la trae la fórmula.
- **[—]** «Decimales» de los totales que no son celda quedan en 2 — ¿los de la celda?
- **[—]** El % que absorbe la B de una fila (`=pub*4%`) sin «Decimales» propios — ¿los elige el panel de la fila?
- **[—]** Editor de la tarjeta: alto de una fila arrastrando su borde (sólo el campo «Alto»).
- **[—]** Una bandera leída sólo por la `prueba` de un `elegir` o un término de `Y`/`O` no pide interruptor al publicar.
- **[—]** Primera publicación de un origen (esperadas nulas): el borrador puede nacer sobre una v1 publicada entre medio.
- **[—]** Tablas de referencia: reactivar (su clave queda tomada), renombrar y copiar una compartida con sus filas.
- **[—]** `formula_publicar()` no revisa la tabla ni las columnas de un BUSCARV (sólo al compilar).
- **[—]** Filtro «Favoritas» e insignia, quién reportó, tiempo real en comentarios y motivo del bloqueo en la papelera.

### Leads y web

- **[9-14a]** Marcar final o editar exige el lead en cartera (`en_cartera`), también a la dueña — recomendado dejarlo.
- **[—]** Con `web.cola.participar` sin `leads.crear` ni `web.cola.gestionar` recibe turnos que Inicio no muestra — dejarlo.
- **[—]** Ordenar leads por la fecha del último seguimiento o recordatorio — cursor, índice y medición.
- **[—]** Vincular una solicitud web ya contactada (`web_confirmar_contacto` sólo en `asignada`/`vencida`) — RPC.

### Modo Live

- **[—]** «Sólo nombres» no abre `/leads` y con el Live Inicio no trae la bandeja (`docs/DECISIONES.md` › «Equipo»).

### Logística

- **[—]** «Documentos por aprobar» de Inicio sin los de repuestos (`_bandeja_por_aprobar`) — sumarlos y medir.
- **[—]** Bloque «Subastas sin resolver» en Inicio.
- **[—]** Avisos sin salida: eliminar una fase no enlaza lo que la frena; «súbelo por partes» y títulos sin paso siguiente.
- **[—]** Publicar en la vitrina mueve la versión de la ficha — columna `vitrina_actualizado_en` en `vehiculo_vitrina`.
- **[6-4]** Se pide un requisito con su regla apagada (`transporte.*`…) — que `revisar_flujo()` avise o la RPC rechace.
- **[—]** «Qué falta» no marca un requisito ya pedido (dos tareas).
- **[—]** «Pedirlo» en un ítem de repuesto: falta vincular tarea e ítem.
- **[—]** Acciones en la franja «fuera de regla» de «Qué falta».
- **[—]** Prorratear un gasto por valor del vehículo (va en partes iguales).
- **[—]** Borrar una nota propia por RPC `security definer` que frene cambiar una de cambio de fase.
- **[—]** Vincular un pago a un lead: sin interfaz (`p_lead` nulo).
- **[—]** `categoria_gasto_eliminar` sin pantalla — quitarla u ofrecer «Eliminar» sin gastos.
- **[—]** Pasar un catálogo de logística de propio a compartido o al revés.
- **[—]** `/logistica/gastos` sin filtro por vehículo ni proveedor (`gastos_listar`).
- **[—]** Eliminar un embarque o contenedor vacío (FK `restrict`) — RPC que exija vacío, en el «⋯».
- **[—]** `embarque_guardar`, `contenedor_guardar` y `transporte_asignar` sin tope total de unidades.
- **[—]** La actividad de un transporte nombra embarque y contenedor por id.

### Repuestos

- **[8-13a]** Un ítem no dice «fuera de regla» ni quién lo movió; las esperas no cruzan con la fase del vehículo.
- **[8-13b]** Transporte propio de un ítem sin vehículo: falta el formulario (`transporte_guardar(p_repuesto)` existe).
- **[—]** El cliente de un proyecto no se cambia — ¿RPC con versión para `lead_id`?
- **[—]** «Cliente» dice «—» si sólo hay lead; buscar no halla el título del vehículo (`repuestos_proyectos_listar`).
- **[—]** «Compra registrada» no es un paso (¿requisito `repuesto.compra`?).
- **[—]** `repuesto.precio` en «Qué falta» no abre `?pestana=cotizaciones`.

### Artes

- **[—]** En una plantilla de la empresa «Biblioteca» ofrece imágenes personales que `_artes_validar_imagenes()` rechaza.
- **[—]** Las variantes fijas del logo entran cuadradas: `leerLogos()` no trae sus medidas.
- **[—]** El PDF no dibuja sombras ni borde de texto (react-pdf).

### Chat

- **[—]** Miembros de un grupo: `chat_grupo_miembros` sin pantalla.

## Seguridad y dinero

- **[—]** `_gasto_validar` mira `< 0` y acepta `NaN` en la moneda base — el corte de `_pago_validar`.
- **[—]** `pago_registrar_proyecto` no mira la regla `pagos` del flujo del proyecto (`_dinero_regla_activa`).
- **[—]** Un pago sin confirmar de un proyecto cerrado se corrige o elimina — ¿lo congela el cierre?
- **[—]** La policy UPDATE de `repuestos_proyectos` no pide `repuestos.ver` ni mira cerrado o eliminado.
- **[—]** `lead_campo_impacto` lee valores de leads ajenos con «propios» — contar con `_lead_visible_para`.
- **[—]** Anular el último pago no toma los ítems que entran a una fase con `proyecto.pago_cliente` — carrera sin probar.
- **[—]** `cotizacion_evaluar` con la hoja abierta: una tarifa confirmada después cambia el cálculo — comparar la huella.
- **[—]** Un pago confirmado con `confirmado_en` nulo no entra al «Margen del mes» — `check` con relleno.
- **[—]** Gastos y pagos en otra moneda sin `tipo_cambio_id` (`23502` al corregir) — revisar antes de datos reales.
- **[—]** `formula_publicar()` no valida la tarjeta publicada contra la versión nueva.

## Errores conocidos

- **[—]** e2e que no esperan la hidratación caen bajo carga — `data-hidratado`.
- **[—]** Elegir cliente mientras la hoja guarda deja lo anterior (su barra, fuera de `[data-hoja]`).
- **[—]** En una guardada, papelera o reactivar descarta lo tipeado; tras «Deshacer» da PT409 contra uno mismo.
- **[—]** «Dadas de baja» dice «Por ahora el equipo eres tú…» con personas (`cabecera-equipo.tsx`).
- **[—]** `SelectorDeNivel` repite la clave `todos`: la suma y la base ya la trae.
- **[—]** `rbac_eliminar_rol` de un rol en `fases_roles` da el `23503` crudo.
- **[—]** `declaracion_leer` con id inexistente da `55000`, no `P0002`.
- **[—]** `vehiculo_crear` con su fase recién borrada da `23503`, no PT409.
- **[—]** Un enlace tocado justo tras buscar se pierde (`useFiltros` escribe dos veces).
- **[7-5]** La campana sin red pone «Sin conexión…»: una suscripción de fondo no avisa.
- **[—]** Una preferencia de lista no se reintenta si se corta la red.
- **[—]** Sin secciones no sale el aviso de versión (`SinDatosQueVer`).
- **[—]** El `22023` con `hint` de un nodo `valor` sale bajo «Valor nuevo» del ⚙.
- **[—]** Descartar o publicar la fórmula muestra el error crudo si no es PT409.
- **[—]** Pasar a stock no actualiza la cabecera del proyecto.
- **[—]** Tras subir en «Documentos» y cerrar, releer puede perder la nota escrita.
- **[—]** «Actividad reciente» del vehículo escribe el lead por id.
- **[—]** En la ayuda, una tabla ancha deja letras sueltas — ancho mínimo (`tabla-de-la-ayuda.tsx`).
- **[—]** «Nuevo lead»: perdida la respuesta, verificar tarde da «Ya existe… es tuyo» con el propio id y frena «Reintentar».
- **[—]** Intermitentes bajo carga: `agenda:208`, `modales-con-salida:194`, `maquina.test.ts`, `tarjeta-de-la-politica.test`, `edicion-de-la-tabla-en-la-ayuda`, `leads-ficha-*`,
  `repuestos-pago-y-compra-comprobante:90` (también solo: 175,86 y espera 176), `chat-menciones:87`, `cotizaciones-listado` (E2: hidratación), `presupuesto-js` de `/perfil` en `movil`, `cotizar-panel-del-cliente:251`.
- **[—]** El aviso de la noche calla un job cortado.

## Deuda técnica

### Rendimiento y escala

- **[—]** `listas-por-pagina-volumen` cae en leads (59 KB y 6.164 nodos) e inventario (66,5 KB) — aligerar.
- **[—]** Retirar `vehiculo_interesados()` y `lead_telefonos_leer()` (sin uso) y sus sondas.
- **[—]** `origenes_resumen()` cuenta con `count(*)` — `conteoCorto()` o quitar el número.
- **[—]** `contarLeadsHasta` con 5.001 hace `Seq Scan on leads` (≈ 3 s) — bajo 50 ms en `db:medir:volumen`.
- **[4-77]** La policy de `cotizaciones` paga ≈ 200 buffers fijos (`mis_permisos()`) — sin medir la causa.
- **[—]** Las listas del panel del vehículo leen `from('vehiculos')` para «propios» — rutas tipo `vehiculos_inventario()`.
- **[—]** `cotizaciones.vehiculo_id` sin índice para su `on delete set null`.
- **[4-14]** La página profunda del historial de un vehículo muy cotizado ordena — sin assert.
- **[4-65]** La pestaña de una clase de lead ajena recorre la cartera (≈ 400 ms con 80.000).
- **[—]** La baja de 200.000 leads tarda 15 s (ningún update de `cartera` es HOT) — aceptado.
- **[—]** `leerCatalogosDeTransporte` lee 200 de todos los orígenes y descarta `hayMas`.
- **[—]** Cada página de Logística lee el flujo de cada origen (`leerOrigenesDeLaCadena`).
- **[—]** Medir `gastos_listar` y `pagos_listar` con ≈ 50.000 filas.
- **[8-13c]** Índice `(fase_id, fase_desde, id)` en `repuestos_items` si llegan a miles.
- **[—]** La planilla de la fórmula tarda ≈ 2 s con 2.000 filas — `textoVigente()` por lote.
- **[—]** El job de la papelera toma los 50 lotes más viejos: 50 sin purgar frenan a los nuevos.
- **[—]** `vehiculos_papelera_listar()` y `leads_papelera_listar()` sin medir con poco volumen.
- **[—]** `limpieza_avisar()` sin tope de filas revisadas.
- **[—]** «Leads sin seguimiento» de Inicio sin medir con volumen.
- **[4-73]** Presupuestos al borde (`docs/ESTADO.md` › «Al borde») — lo nuevo con `diferido()`.
- **[—]** Vincular un vehículo o cambiar un recordatorio relee todos los bloques del lead.
- **[—]** Sembrar 10 % de privadas en las mediciones de cotizaciones (sin `Seq Scan`, ≤ 50 ms).
- **[—]** `_cotizacion_cadena` devuelve `{"oculta": true}`: delata una privada ajena — saltarla.
- **[—]** `medir-cotizaciones-de-este-vehiculo.sql` sin `analyze` tras sembrar.
- **[—]** Pasan su tope en `main`: `medir-cotizacion-hoja.sql` a veces (38–41 bloques de `formulas`, TOAST), `-hoja-guardada.sql` (16.220 B de 14.230) y `medir-validar-diseno.sql` (+2–4 % en ms).
- **[—]** `medir-vehiculos-inventario-cierre.sql` cae la primera vez tras `-situacion`.
- **[—]** `subasta_usa` tiene 40 ítems, justo el tope (`_diseno_maximo_de_items()`).

### Archivos y funciones sobre el tope

- **[—]** `vehiculos/entities/vitrina.ts` (358) y `leads/entities/oportunidad.ts` (307).
- **[—]** `e2e/leads-ficha-edicion.spec.ts` (329) y `e2e/soporte/cotizar-formula.ts` (332).
- **[—]** `supabase/tests/`: `cotizaciones-visibilidad` 1.968, `cotizacion-hoja` 809 y otros siete.
- **[—]** `scripts/carreras.mjs` 457 y `eslint.config.mjs` 400.
- **[—]** Funciones SQL de más de 80 líneas (`cotizacion_guardar`, `_cotizacion_hoja`…) — al tocarlas.

### Limpieza y código

- **[—]** `useGuardarElUltimo`: si falla uno, no sale el que esperaba.
- **[—]** Artes: `unidadesQueSeMueven()` repite `unidadesDe()`; la variante `'principal'` del logo en tres archivos.
- **[—]** `use-guardar-leyenda.ts` (empresa) sin importadores: quitarlo.
- **[—]** Textos: «con las demás desplegables» y «resumen plegable».
- **[—]** `seccion-del-texto-base.tsx` cita «Texto base»; el término es «Texto base del origen».
- **[—]** `e2e/soporte/presupuestos.ts`: comentarios con historia.
- **[—]** El lienzo de la hoja no dibuja la variante en par (`hojaDeLaVistaPrevia()`).
- **[—]** La rejilla de la hoja (`entities/diseno/*-en-la-rejilla.ts`, `anuncios-*`, `use-arrastre-de-la-hoja.ts`): unirla con la de `shared/`.
- **[—]** En la vista previa de las hermanas «Copiar texto» copia una sola.
- **[—]** `medir-cotizacion-crear.sql` y `-guardar.sql` sin caso en par.
- **[—]** `cotizaciones.moneda_mostrar` y `.plantilla_id` sin uso — quitarlas.
- **[—]** `crear_lead(p_seguimiento, p_recordatorio)` y `tiposDeSeguimiento` del contexto del alta sin uso — quitarlos.
- **[—]** `VAPID_PRIVATE_KEY` y `VAPID_SUBJECT` en `esquemaDelServidor`: son de `esquemaDeLasFunciones`.
- **[—]** Copias a `shared`: `FILAS_POR_PEDIDO`, `valorTipeado`, `diasParaLaPurga`, la subida por hash…
- **[—]** Dos claves de catálogo: `_catalogo_clave()`/`claveDeCatalogo` y `_nombre_de_catalogo()`/`claveDeNombre`.
- **[—]** Dos arrastres dnd-kit (`use-asa-de-fila.ts`, `shared/ui/campos/arrastre/`) — `shared/ui/orden`.
- **[—]** `configuracion-200-capturas.spec.ts` captura sin esperar su `diferido()`.
- **[—]** `ver-comprobante.ts` repetido en repuestos y logística; `XCell` sin `emptyLabel`.
- **[—]** Guardas de áreas en cinco copias; registros de `<Confirmar>`, `<Drawer>` y RPC paginadas partidos.
- **[—]** Repuestos llama `subirPorHash` desde el hook — a `infra/`.
- **[—]** La importación lee «2.125» como 2125 en un `numero` de 3 decimales.
- **[—]** Las ramas `p_repuesto` de logística sólo con filas sembradas; el e2e de compras sin comprobante.
- **[4-95]** El `creado_en` de una revisión es `now()`: «Ir a una fecha» puede errar — `clock_timestamp()`.
- **[4-74]** `schemas/edicion.ts` cuenta `notas` en UTF-16; `cotizar-guardada-guardar.spec.ts` con `waitForTimeout`.
- **[—]** `como-se-ve-el-color.tsx` usa `_color_tinta_de_la_tarjeta()` y la tarjeta `auto` — alinear.
- **[7-3]** El `aplicado_en` de `chat.participar` y `chat.moderar` no nombra sus RPC.
- **[5a-42]** `medir-bajas.sql` cae si `fsync` tarda.
- **[—]** `medir-importacion-volumen.sql` cae si la segunda pasada es más rápida — tope sólo por arriba.
- **[—]** `medir-jobs.sql` usa `now() + 12 h`: de 12:00 a 15:00 de La Paz no mide.
- **[—]** `fase_mover` con `orden` repetido deja la movida detrás.
- **[—]** `scripts/demo/sembrar.mjs` sin repuestos, eventos, tareas ni otras fases.
- **[—]** `bloquear-peligrosos.sh` no ve un agregar escondido — guarda de CI con `dependencias-aprobadas.txt`.
- **[—]** El comentario de `contenido-de-tipos-cambio.tsx` contradice a `docs/UX.md` y al e2e: el Live no conserva el lápiz.

### Flujo

- **[—]** Los arreglos esperan a que termine una tarea (2–4 h) — ¿un carril reservado?
- **[—]** Un término o título repetido en `docs/GLOSARIO.md` — que `mapa.sh --check` falle.
- **[—]** El «Final del log» puede llegar vacío — `actions/jobs/<job>/logs`; `ES_INFRA` sin «address already in use».
- **[—]** `por_arreglar` no se limpia si el PR se integra antes.
- **[—]** `bloquear-esperas.sh` no ve otras esperas (`tasks/<id>.output`, `echo esperando`) y rechaza de más.
- **[—]** Las sesiones editan con heredoc o `sed -i` — que `prompts/tarea.md` pida Edit.
- **[—]** El plan entero va en el prompt — a `estado/<ID>/plan.md`.
- **[—]** Traer el flujo del kit repega las lecciones `(kit)` que ya están.
- **[—]** Probar `AUTOCOMPACT_SESION` en ≈ 200k (300000) y comparar el costo.
- **[—]** Un issue con `Closes #n` de un PR integrado queda omitido — `mergedAt` en `cola-github.sh`.
- **[—]** Los hooks de Bash leen como comando lo citado y los heredocs.
- **[—]** `orquestador.sh` vacía el `TMPDIR` también en una retoma.
- **[—]** `prompts/planificar.md` no prohíbe el e2e completo en local.
- **[—]** Un e2e que pasa al reintentar no avisa — urgente si suma 2 en 24 h.
- **[—]** Una migración que redefine lo que `main` redefinió pasa (`docs/LECCIONES.md` › «Migraciones») — `db:revisar`.
- **[—]** Una migración cambiada tras `db:types` cae en «Base» — `db:types` en el `Stop` hook.
- **[—]** Las sesiones escriben en `/tmp` contra el prompt — que `bloquear-peligrosos.sh` lo rechace.
- **[—]** `limpiar-ramas.mjs` ignora una opción desconocida (`--help` borra de verdad) — que falle con el uso.
- **[—]** Los docs pasan su tope durante la tanda y la poda cae en el cierre — `modo siempre` para el doc que la rama toca.
- **[—]** Una tarea con modal, editor y configuración cuesta US$45–85 — que `plantilla-tarea.md` pida partirla en dos.

### Límites aceptados

- **[—]** Una fase rara del filtro «Fase» recorre el origen.
- **[—]** Una no ganada en una fase de subasta no inicial queda retenida de la limpieza.
- **[—]** Un aviso de limpieza no se repite tras «Conservar»; con `aviso_dias` > 90, dos veces.
- **[—]** Tablero: «Finales» cuenta por cohorte de creación.
- **[—]** `cambiar_fase` acepta `p_fase_esperada` nulo; despublicar no revoca la URL; «Ver como» no acota filas.
- **[—]** `storage-gc`, `apibara` e `importar-csv` fuera de lint; `lead_dormido_meses` sin interfaz.
- **[—]** Restaurar un lead mira sólo su teléfono principal.
- **[—]** «De este vehículo» puede quedar con título y sin filas.

### Storage (`docs/RENDIMIENTO.md` › «Storage»)

- **[—]** `importaciones`: un error repetido reintenta 24 h.
- **[—]** Subir de nuevo un archivo idéntico a un huérfano por borrar reusa el objeto (`subirPorHash` tolera «ya existe»): la fila puede nombrar
  un archivo que ya no está.
- **[—]** Decide la persona: purgar tras un plazo los comprobantes eliminados y lo de ítems de repuestos eliminados.
- **[—]** Bajar topes: `vehiculos`, `repuestos` a 2 MB; `cotizaciones`, `importaciones` a 10; `avatares` a 1 (guarda contra originales). Fotos de
  `comprobantes` a WebP.

## Pulido de interfaz

- **[—]** Al 200 %, «Quitar» del elegido pisa ↗.
- **[—]** Recargado `&extra=nuevo`, dos «atrás» seguidos dejan el modal.
- **[—]** Con «Ver como», lo pegajoso fuera de los listados queda bajo el aviso (no lee `--alto-del-aviso`).
- **[—]** El esqueleto de Aduana, Embarques y Gastos no dibuja la línea de introducción: al llegar, la lista baja una línea.
- **[—]** En el embudo, «Vista y opciones» abierto sobre el esqueleto se cierra solo al llegar el tablero (otro panel).
- **[—]** Acordeón exceptuado en `sin-acordeones.test.ts` (`archivadas.tsx`) — a drawer o modal.
- **[—]** La guarda de acordeones no ve una sección dentro de otra — lo cubre `/revisar`.
- **[—]** «Textos» de artes: los botones de variables empujan el campo y «Guardar».
- **[—]** Barra de artes en sólo lectura a 1024 px corta el motivo.
- **[—]** «Capas» de artes: filas de 36 px y cada una suma al Tab tres paradas.
- **[—]** «?» de artes: los atajos pasan 900 px y abren al fondo.
- **[—]** A 1280 px desborda `/logistica/aduana` y «Revisar qué falta» se corta.
- **[—]** «Los primeros.» de embarques no dice el orden (ETA).
- **[—]** La tarjeta del asistente de IA desborda 74 px a 1440×900.
- **[—]** «Ayuda» por la URL deja el foco en «Elegir mis enlaces».
- **[—]** El desglose del margen sin «Reintentar»; sin `logistica.margen.ver` no dice por qué.
- **[—]** Al 200 % la tarjeta Dinero corta «Pago sin confirmar».
- **[—]** Diagrama del flujo: una caja tapa la etiqueta de una flecha; minimapa sin tokens; con 7 fases corta.
- **[—]** «Subir» y «Bajar» de las fases a la vista y no en el «⋯» — decidir.
- **[—]** «Editado a mano» de una guardada entra tarde y empuja (`pisadas/`).
- **[—]** Ayuda en el celular: la tabla con edición parte el año.
- **[—]** Drawer «Navieras» con dos columnas «Estado» (`columnaDeUso="Estado"`).
- **[—]** Planilla de la fórmula a 1280 px con la tarjeta: C y Ejemplo quedan fuera.
- **[—]** Barra de fórmula en el celular al 200 % tapa la cuadrícula.
- **[—]** El tirador de los bordes (`--color-accent`) casi no se ve.
- **[—]** Hoja: el modal «Avanzado» apila con los 16 rem por pieza.
- **[—]** `<ListaDeCatalogo>` en un drawer elige tabla por la pantalla — `@container`.
- **[—]** En el celular al 200 % el «⋯» de la fase queda sobre la ✕.
- **[—]** Una XCell `mitad` o `tercio` angosta baja sus acciones (88 px).
- **[—]** Celular: cada paso de la puesta en marcha ocupa media pantalla.
- **[—]** La cabecera del resumen de una cotización llena el celular al 200 %.
- **[—]** La imagen grande del resumen puede verse un instante vacía — `img.decode()`.
- **[—]** En el celular «+ Nuevo» tapa «Buscar» — sólo la lupa.
- **[—]** `<Opciones>`: el radio `sr-only` sin `relative` cae bajo otra etiqueta.
- **[—]** Los flotantes de compartir y chat tapan controles al pie en el celular (`data-pie-de-panel`).
- **[—]** El selector de embudo no se cierra al elegir (`cerrarAlElegir`).
- **[—]** «Compartir la cotización» abierto en el texto o el PDF deja el foco en «Ver la imagen».
- **[—]** El motivo de una sub-sección apagada de Configuración ocupa cinco renglones.
- **[—]** «Cotizar» de «Cotizaciones de este vehículo» sin borde (`buttonVariants()` sin `cn()`).
- **[—]** Tras sumar un teléfono el foco va a «Nombre».
- **[—]** De «Nuevo lead» a «Nuevo proyecto» se apilan dos avisos.
- **[—]** Con «Ver como» la franja desplaza la unidad (`--alto-del-detalle`).
- **[—]** Con sólo no ganadas el inventario dice el vacío de primera vez.
- **[—]** «Nueva oportunidad…» del «⋯» no ofrece vehículo.
- **[—]** El aviso de escritorio tapa al 200 % la última fila de una lista.
- **[R7]** Blancos táctiles bajo 44 px (`Tabs`, `Switch`, `Checkbox`…) — vaciar `BLANCOS_CONOCIDOS`.
- **[R7]** R7 sólo es dura en `RUTAS_DE_LAS_FASES_5_A_9` — ampliarla a toda la app.
- **[—]** La barra del vehículo de la hoja desborda al 200 % — `flex-wrap`.
- **[4-47]** La ayuda de una tabla corta en 1.000 filas sin enlace; una congelada sin copia sale con claves.
- **[—]** `LugarDelAjuste` no recuerda la última celda; tras publicar el foco cae al `body`.
- **[—]** «y otros que no puedes ver» de «Transporte» baja la ruta en el celular.
- **[—]** El margen sin gastos dice «Real USD 0,00» — «Sin gastos».
- **[—]** `logistica_bandeja` con «propios» recorre la fase — partir de `_logistica_lo_propio`.
- **[—]** Con más de 10.001 propios la bandeja no dice que `_logistica_lo_propio` cortó.
- **[—]** `/logistica/gastos` abre la unidad en `drawer-de-la-unidad.tsx` — a `/logistica/vehiculo/[id]`.
- **[—]** Al 200 % el pie de Identidad y Ajustes ocupa medio panel.
- **[—]** Las 200 compras con `<AvisoDeTope>` sin camino a lo antiguo.
- **[—]** En un campo privado los avisos cuentan sólo tu cartera (`resumenDeImpacto`).
- **[—]** En escritorio al 200 % el tipo de cambio de la barra no se dibuja.
- **[—]** El `PT409` de un tipo de cambio dice el texto de la base — `conflictoDeValor()`.
- **[—]** Al 200 % la vitrina y el «⋯» tapan la flecha del carrusel.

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
