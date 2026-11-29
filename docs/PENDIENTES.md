# Pendientes

Lo que falta, para elegir la próxima actualización. Cada entrada: `- **[id]** qué falta — contexto mínimo y salida recomendada`.
Al cerrar una, se borra su línea; lo que aparezca al trabajar se anota en una línea, en su sección.

## Para desplegar (sólo la persona)

- **[—]** Next `16.4.3`: `next build` avisa una vulnerabilidad (`SecurityFatalError`) — subirlo con e2e completo.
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
- **[—]** Ordenar leads por último seguimiento o próximo recordatorio — cursor, ruta, índice y medición.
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
- **[—]** «Cliente» dice «—» si sólo hay lead (`repuestos_proyectos_listar`).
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
- **[—]** `pago_registrar_proyecto` no mira la regla `pagos` del flujo de repuestos (`_dinero_regla_activa`).
- **[—]** Un pago sin confirmar de un proyecto cerrado se corrige o elimina — ¿lo congela el cierre?
- **[—]** La policy UPDATE de `repuestos_proyectos` no pide `repuestos.ver` ni mira cerrado o eliminado.
- **[—]** `lead_campo_impacto` lee valores de leads ajenos con «propios» — contar con `_lead_visible_para`.
- **[—]** Anular el último pago no toma los ítems que entran a una fase con `proyecto.pago_cliente` — carrera sin probar.
- **[—]** `cotizacion_evaluar` con la hoja abierta: una tarifa confirmada después cambia el cálculo — comparar la huella.
- **[—]** Un pago confirmado con `confirmado_en` nulo no entra al «Margen del mes» — `check` con relleno.
- **[—]** Gastos y pagos en otra moneda sin `tipo_cambio_id` (`23502` al corregir) — revisar antes de datos reales.
- **[—]** `formula_publicar()` no valida la tarjeta publicada contra la versión nueva.

## Errores conocidos

- **[—]** e2e que esperan el servidor y no la hidratación caen bajo carga — `data-hidratado`.
- **[—]** Elegir vehículo o cliente mientras la hoja guarda guarda lo de antes (la barra queda fuera de `[data-hoja]`).
- **[—]** En una guardada, papelera o reactivar descarta lo tipeado; tras «Deshacer» da PT409 contra uno mismo.
- **[—]** «Dadas de baja» dice «Por ahora el equipo eres tú…» con personas (`cabecera-equipo.tsx`).
- **[—]** `rbac_eliminar_rol` de un rol en `fases_roles` da el `23503` crudo.
- **[—]** `declaracion_leer` con un id inexistente da `55000`, no `P0002`.
- **[—]** El `23503` de `vehiculo_crear` con su fase borrada a la vez no se traduce a PT409.
- **[7-5]** La campana sin red pone «Sin conexión…»: una suscripción de fondo no avisa.
- **[—]** Guardar una preferencia de lista no se reintenta si la red se corta.
- **[—]** El aviso de versión no sale sin secciones (`SinDatosQueVer`).
- **[—]** Un `22023` con `hint` de un nodo `valor` se pinta bajo «Valor nuevo» del ⚙.
- **[—]** Descartar o publicar la fórmula muestra el mensaje de la base si no es PT409.
- **[—]** La cabecera del proyecto de repuestos no se actualiza tras pasar a stock.
- **[—]** «Actividad reciente» del vehículo escribe el lead por id.
- **[—]** La tabla de la ayuda con muchas columnas deja texto de una letra — ancho mínimo (`tabla-de-la-ayuda.tsx`).
- **[—]** Intermitentes: `agenda:208`, `modales-con-salida:194`, `maquina.test.ts`, `edicion-de-la-tabla-en-la-ayuda`, `leads-ficha-*`, `chat-menciones:87`, `leads-alta`, `cotizaciones-*`.

## Deuda técnica

### Rendimiento y escala

- **[—]** El listado de cotizaciones con 100 filas: 50.003 B sobre 49.500 — medir la imagen o la regla del 5 %.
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
- **[—]** `medir-cotizacion-hoja.sql` cae: lee 38–39 bloques de `formulas` (TOAST).
- **[—]** `subasta_usa` tiene 39 ítems y el tope es 40 (`_diseno_maximo_de_items()`).

### Archivos y funciones sobre el tope

- **[—]** `vehiculos/entities/vitrina.ts` (358) y `leads/entities/oportunidad.ts` (307).
- **[—]** `e2e/leads-ficha-edicion.spec.ts` (329) y `e2e/soporte/cotizar-formula.ts` (332).
- **[—]** `supabase/tests/`: `cotizaciones-visibilidad` 1.968, `cotizacion-hoja` 809 y otros siete.
- **[—]** `scripts/carreras.mjs` 455 y `eslint.config.mjs` 400.
- **[—]** Funciones SQL de más de 80 líneas (`cotizacion_guardar`, `_cotizacion_hoja`…) — al tocarlas.

### Limpieza y código

- **[—]** Artes: `unidadesQueSeMueven()` repite `unidadesDe()`; la variante `'principal'` del logo en tres archivos.
- **[—]** `use-guardar-leyenda.ts` (empresa) sin importadores: quitarlo.
- **[—]** Textos de plegar un modal: «con las demás desplegables» y «resumen plegable».
- **[—]** `seccion-del-texto-base.tsx` cita «Texto base»; el término es «Texto base del origen».
- **[—]** `e2e/soporte/presupuestos.ts`: comentarios con historia.
- **[—]** El lienzo de la hoja no dibuja la variante en par (`hojaDeLaVistaPrevia()`).
- **[—]** En la vista previa de las hermanas «Copiar texto» copia una sola.
- **[—]** `medir-cotizacion-crear.sql` y `-guardar.sql` sin caso en par.
- **[—]** `cotizaciones.moneda_mostrar` y `.plantilla_id` sin uso — quitarlas.
- **[—]** `VAPID_PRIVATE_KEY` y `VAPID_SUBJECT` en `esquemaDelServidor`: son de `esquemaDeLasFunciones`.
- **[—]** Copias a `shared`: `FILAS_POR_PEDIDO`, `MARCAS_DE_GESTORES`, `valorTipeado`, `diasParaLaPurga`, la subida por hash…
- **[—]** Dos claves de catálogo: `_catalogo_clave()`/`claveDeCatalogo` y `_nombre_de_catalogo()`/`claveDeNombre`.
- **[—]** Dos arrastres dnd-kit (`use-asa-de-fila.ts`, `shared/ui/campos/arrastre/`) — `shared/ui/orden`.
- **[—]** `configuracion-200-capturas.spec.ts` captura sin esperar su `diferido()`.
- **[—]** `ver-comprobante.ts` repetido en repuestos y logística; `XCell` sin `emptyLabel`.
- **[—]** Guardas de áreas en cinco copias; registros de `<Confirmar>`, `<Drawer>` y RPC paginadas partidos.
- **[—]** Repuestos llama `subirPorHash` desde el hook — a `infra/`.
- **[—]** `storage_gc_encolar_huerfanos` sin `repuestos` ni `web`.
- **[—]** El CSV de una importación `fallida` no se borra; un error repetido reintenta 24 h.
- **[—]** La importación lee «2.125» como 2125 en un `numero` de 3 decimales.
- **[—]** Las ramas `p_repuesto` de logística sólo con filas sembradas; el e2e de compras sin comprobante.
- **[4-95]** El `creado_en` de una revisión es `now()`: «Ir a una fecha» puede errar — `clock_timestamp()`.
- **[4-74]** `schemas/edicion.ts` cuenta `notas` en UTF-16; `cotizar-guardada-guardar.spec.ts` con `waitForTimeout`.
- **[—]** `como-se-ve-el-color.tsx` usa `_color_tinta_de_la_tarjeta()` y la tarjeta `auto` — alinear.
- **[7-3]** El `aplicado_en` de `chat.participar` y `chat.moderar` no nombra sus RPC.
- **[5a-42]** `medir-bajas.sql` cae si el disco tarda en `fsync` — juzgar con la ventana sana.
- **[—]** `medir-importacion-volumen.sql` cae si la segunda pasada es más rápida — tope sólo por arriba.
- **[—]** `medir-jobs.sql` usa `now() + 12 h`: de 12:00 a 15:00 de La Paz no mide.
- **[—]** `fase_mover` con `orden` repetido deja la movida detrás.
- **[—]** `scripts/demo/sembrar.mjs` sin repuestos, eventos, tareas ni otras fases.
- **[—]** `bloquear-peligrosos.sh` no ve un agregar escondido — guarda de CI con `dependencias-aprobadas.txt`.

### Flujo

- **[—]** `sin-sesion.sh` une sólo `docs/*.md`: sumar fichas y `.claude/rules/*.md`; en `presupuestos.ts`, el tope mayor.
- **[—]** Los arreglos esperan a que termine una tarea (2–4 h) — ¿un carril reservado?
- **[—]** Un término o título repetido en `docs/GLOSARIO.md` — que `mapa.sh --check` falle.
- **[—]** El «Final del log» puede llegar vacío — `actions/jobs/<job>/logs`; `ES_INFRA` sin «address already in use».
- **[—]** Vitest corta a 5 s en local y 15 s en CI — 15 s en local o reintentar los caídos.
- **[—]** `verificar.sh` no corre `shellcheck` cuando la rama toca un `.sh`.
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
- **[—]** La ficha de `empresa` y el comentario de `contenido-de-tipos-cambio.tsx` dicen que con el Modo Live el popover de la barra conserva el lápiz; `e2e/tipos-de-cambio-en-la-barra.spec.ts` y `docs/DECISIONES.md` › «Lo que el Live muestra» exigen que no: alinear la ficha y el comentario.
- **[—]** Editor de artes: `unidadesQueSeMueven()` (`entities/editor/inspector.ts`) repite `unidadesDe()` de `acciones-de-capas.ts`, y la variante
  `'principal'` del logo está escrita en `medios.ts`, `fuente-de-la-capa.ts` y `capas-en-la-lista.ts` — una sola de cada una.
- **[—]** `src/modules/empresa/features/tipos-cambio/hooks/use-guardar-leyenda.ts` no lo importa nadie: quitarlo.
- **[—]** Un texto y un comentario hablan de plegar lo que es un modal: «con las demás desplegables» en `cotizaciones/features/listado/components/opciones-del-listado.tsx` (el grupo abre un modal) y «resumen plegable» en el comentario de `quien-crea-y-quien-ve.tsx` (es un modal).
- **[—]** `artes/features/textos/components/seccion-del-texto-base.tsx` enlaza `docs/GLOSARIO.md › «Texto base»`, y el término es «Texto base del origen».
- **[—]** Los comentarios de `e2e/soporte/presupuestos.ts` cuentan la historia de cada tope (números de tarea, medidas viejas): que digan el tope y lo que pesa hoy, como `docs/RENDIMIENTO.md`.
- **[—]** El lienzo de la hoja (la pestaña Hoja del origen) no dibuja la variante en par (`hojaDeLaVistaPrevia()` no trae `par`); la planilla de la fórmula sí la dice («Se cotiza en par» en «Tipo de celda › Variante»).
  En la rejilla libre pesa más: la hoja en par parte cada celda en dos columnas angostas y su sección suele quedar bajo el corte (apilada en orden de
  lectura), y quien acomoda las piezas en el lienzo no lo ve.
- **[—]** En la vista previa de las hermanas, «Copiar texto» copia sólo el de la tarjeta de la cotización abierta (no une los dos).
- **[—]** `medir-cotizacion-crear.sql` y `medir-cotizacion-guardar.sql` no tienen un caso en par: crear y guardar en par llaman dos veces a lo que ya miden.
- **[4-45]** `cotizaciones.moneda_mostrar` y `cotizaciones.plantilla_id` no tienen uso real (`moneda_mostrar` sólo viaja por `cotizaciones_listado()`) — migración que la recree sin ellas, con su medición y `db:types`.
- **[—]** `VAPID_PRIVATE_KEY` y `VAPID_SUBJECT` están en `esquemaDelServidor` (`src/shared/config/esquemas.ts`) y en `.env.example`, pero sólo los lee la función `push` — dejarlos sólo en `esquemaDeLasFunciones`.
- **[—]** Copias que deberían subir al núcleo o a `shared`: el esquema de la nota de publicar, `FILAS_POR_PEDIDO`, `MARCAS_DE_GESTORES`, `valorTipeado`, `diasParaLaPurga`/`textoDePurga`, las lecturas de tonos, `normalizar` de la XCell y la subida por hash a bucket privado.
- **[—]** Dos claves para «el mismo nombre de catálogo»: `_catalogo_clave()` ↔ `claveDeCatalogo` (`shared/lib/catalogos`: logística y tipos de documento, tabla
  ASCII de tildes) y `_nombre_de_catalogo()` ↔ `claveDeNombre` (`shared/lib/catalogo`: grupos de campos y categorías, `unaccent`) — unificar en una
  sola función y una sola carpeta; cambia qué nombres choca cada índice único, así que va con su migración y sus pruebas.
- **[—]** Dos arrastres con dnd-kit que se parecen: el de las filas del lienzo de la tarjeta (`cotizaciones/features/plantilla/hooks/use-asa-de-fila.ts`) y `shared/ui/campos/arrastre/` — unificarlos en un `shared/ui/orden` (asa, sensores, anuncios en español, coordenadas por contenedor).
- **[—]** `e2e/configuracion-200-capturas.spec.ts` captura un panel por la URL apenas se ve el diálogo, sin esperar lo que trae su `diferido()`: «Datos del origen» y «Columnas de…» salen vacíos en la hoja — esperar un texto del cuerpo antes de `capturar()`.
- **[—]** «Ver comprobante» duplicado en repuestos y logística (`ver-comprobante.ts` y `useComprobante.ver`); `XCell` no tiene `emptyLabel`.
- **[—]** Las guardas de áreas (`areas-de-cotizaciones`, `-flujos`, `-logistica`, `areas-b/areas-de-web`, `areas-c/areas-de-repuestos`) son cinco copias de la misma lógica, y los registros de `<Confirmar>`, `<Drawer>` y RPC paginadas están partidos en `areas-b/`, `areas-c/`, `*-formula.ts` y `*-papelera.ts` — unificar en una guarda parametrizada y un registro por módulo.
- **[—]** Repuestos sube imágenes con `subirPorHash` desde el hook — debería ir a `infra/items/imagenes.client.ts`.
- **[—]** Huérfanos de Storage: `storage_gc_encolar_huerfanos` sólo se corre sobre `vehiculos`, `cotizaciones` y `artes`; quedan los de `repuestos` (subidas cuyo registro falló) y los de `web` (imágenes de guías y fotos de testimonios subidas y nunca guardadas).
- **[—]** El CSV de una importación que el job deja `fallida` tras 24 h sin avance no se borra (ni el objeto de un borrado fallido en el navegador), y un error que se repite reintenta cada 2 min esas 24 h.
- **[—]** La importación total lee «2.125» como 2125: un campo `numero` con 3 decimales y parte entera ≤ 3 dígitos escrito con punto no vuelve igual.
- **[—]** Las ramas `p_repuesto` de las RPC de logística sólo se prueban con filas sembradas por SQL (ninguna pantalla las usa); el e2e de compras no sube un comprobante.
- **[4-95]** El `creado_en` de una revisión es el `now()` de su transacción: «Ir a una fecha» puede dejar del lado equivocado una revisión de esa ventana — `clock_timestamp()` o saltar por `(creado_en, id)`, si alguna vez se ve.
- **[4-74]** `schemas/edicion.ts` acota `notas` con `.max(2000)`, que cuenta unidades UTF-16 mientras la base cuenta caracteres (un emoji cerca del tope da distinto); `cotizar-guardada-guardar.spec.ts` usa `waitForTimeout(600)`.
- **[—]** La muestra de la tarjeta del modal de colores (`como-se-ve-el-color.tsx`) usa la tinta de `_color_tinta_de_la_tarjeta()` y la tarjeta de la cotización, `auto` (#1b2130 o blanco) — alinearla y retirar `_color_tinta_de_la_tarjeta()` si queda sin uso.
- **[7-3]** El `aplicado_en` de `chat.participar` y `chat.moderar` en el catálogo dice «policy …» y no nombra las RPC que los exigen — dato de catálogo en una migración nueva.
- **[5a-42]** `medir-bajas.sql` falla sin regresión cuando el disco tarda en `fsync` (topes de tiempo) — juzgar el trabajo (40 lotes, ≤ 16 M buffers) y los tiempos sólo con la ventana sana (`pg_stat_checkpointer`, `/proc/pressure/io`).
- **[5a-43]** `medir-importacion-volumen.sql` falla si la segunda pasada es más rápida (banda 0,8–1,2) — tope de razón sólo por arriba y el mismo trabajo por fila en las dos pasadas.
- **[—]** `supabase/tests/medir-jobs.sql` corre la limpieza con `now() + 12 h`: entre las 12:00 y las 15:00 de La Paz no mide nada.
- **[—]** `fase_mover` con `orden` repetido previo y ancla compartida deja la movida detrás de la otra fase — desempatar si molesta.
- **[—]** `scripts/demo/sembrar.mjs` no siembra proyectos de repuestos, eventos ni tareas de la agenda, ni vehículos fuera de la primera fase del flujo: la demo muestra esas pantallas vacías.
- **[—]** `bloquear-peligrosos.sh` lee el texto del comando: un agregar que no aparece en él (dentro de `bash guion.sh`, armado con `printf`/`base64`, un `.npmrc` o un `package.json` escritos con Write) no se mira — una guarda de CI que exija que toda dependencia nueva de `package.json` esté en `scripts/orquestador/dependencias-aprobadas.txt` y que el PR que suma a la lista lleve «Dependencias nuevas».

### Flujo

- **[—]** `scripts/docs-pesos.test.ts` › «avisa sin fallar un doc grande…» corre tres veces `mapa.sh --check` sobre el repo real: 38 s sola, y en `pnpm test` completo pasa sus 60 s — que use un `mapa.sh` reducido o el chequeo de pesos solo.
- **[—]** El orquestador une sin sesión sólo los choques en `docs/*.md`: sumar las fichas `src/modules/*/CLAUDE.md` y `.claude/rules/*.md`, que son la mayoría de los choques y abren sesión sólo por eso; en `e2e/soporte/presupuestos.ts` y `docs/RENDIMIENTO.md`, dos subidas del mismo tope se unen quedándose con el mayor (`scripts/orquestador/sin-sesion.sh`).
- **[—]** Los arreglos van primero al soltarse un carril, pero esperan a que termine una sesión de tarea (2–4 h) — sin salida clara (¿reservar un carril si hay un PR por arreglar?).
- **[—]** Ninguna guarda ve un término repetido en `docs/GLOSARIO.md` (un bloque duplicado entra a `main`): que `mapa.sh --check` falle con un término o un título repetido en un doc.
- **[—]** El «Final del log» del job caído puede llegar vacío al prompt de arreglo (`gh run view --log-failed` no devuelve nada mientras la corrida sigue, y los jobs que no son e2e se mandan antes): pedirlo por la API de jobs (`actions/jobs/<job>/logs`) con las anotaciones del check-run. Y `ES_INFRA` (`scripts/orquestador/sin-sesion.sh`) no reconoce un puerto ocupado del runner («address already in use», «un puerto de la pila estaba ocupado»): abre una sesión que sólo puede relanzar con un commit vacío.
- **[—]** `vitest.config.mts` corta un test a los 5 s en local y a los 15 s en CI: con la máquina cargada (varias sesiones, o `pnpm test` junto a `db:probar`) da timeouts que obligan a repetir `verificar.sh`, sobre todo `logistica/entities/dinero/reparto.test.ts` («para cualquier monto…», ~2700 casos) — 15 s también en local, menos casos o un `timeout` propio en ese test, o que `verificar.sh` reintente una vez sólo los archivos caídos.
- **[—]** `verificar.sh` no corre `shellcheck`, que el Nivel 1 del CI sí corre sobre `*.sh`: correrlo, o fallar si falta, cuando la rama toca un `.sh`.
- **[—]** El estado `por_arreglar` no se limpia si el PR se integra antes de que arranque el arreglo: puede lanzarse un arreglo sobre un PR ya integrado.
- **[—]** El hook de esperas (`.claude/hooks/bloquear-esperas.sh`) no ve otras formas de esperar: leer `tasks/<id>.output` antes de su aviso, `ScheduleWakeup` sin nada que esperar, `echo esperando` de relleno y el mismo bucle relanzado con `run_in_background` tras el rechazo, también un `until grep FIN …; sleep` en segundo plano sobre el log propio (una sesión lanzó 16, con avisos duplicados). Y rechaza de más: el `for … sleep` dentro del heredoc de un guion python.
- **[—]** Las sesiones editan casi siempre con un heredoc de python o `sed -i` en vez de Edit, así que el lint por archivo del hook `PostToolUse` casi no corre y el error llega recién en el `Stop` (`verificar-al-terminar.sh`): que el prompt de la tarea (`scripts/orquestador/prompts/tarea.md`) pida Edit.
- **[—]** El plan entero (35–61 KB) va dentro del prompt de la tarea y se relee tras cada compactación: dejarlo en `estado/<ID>/plan.md` y que el prompt lo nombre.
- **[—]** Traer el flujo del kit vuelve a pegar las lecciones `(kit)` que el proyecto ya tiene, en otra sección y con «(calesa-app, PR #n)»: el traer del kit omite las que ya están en `docs/LECCIONES.md`.
- **[—]** Probar `AUTOCOMPACT_SESION` en ≈ 200k (hoy 300000) para las sesiones de tarea: la lectura de caché es la mayor parte del costo — comparar el costo por tarea en el cierre siguiente.

- **[—]** Un issue con `Closes #n` de su propio PR integrado se toma por «cerrado a mano sin integrarse» y la tarea queda omitida: antes de omitir, mirar `mergedAt` del PR de la rama (`scripts/orquestador/cola-github.sh`), con su caso en las pruebas de la cola.
- **[—]** Los hooks de Bash (`bloquear-secretos.sh`, `bloquear-peligrosos.sh`) leen como comando lo que va entre comillas o en un heredoc: un `env)` o un `playwright test` dentro del patrón de un `grep`, un `declare` de plpgsql en un heredoc SQL, un `until … sleep` en un texto. Ignorar lo citado y el cuerpo de los heredocs, con casos en sus pruebas.
- **[—]** El orquestador vacía el `TMPDIR` de la tarea en cada corrida (`orquestador.sh`, `rm -rf "$TMPDIR"`), también en una retoma, que pierde los informes de la sesión cortada: vaciarlo sólo al lanzar la primera sesión de tarea.
- **[—]** El plan puede pedir el e2e completo en local contra el prompt de la tarea, que lo deja al CI: que `prompts/planificar.md` lo prohíba.
- **[—]** Un e2e que pasa sólo al reintentar en el CI no avisa a nadie hasta que cae en `main` y abre la urgente: juntar los avisos «pasó al reintentar» de las corridas y abrir la urgente cuando un spec suma 2 en 24 h.
- **[—]** Una migración de la rama que redefine una función que `main` redefinió después de la base del merge la pisa sin conflicto de texto: que `pnpm db:revisar` lo detecte (hoy es sólo una lección, `docs/LECCIONES.md` › «Migraciones»).
- **[—]** Una migración cambiada después del último `db:types` cae recién en «Base» del CI: que el `Stop` hook corra `db:types` y compare cuando la rama tocó `supabase/`.

### Límites aceptados

- **[—]** Una fase rara del filtro «Fase» recorre el origen.
- **[—]** Una no ganada en una fase de subasta no inicial queda retenida de la limpieza.
- **[—]** Un aviso de limpieza no se repite tras «Conservar»; con `aviso_dias` > 90, dos veces.
- **[—]** Tablero: «Finales» cuenta por cohorte de creación.
- **[—]** `cambiar_fase` acepta `p_fase_esperada` nulo; despublicar no revoca la URL; «Ver como» no acota filas.
- **[—]** `storage-gc`, `apibara` e `importar-csv` fuera de lint; `lead_dormido_meses` sin interfaz.
- **[—]** Restaurar un lead mira sólo su teléfono principal.
- **[—]** «De este vehículo» puede quedar con título y sin filas.

## Pulido de interfaz

- **[—]** Acordeones exceptuados en `sin-acordeones.test.ts` (`franja-de-revisar.tsx`, `archivadas.tsx`) — a drawer o modal.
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
- **[—]** Drawer «Navieras» con dos columnas «Estado» (`columnaDeUso="Estado"`).
- **[—]** Planilla de la fórmula a 1280 px con la tarjeta: C y Ejemplo quedan fuera.
- **[—]** Barra de fórmula en el celular al 200 % tapa la cuadrícula.
- **[—]** Editor de la hoja: el «+» no se achica con el lienzo.
- **[—]** `<ListaDeCatalogo>` en un drawer elige tabla por la pantalla — `@container`.
- **[—]** En el celular al 200 % el «⋯» de la fase queda sobre la ✕.
- **[—]** Una XCell `mitad` o `tercio` angosta baja sus acciones (88 px).
- **[—]** En el celular cada paso de la puesta en marcha ocupa media pantalla.
- **[—]** La cabecera del resumen de una cotización llena el celular al 200 %.
- **[—]** La imagen grande del resumen puede verse un instante vacía — `img.decode()`.
- **[—]** En el celular «+ Nuevo» tapa «Buscar» — sólo la lupa.
- **[—]** `<Opciones>`: el radio `sr-only` sin `relative` cae bajo otra etiqueta.
- **[—]** Los flotantes de compartir y chat tapan controles al pie en el celular (`data-pie-de-panel`).
- **[—]** El selector de embudo no se cierra al elegir (`cerrarAlElegir`).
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
- **[—]** «Qué falta» deja un hueco arriba del primer destino.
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

- @types/node 20.19.43 → 26.6.6 (decisión de la persona)
- @vitejs/plugin-react 5.2.0 → 6.3.0 (decisión de la persona)
- @xyflow/react 12.12.1 → 13.0.1 (decisión de la persona)
- cn 0.4.0 → 0.5.2 (decisión de la persona)
- jsdom 30.1.3 → 31.0.1 (decisión de la persona)
- supabase 2.122.1 → 3.2.0 (decisión de la persona)
- typescript 6.0.3 → 7.0.2 (decisión de la persona)
- vitest 4.1.12 → 5.1.0 (decisión de la persona)
- web-push 3.6.7 → 4.0.0 (decisión de la persona)

## Fuera de alcance

- Multiidioma, offline real, directorio de contactos, API de WhatsApp/Meta, multi-empresa y la web pública (repo aparte, esquema `web`).
- «Visto» en agenda e Inicio; exportar fuera de CSV; importar seguimientos, repuestos o cotizaciones; deshacer una importación.
- Cambiar los permisos, la matriz de Roles o los embudos; métricas sin `tablero.metricas.ver`; la cola desde el tablero; lectores de pantalla.

Lo que se vuelva necesario se discute y se agrega explícitamente; no se cuela en otro trabajo.
