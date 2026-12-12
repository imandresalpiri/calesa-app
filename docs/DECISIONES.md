# Decisiones

Las decisiones de diseño **vigentes**, por área, con su porqué: lo que una sesión podría deshacer si no lo supiera. Reglas: `.claude/rules/*`;
contrato de cada módulo: su `CLAUDE.md`; trampas: `docs/LECCIONES.md`; fórmula: `docs/COTIZADOR.md`.

**Una decisión nueva**, en su área: `- **Título corto.** Qué se eligió y por qué, en una frase (y lo descartado, si evita reabrirlo).`

## Stack y arquitectura

- **Lo descartado del arranque.** TS 7, Biome, husky y Serwist; boundaries va con la sintaxis v7 (`policies`): la legacy muere en la v8.
- **Sin paquetes nuevos para lo que se resuelve con lo que hay** (gráficas en HTML y SVG, la cookie del portal con `node:crypto`, el barrido AA por CDP). Sólo entra lo de `scripts/orquestador/dependencias-aprobadas.txt`, como último recurso; actualizar o quitar lo decide la persona.
- **Sin directorio de contactos:** navieras es un catálogo plano y los proveedores, texto en gastos.
- **Componer desde `src/app` por ranuras:** un módulo no importa otro para dibujar algo ajeno; la página pasa un `ReactNode` o datos serializables.
- **El motor de campos es de `shared`**; cada módulo conserva su política (`shared` no sabe qué es un lead). En SQL, `_campo_*` no lee tablas.
- **Una regla que vive en SQL y en TS se prueba como espejo:** los mismos casos en Vitest y en `db:probar`; decide la base; cambiar un lado exige el otro.
- **Stack local por variables de entorno** (`.env.carril`), sin un `config.toml` por worktree.

## Base de datos y permisos

- **Las migraciones son la única fuente.** Sin `supabase/schemas/` declarativo: serían dos fuentes y su diff no lleva policies ni grants.
- **Catálogo de permisos fijo, roles libres.** Unión sin herencia, por origen (`NULL` = todos) y alcance; `dueno` nunca pierde `equipo.*` y un permiso nuevo de `equipo` se le otorga en la misma migración. Un test compara el catálogo de `puede()` con la base.
- **«No existe» y «no la ves» dan el mismo error** (P0002, 42501 o PT409 según el área): no se filtra que existe.
- **Escritura directa bajo RLS en tablas que no otorgan permisos** (FAQs, testimonios salvo `consent_*`, guías, categorías, tramos, cajas, preferencias). Con versión, `.eq('actualizado_en', esperado)` y 0 filas relee; sin versión gana la última.
- **Reordenar renumera 0…n−1 y escribe sólo las filas que cambian.** Con todas en 0, intercambiar dos no ordenaría. No es atómico (aceptado); con la lista cortada, mover se apaga con su motivo.
- **La base no guarda secretos para llamar afuera**: dispara con un pase de un uso; las claves viven en Vault o en la función.
- **RLS no esconde claves de un jsonb:** ocultar un dato exige columna más vista o RPC que recorte.
- **Las funciones `sql` que se inlinean van sin `set search_path`**, con su motivo: un `SET` impide inlinear. `storage_refcount()` conserva `execute` para `authenticated` mientras `quitarSiHuerfano()` corra en el navegador.
- **Advisors en cero con una sola lista de motivos** (`advisors-con-motivo.json`, para PGlite y la base real). Único ERROR admitido: `security_definer_view` de `web`. Las RPC de `anon` van fijadas por `md5(prosrc)`.
- **Un nombre que se elige es un catálogo por contexto** (glosario › «Grupo de campos»). Descartados: `<select>` con gestión aparte (no crea al elegir), `<datalist>` normalizado (deja «Motor» y «Motores») y grupos editables dentro del editor.
- **El barrido de cada bucket tiene su rama** (los diez): `not exists` por el índice de su columna, no `storage_refcount()` por objeto. **Toda columna de ruta tiene rescate** (`storage_gc_rescatar()`): el archivo que nombra una fila nueva puede estar ya reclamado.
- **Los diez buckets en cada `reclamar`, con 2 s de presupuesto y el más atrasado primero**: lo que no entró va primero en la siguiente; uno tomado por otra pasada se salta.
- **Una miniatura cuenta sólo si su foto existe** (o es la foto misma), igual en la rama y en el refcount: si no, quedaría para siempre. La foto se busca con `name collate "C"`, el del índice. La de una plantilla de artes cuenta siempre: no es variante de una foto.
- **El CSV de una importación cuenta hasta que vence su detalle** (`_vida_del_detalle_de_importacion()`), aunque la fila siga; una terminada o fallida sin `terminada_en` no vence.
- **Documentos y comprobantes cuentan toda fila, también la eliminada:** siguen por la cola al eliminar o se quedan hasta que la persona decida. Un comprobante reemplazado, sin fila, sí se barre.

## Interfaz (transversal)

- **Una sola vista por lista, elegida en el servidor** por la cookie `ancho` (o el user-agent); cortes 640/768/1024.
- **Paginación por cursor sin «página N»**, con «Volver al principio».
- **La columna pegada lleva sombra sólo mientras hay más a la derecha** (`scroll-state`, sin JS). Descartados: `box-shadow` por celda, un observador y sombra fija.
- **Reintento sólo al volver la conexión**; con red se ofrece «Reintentar»: no se martilla un servidor caído.
- **Un monto o una cifra desconocidos son nulos, nunca 0** («Sin datos»); una tasa nula nunca es «0 %».
- **Foco visible:** un token se corrige hacia la tinta en los dos temas, nunca hacia el fondo.
- **El `h1` de un listado es `sr-only`, en el `page.tsx` fuera del `<Suspense>`**: está también cargando y sin permiso.
- **Barrido de accesibilidad por CDP.** 44 px es regla del proyecto (AA pide 24); los blancos chicos conocidos van con su `max` por ruta.
- **Tonos de las papeleras:** «Enviar a la papelera», `outline`; «Purgar», `destructive` y después de «Restaurar».
- **Avisos con acciones en un lote:** se listan los motivos, sin acciones; tras «Quitar el vínculo» la papelera se **ofrece**.
- **«Nuevo» sin botón en la barra, con `Shift+N`:** cada lista tiene su «Nuevo …»; la barra es para navegar. El modal vive en el marco y cruza claves, no permisos (el layout no carga `permisos.ts`); seguimiento y recordatorio llevan a la **ficha** del lead. Agenda y repuestos lo usan: uno propio duplicaría catálogo, verificación y borrador.
- **La acción rápida es una de las de «Nuevo», no un atajo libre.** Una elegida que se pierde se ignora sin borrarla: el permiso puede volver. Descartado un botón fijo por rol.
- **El menú del perfil es una rejilla de íconos:** «Ver como» abre un submenú (los roles no caben en una baldosa); «Copiar el enlace» va fuera del menú, que se desmonta al cerrarse.
- **«Vista y opciones»: popover desde 768 px, hoja inferior por debajo, sin URL:** es un menú (se perdería «atrás» en Android). Fuera, las listas con menos de tres opciones y «Día | Semana | Mes». Descartados: modal (tapa el cambio) y drawer (pide URL).
- **Configuración: un registro único de secciones y sub-rutas** (`secciones.ts`), que también lee su buscador (`palabras`), no la base.
- **Una sección sin sub-sección índice redirige a la primera que se puede abrir** (cada una pide otro permiso), nunca a la raíz (bucle).
- **Configuración › Leads: «Campos» es sub-ruta aparte** (otro permiso). Un ítem es un modal **hermano** del de la lista (ningún modal abre otro).
- **El menú de Configuración va en toda página (salvo la de un origen); `/configuracion/inicio` dice sólo lo accionable, una línea por origen.** Descartados: pestañas de secciones (desbordan) y sólo migas. Si la integración no se lee, apibara cuenta como activa.
- **El origen como centro de la configuración:** todo lo que depende de un origen vive en su página; no hay secciones Cotización, Flujos, Logística ni Catálogos.
- **Las páginas de ajustes son tarjetas resumen que se editan en un modal** (`shared/ui/tarjetas-de-ajustes`), **una escritura por modal**: dos encadenadas sobre la misma versión chocan. Descartados: bloques plegables y edición en el lugar.
- **La barra de cambios sin guardar** va como hermana con `order-last` si el formulario no cierra la página (`sticky` se pega dentro de su padre) y no frena el «atrás» (parchear el historial rompe la vuelta del foco).
- **Los flotantes publican su lugar y la barra superior su alto; todo lo demás los lee** (`--reserva-flotante-*`, `--alto-de-la-barra`). Excepciones: lo pegado dentro de una caja que se desplaza sola, modales y drawers.
- **La vista previa de la hoja va al costado desde `xl` sólo abierta**: no se abre sola (cuesta, y el e2e corre a 1280 px).
- **PWA.** `id: '/'` igual que `start_url` (cambiarlo reinstala la app); sin aviso de instalar; los atajos del manifest no se filtran por permiso.
- **El menú lateral se pliega a sólo íconos, por persona y sin animar** (reacomodaría la página en cada cuadro); descartados plegar al pasar el puntero y ancho arrastrable. **Desplegado mide 180 px:** al 200 % no crece (los nombres se cortan con su `title`).
- **«Programar próximo contacto» suma un campo y no se pliega**: mostrarlo siempre sugeriría un recordatorio al registrar.
- **El Modo Live oculta la moneda y lo que sus ajustes apagan, nunca el número de lo que se ve.** Lo oculto no se dibuja; el número sin moneda sale de `formatToParts`. Lo copiado o compartido sale completo (va a un cliente).
- **El Modo Live va en una cookie (`modo-live`)**, no sólo en `localStorage`: el servidor no dibuja ni manda lo oculto. El marco pierde la campana y «Ver como» (nombra los roles).
- **Los listados desplazan la página, con la barra pegada (`sticky`) y «Volver arriba»**: una caja con desplazamiento propio quita alto. La cabecera de una tabla ancha se corre con JS: su desplazamiento de costado impide el `sticky` y `animation-timeline` traba las pruebas.

### La página del origen en pestañas planas

- **Siete pestañas planas: Fases · Planilla · Hoja · Tarjeta · Campos · Alta · Categorías**, cada una su sub-ruta; «Alta» sólo con `origenes.gestionar`. Descartadas: una pestaña «Fórmulas» con su lista (dos niveles) y editar a pantalla completa.
- **La página va a todo el ancho**, sin el menú de Configuración: las migas hacen de vuelta. Los datos del origen, en un drawer (`?panel=datos`): se cambian poco.
- **«Para cotizar y mover» se ve en las pestañas, no en una tira** (⚠ en la que falta algo); no mira apibara, que se arregla en Integraciones.
- **Entrar a un origen abre la última pestaña que la persona abrió ahí**; si ya no la abre, la primera que abre; sin ninguna, `fases`.
- **La barra de la fórmula es una sola para Planilla, Hoja y Tarjeta**; cada editor sigue dueño de su estado. «Versiones» vive en la Planilla (en las tres sumaría una lectura a cada una); «Tablas» es un drawer que se lee al abrirlo.

## Equipo

Detalle: ficha de `equipo`; pantallas del Live: `docs/UX.md`.

- **El saludo nunca corta un nombre.** Una primera palabra de más de 12 letras se reconoce contra una lista fija (en el servidor) por el prefijo más largo (un error se corrige en `/perfil`); sin coincidencia, sin nombre. El correo no lo reemplaza.
- **«Visto» en su tabla, no en `visitados`** (la lista corta del buscador): crece por módulo y persona; techo de 20.000 filas en la RPC (el id no se valida contra su tabla).
- **Dónde no se marca «visto»:** notificaciones (su «leída» ya lo es), aduana (su fila es una declaración), Inicio, papeleras, configuración, la fila del embarque (sí sus vehículos), los pendientes de la agenda y la bandeja del día de logística (el borde y el ojo competirían con el color de urgencia).
- **«Visto» se lee como un correo:** sin saber qué se vio no hay marca, nunca una negrita falsa. «Ver como» no registra a nombre del otro.
- **Dominancia sobre la persona.** Bloquear, desbloquear, dar de baja y asignar o quitar roles exigen dominarla (`dueno` domina a todos). `_dominancia_tomar()` va primero, antes que el permiso (42501 por dominancia antes que PT409 por estado): lo de quien llama puede cambiar mientras actúa y candados por fila formarían ciclos (40P01); la baja lo toma compartido. Lo no dominado se ve apagado con motivo; un error nunca habilita.
- **Los avisos de la matriz de Roles viven en un «!», no en línea**, con `?panel=` propio: en el celular `rol` siempre está.
- **«Ver como» y el Modo Live sólo dibujan:** recortan `sesion.permisos`; RLS, RPC y `actionClient` siguen con los reales. Por eso los ajustes del Live no pasan por `/actividad` ni exigen dominar a la persona. Con «Ver como», `/perfil` es de sólo lectura.
- **Ajustes del Live: los del rol principal (`roles[0]`), pisados por los propios.** «Ajustes por persona» pide además «Ver el equipo» (`live_personas()` da nombres y correos); `live.configurar` no es un permiso del equipo.
- **La guarda del Live va en cada `page.tsx` y `route.ts`, no en un layout:** un layout no se redibuja al navegar dentro de su segmento (`scripts/guardas/live-en-las-paginas.test.ts`).
- **Lo que el Live muestra, área por área:** «Sólo nombres» no abre `/leads` (otra lectura grande); papeleras y `empresa`, nunca; tarjeta y compartido dicen «Cliente» según los ajustes; el tablero, sin «Por origen» con algunos orígenes; la paleta busca leads sólo con «Completo», y vehículos y cotizaciones sólo con todos los orígenes (sus RPC no filtran por origen); la barra, tipos de cambio sin moneda ni lápiz.
- **La cámara de la ventana nunca se graba ni se sube**; sus ajustes van en `preferencias_usuario`. Video siempre 16:9: cargar, fallar y mostrar miden lo mismo.
- **La píldora de la cámara es un solo botón** (arrastrar mueve; menos de 4 px, abre) y comparte con la ventana su `x`, `y` en % del espacio libre: abrir y minimizar no la corren. Descartada la esquina en px.
- **Invitación:** si el correo falla se muestra el enlace; «Copiar enlace» genera uno nuevo e invalida el anterior.
- **Auth sin variables de la app.** `/auth/callback` acepta `code` (Google) y `token_hash` (correos); el botón de Google sale sólo si `/auth/v1/settings` lo dice encendido.

## Empresa

- **Monedas se ordena por par de monedas:** el par es lo que se compara (descartado agrupar por tipo). La moneda base se elige sólo en Monedas.
- **Asistente de IA: la llamada vive en el servidor de la app, no en una función edge** (el e2e alcanza un proveedor falso). Cambiar el origen de la dirección borra la clave (si no, quien gestiona la apuntaría a su servidor). El contador informa, no limita. El pedido lleva sólo el nombre del perfil; los últimos 4 de la clave los lee toda persona activa.
- **Variantes del logo: el orden por teclado va en el asa (↑ ↓), no en el `KeyboardSensor` de dnd-kit:** el diálogo de Base UI detiene las flechas antes del documento.
- **El logo del menú lateral llega resuelto en `web.ajustes_acceso()`**: el marco no lee `logos_empresa` en cada pantalla. Quitar la variante elegida vuelve al Principal en la misma RPC.
- **La barra la elige la empresa.** «En la barra» va en `tipo_cambio_guardar()` (una RPC gemela daría PT409 contra el panel). Con 3 a la vista, reactivar otro marcado no se rechaza: la barra corta en 3 y el panel lo dice.
- **Compartir los tipos de cambio sale del servidor**, con la zona, el locale, el logo y la leyenda de la empresa: texto e imagen dicen lo mismo. Se piden al elegir: copiar y compartir son síncronos con el gesto (Safari no escribe el portapapeles tras un `await`). Con el Live queda «1 USD =»: sin él no se sabe qué tipo es.
- **La vigencia de la cotización tiene su RPC** con `cotizaciones.configurar` sin origen: dos permisos no se mezclan en una RPC.
- **Sitio web: `web_ajustes_guardar` reemplaza `redes` y `seo` enteras:** cada tarjeta manda todas las claves. Un legal está «Publicada» o «Sin publicar»: guardar publica, sin borrador ni programación.
- **«Ayuda» del menú lee al abrirse, desde el navegador:** el layout no paga una lectura que casi nadie pide.

## Orígenes

- **«De fábrica», no «de sistema»:** `es_sistema` se dice «De fábrica»; «Sistema» nombra al rol dueño.
- **Los datos clave son del origen.** Los de fábrica los pone un trigger `before insert`, no `origen_crear()`: el seed, los e2e y las pruebas insertan directo. Reactivar un campo no lo vuelve a sumar.
- **Un editor de campos para todo layout** (`<EditorDeCampos>`). Las banderas se editan en el panel, nunca con un interruptor en la lista. La `key` del formulario es el campo y la apertura, no la versión: un cambio ajeno no borra lo escrito.
- **Cada catálogo vive en el área que lo usa; Configuración no tiene Catálogos** (dónde va cada uno: `docs/UX.md`), ni como atajo (dos entradas al mismo editor). Las tablas, en el drawer «Tablas» del origen, con `cotizaciones.configurar` de cada origen que las usa.
- **La lista de orígenes son tarjetas con lo que les falta.** Descartada una tabla compacta: no deja ver las faltas sin ruido.
- **La puesta en marcha es una página por paso, derivada de lo que hay:** la planilla y la tarjeta necesitan el ancho; «Seguir» no guarda ni exige. Descartada una columna `origenes.paso_actual` (se desfasa).

## Vehículos

Qué hace cada pieza: ficha de `vehiculos` y `docs/UX.md`.

- **Una sola situación real, guardada.** La calcula la base (texto con `check`, no enum: bajo RLS un enum no usa el índice); 10 min de desfase son aceptables; lo ambiguo queda «Sin resolver». Fuera del tramo de subasta manda la fase, también sobre el resultado.
- **El resultado vive en la fila** (lo lee el trigger); resolver no mueve la versión: el estado hace de versión.
- **«No ganada» deja de contar** en cadena, bandeja, alertas e inventario, no en el tablero (esconder pagos confirmados sería peor).
- **Los avisos del vehículo al cotizar, en un botón con modal** dentro de la caja fija de la tarjeta: una franja empujaría la hoja. En una guardada, sólo los del recién elegido (no paga esas lecturas al abrir). Refrescar confirma (apibara gasta cuota); «Reintentar», nunca con la cuota agotada.
- **El inventario filtra por «Subasta» y por «Fase», por separado:** una lista «Situación» repetiría «En subasta» y no cabrían las ventanas del cierre. «Cualquiera», no «Todas» (se confunde con «Todas las vivas»).
- **Las ventanas del cierre empiezan ahora y sólo traen vivas**: una que cerró no «cierra hoy» aunque el job vaya atrasado. La semana, de lunes a domingo en la zona de la empresa.
- **«Cierre más próximo» y «Ordenar» van siempre por `vehiculos_inventario()`**: PostgREST no ordena por tramos, y un solo predicado parte exacto a los que cumplen del resto. Un filtro rechazado es un error con «Recarga».
- **Las tarjetas miden lo mismo sólo con CSS**, con la foto arriba (al costado no admite chip, casilla ni «⋯»); descartados alto fijo en rem (falla al 200 %) y medir con JS.
- **El alta exige el permiso de su contexto** (suelta o desde cotizar): límite de flujo, no de seguridad dura. Descartado crear el vehículo al guardar la cotización: la hoja lo necesita elegido antes.
- **El alta y la edición del vehículo: un modal en tarjetas, con acomodo y campo activo por origen**, como los del lead (cada origen tiene otros campos), en una tabla propia con dos versiones, no en `origenes`: no chocan entre sí ni con sus datos. Desde la hoja de cotizar se abre con su panel cerrado y vuelve con el vehículo elegido; sólo ahí «Crear» se apaga sin red.
- **Los enlaces por alta son un tope de interfaz, con versión propia en la fila del alta del origen**: la cuota de apibara se cuida por línea y cortando la cola (429), no en la base. Van en columna propia, no en el acomodo: uno de fábrica no los pierde y no chocan con quien acomoda.
- **Fotos hechas en el navegador**, sin optimizador; Storage se borra por cola con ≥ 24 h. Las de subasta, sin job en segundo plano.
- **Vitrina: una sola definición de lo público** (`interno.vitrina_vehiculos`); despublicar apaga el destacado.
- **Un solo «⋯» del vehículo:** abre con «Ver ficha» sola (enlace real, no `router.push`; en la ficha, «Ver ficha completa») y después «Cotizar vehículo». Sin poder editar, apagadas con el motivo; sin la clave en el origen, ocultas.
- **Los paneles del «⋯» de la lista se leen en el servidor al abrirse**: el bruto de la subasta no cruza y ninguna fila suma hooks ni nodos.
- **«Actualizar los datos» es «Refrescar» con confirmación y las fotos que faltan**; su `<Modal>` es propio porque `<Confirmar>` fija «Cancelar».
- **Los avisos llevan rutas resueltas por `src/app`**; «Ver el proyecto de repuestos» sólo en la ficha: sin otra lectura por página.
- **La zona de una subasta sale del estado del patio**; sin estado, nunca una inventada. Las fechas a mano llevan zona o se rechazan (no dependen de la hora del servidor); apibara manda sobre lo escrito.
- **Los textos dicen «subasta»**; «apibara», sólo donde se configura.
- **Limpieza automática** una vez por día desde las 03:00 locales, con aviso de 3 días; el interruptor apagado lo borra todo.
- **«Cierre subasta» es columna generada**: PostgREST no ordena por expresión; descartados RPC invocadora e índice de expresión.
- **Sin Zod para `p_filtros`**: las condiciones salen de un esquema validado y la base las valida (`inventario.test.ts` las ata).
- **«Relacionados» se lee con una `security definer` que copia el predicado de las policies**: bajo RLS cada fila paga dos `puede_*` sin tope, y la definer cuenta lo oculto sin sus datos. Un lead en limbo cuenta como oculto (sigue frenando vincular).
- **La ficha: izquierda lo que se le muestra a un cliente; derecha sólo ventas**, sin repetir; subasta y costo con los componentes de la lista. La foto (también la de la tarjeta de la lista) abre la ficha completa; el visor sobre ella es la única capa sobre un modal (una lupa, no un segundo nivel). Puja y compra directa se comparan en la tabla. Descartados: tira vertical (no entra al 200 %), pestañas y tres columnas.
- **Aprobar desde la ficha refresca la página:** el «Costo estimado» se lee en el servidor.
- **La lista abre la ficha, sin resumen ni prefetch** (cien pedidos). Descartados: «stretched link» (encerrado por la celda `sticky`) y `<a>` que envuelve el `<tr>`.

## Leads

### Identidad y alta

- **Teléfono enmascarado también al dueño** fuera de su cartera, también en los choques (nombre y enlace sólo de un lead que quien configura ve); el código de país es de la empresa y no se adivina un «+». El número propio nunca se reutiliza.
- **«Extras como el principal» con candado, no índice único**: un índice no abarca dos tablas y los duplicados previos quedan. Apagada, un repetido sólo avisa; restaurar la mira sólo para el principal.
- **Alta rápida:** un `<Modal>` ancho montado que cambia de cuerpo, tarjetas en dos columnas (un drawer no las da). «Lead creado» comparte `?panel=` con el alta y reemplaza su entrada: «atrás» vuelve a donde se estaba.
- **El primer seguimiento se anota en el panel de la ficha**, no en el alta: un solo redactor. Sin `leads.editar` no se anota al crear.
- **El campo que abre activo se resuelve en el navegador** (la persona → la empresa → el teléfono) con `lead_alta_contexto()`: sin otra lectura.
- **Los teléfonos extra del alta entran por `lead_telefono_guardar`** dentro de `crear_lead`: una sola puerta de validación y nada a medias.
- **El acomodo del alta es una rejilla libre por tarjeta, con los controles en flujo dentro**: mover un campo no recalcula lugares. Nulo es el de fábrica calculado con el layout de hoy, nunca congelado. La base valida la forma, no que las claves existan: lo borrado se salta.
- **Arriba y abajo en el acomodo:** las tarjetas, por grupos de filas como la hoja; los controles, en dos sub-rejillas con lo que sobra en medio. La tarjeta guarda dos lados (el suyo y el de sus controles: dos preguntas). Un lado desconocido lo rechazan `validarElAcomodo()` y la base; al leerlo va arriba y el editor lo marca, sin tumbar el alta.
- **En el editor del acomodo no se quita ningún campo** (se apaga en «Campos»); uno apagado sale al guardar y, encendido, vuelve con su grupo. En «Celular» sólo se mueven los controles.
- **El lienzo del acomodo dibuja siempre los teléfonos extra** con ids `muestra-*`: el alta abierta a la vez no pierde el foco.
- **En «Editar lead», «Agregar teléfono» se escribe en su tarjeta, no en un modal** (sería un modal sobre otro), y no es un `<form>`: vive dentro del del lead.
- **La edición no tiene «Otros datos» propio**: `completarElAcomodo()` ya coloca todo campo activo y todo control fijo que el acomodo no nombre.
- **Sin conexión, «Guardar cambios» de la edición se apaga**; lo que ya salió y no llegó se reintenta al volver.

### Campos y visibilidad

- **Edad, ciudad, país, dirección, género y notas son atributos, no columnas**; los tipos `correo` y `documento` nacen «solo la cartera».
- **«La de la empresa» es columna** (`valor_defecto_empresa`); «País» sigue al teléfono mientras esté vacío o lo puso el sistema.
- **El rango se valida sólo en lo que cambia**: un valor igual al guardado no se rechaza; el impacto avisa sin bloquear.
- **El impacto de un campo privado no lee valores ajenos**: presencia en todos; rango y opción sólo en la cartera de quien llama.
- **`leads.configurar` gobierna la configuración**: tope 100; el origen por defecto no se apaga ni elimina; el CSV nunca crea orígenes.

### Escritura y acceso

- **La clase 1 autoriza, bloquea el lead y vuelve a autorizar**; `auditoria-leads.sql` falla si una RPC no está clasificada.
- **`lead_id` en otras tablas se valida por trigger** (`lead_visible_al_escribir`).
- **Seguimientos**: el público lo ve el portal; la actividad registra sin contenido.
- **Recordatorios**: crear exige la cartera; si se pierde el lead, sigue con lead nulo; su `vehiculo_id` se valida sólo al cambiar.
- **Marcas** exigen ver el lead, no la cartera; los tachados se ocultan salvo al buscar.

### Listas, embudos y plantillas

- **El embudo de la ficha se arrastra con mouse y teclado, no con el dedo**: pelearía con el desplazamiento y «Mover a» ya existe. Sin conteos por columna (serían totales).
- **La ficha del lead: lo secundario en modales y en el «⋯»**, éste en la fila del nombre (flotando taparía un nombre largo al 200 %); «Compartir acceso» copia el código (la clave no se conoce después). Descartados: pestañas, tres columnas y «Vehículos» fuera de Relacionados.
- **La pastilla de «Seguimiento» se cuenta aparte** (ids, hasta 99): lo cargado es una ventana que crece y se encoge.
- **La ficha en dos columnas: la página quieta, cada columna por dentro**; el alto lo sabe el marco compartido. Descartadas columnas `sticky`.
- **El trabajo a la izquierda y los datos a la derecha** (3/5 y 2/5): el seguimiento pide ancho. Lo coloca la grilla sin mover el DOM; descartados invertir el DOM y `order` (en el celular los bloques irían antes de saber de quién es la ficha).
- **El kanban de `/leads` (`?vista=embudo`) no se arrastra** («Mover a…»). Las vistas guardadas recuerdan `?vista=` sólo si la persona lo eligió.
- **Las oportunidades de la tarjeta y el nombre del dueño vienen de `leads_de_la_pagina(ids)`, una llamada por página**, no de columnas en `leads_vista` (rehacerla mueve `leads_cartera_vista`). El conteo tiene tope («9+») y cuenta sólo las abiertas de quien mira.
- **La tarjeta mueve su oportunidad en una pista de etapas, sin salir de la lista**: una sola (la del embudo por defecto o la más reciente, de quien mira), con la etapa esperada en vez de versión; bajo 36 rem no se arrastra. Lo demás (otros embudos, «Nueva», «Editar», perder) va a la ficha: ningún modal abre otro.
- **La tarjeta del lead: quién es primero y, a la derecha, cuánto hace del último contacto**, en días de calendario («Hoy», «Ayer»; la línea «Último: …», siempre con número), sin sumar datos ni lecturas. El nombre ya visto sigue semibold (excepción a «Vistos»).
- **La tarjeta no dice el país por nombre**: la tabla de países se pide con `import()` y 100 tarjetas no la pagan; el código va en el número.
- **Los datos principales de la ficha (de fábrica, tipo, origen, país y teléfono) se filtran al leer**; «Ninguno» es una elección. Un campo borrado o apagado se salta, sin rellenar (no se redefinen `lead_campo_eliminar` ni `_guardar`), y el tipo y el origen siguen elegibles pero «Datos» no los repite: van en la franja. El número propio de otra persona lleva su nombre («N.º 12 · Berta»): sin él se leería como de quien mira.
- **Los teléfonos de la ficha son de sólo lectura; se editan al editar el lead**: un solo lugar. «Cambiar el principal» se apaga con algo escrito (mueve la versión).
- **El «⋯» del lead llega a otros módulos con `MARCADOR_DE_LEAD`**, sin un pedido por fila. Descartado navegar a la ficha para editar (pierde la lista).
- **Todo lead nuevo nace con su oportunidad base**: basta `leads.crear`; un adoptado no suma; deshacer una importación ignora la base intacta. La etapa inicial no se quita con bases abiertas.
- **«Nueva oportunidad…» avisa de las que ya tiene** (las que quien mira ve): la persona prefiere no duplicar sin saber. Si no lee, deja «Crear igual».
- **Una oportunidad abierta por lead y embudo, sin índice único parcial**: las duplicadas previas harían caer la migración en la nube. Transferir y guardar etapas no pasan por la guarda (en masa, no crean).
- **El embudo filtrado por lead son lecturas aparte**: `embudo_tablero` no cambia de plan.
- **La búsqueda en un bloque de la ficha pide 2 caracteres y no usa trigramas**: dentro de un lead se recorre lo suyo por su índice (`lead_id` primero) antes del `limit`; un GIN no sirve con menos de 3 ni bajo la RLS. Seguimientos busca por una definidora que pregunta `puede_lead()` una vez. **El término va con `shallow`** (excepción a `ui.md`): un repintado releería la ficha en cada tecla. En Cotizaciones el autor no entra: el cliente es el lead.
- **Anotar o agendar desde la lista sólo por el «⋯»**; al guardar, `router.refresh()` en vez de inventar el dato (la visibilidad la decide la vista). El embudo no relee.
- **El último contacto va en la vista**: una columna por trigger escribiría `leads` en cada seguimiento y no sabría de quien mira. **El listado no se ordena por él**: todos sus caminos van por `creado_en`; para eso están sus filtros, que también ordenan.
- **«Ordenar» son dos lecturas por keyset (los que cumplen y el resto), no un `order by cumple`**: sin índice, ordenaría la tabla entera. El resto es lo contrario de los filtros con sus nulos, sobre la vista, y espera a que termine el recorrido de un campo con tope (si no, uno que cumple saldría bajo el separador). Exportar ignora el modo. «Último seguimiento» es relativo: la vista guardada no envejece.
- **«Míos» y búsqueda por candidatos**: «todos» por la cartera si es corta (≤ 5.000).
- **Embudos personales** (3–12 etapas, ≥ 1 ganada y ≥ 1 perdida); transferir lleva las abiertas al del destino; la baja las cancela.
- **Plantillas: null = la de fábrica**; guardar el texto de fábrica tal cual manda null, para que le llegue un cambio futuro.
- **El mensaje del portal rechaza toda `{…}` desconocida**: una errata no sale literal; decide la base, TS es su espejo.
- **Importar CSV no nombra a nadie**; deshacer: sólo lo intacto, 24 h, quien importó.

## Cotizaciones

Sólo el porqué; el cómo, en `docs/COTIZADOR.md` y las fichas de `cotizaciones` y `src/shared/ui/xcell`.

### Estructura y reglas de base

- **La semilla del cotizador sale de la demo** (`pnpm semilla:cotizador`, sólo lee): sin Storage, con sus ids y su publicada activa como v1. Lo que no valide se arregla en `arreglos.mjs`, nunca aflojando un `validar_*`.
- **Áreas y núcleo:** un área no importa otra y el núcleo no importa áreas (`areas-de-cotizaciones.test.ts`); lo que cruza va por huecos o se compone en `src/app`.
- **Lo que no se ve no viaja.** Grant por columna; las lecturas recortan por nivel sin ser oráculo; un detector sobre `pg_proc` exige registrar toda función que lea contenido. Los niveles sólo estrechan, ver restringido con editar abierto se rechaza y la fórmula sólo viaja con `cotizaciones.configurar`.
- **Buscar: una función aparte, invocadora, una ruta por fuente.** Bajo la RLS el `ilike` sobre `cotizaciones` no usa índice: cada fuente nombra hasta 50 ids (`acotada`) y lee por su índice; el título, por un ayudante definer que sólo nombra lo que quien busca ve. Por autor, las ajenas sólo donde se ve «todos».
- **Título automático o manual.** La base pone el del vehículo al crear y en cada guardado (no se confía en el cliente), sin seguir un renombre; sin vehículo es manual y obligatorio. Es dato de la cotización: quien la ve lo lee aunque no vea el vehículo.
- **Un solo «⋯» de cotización:** lista y orden del núcleo (`accionesDeCotizacion()`); el del listado lo decide el servidor (sin permisos al navegador), el de la guardada lo suma cada área. Un solo «Guardar», por portal desde el cierre de la hoja.
- **Listado:** página de 50 en toda vista (una tarjeta suma ≈ 40 nodos: 100 no caben en el presupuesto); la base admite 100. Nace en tarjetas y agrupada por vehículo.
- **La agrupada pagina por la cabeza de cada grupo, no por `vehiculos.cotizado_en`:** se perderían grupos de vehículos no visibles y la fecha no retrocede con la papelera ni sabe de filtros. Con búsqueda se agrupa la página: en la base duplicaría cada fuente.
- **Con «Ordenar», un vehículo cumple si alguna suya cumple**, no su cabeza sin filtros (dejaría abajo lo que «Filtrar» muestra); conteo y modal, de todas.
- **El grupo se abre en un modal de líneas compactas**, no desplegado (mueve y alarga la lista); sin cliente ni «⋯» por línea.
- **«De este vehículo» es pestaña del resumen, no bloque:** empujaría las pestañas fuera de la vista.
- **La miniatura de la tarjeta de la lista sale del PNG**, nunca de un WebP (doble compresión).

### La fórmula

- **`HOY()` no se admite** (lo decidió la persona; `hoy_no_soportado`). Si hace falta: un nodo `fecha_cotizacion` congelado con la cotización, con paridad.
- **El SI con condición es `elegir`; el `si` de una bandera no cambia:** ampliarlo lo volvería de dos formas con chequeos cruzados en Zod y SQL. Las dos ramas se evalúan siempre: un SI no vuelve opcional un input (para eso, `condicion` y `requerido_si`).
- **BUSCARV sin nodo propio** (compila a `tabla`/`tramo`). Los mensajes del compilador usan el nombre escrito, nunca A1, y se simplifican sólo en TS: los de `validar_formula()` espejan la base.
- **Sin «Sugerido: X» junto a un valor modificado** (basta el anillo y ↺).
- **Publicar nunca pisa el borrador.** El ⚙ y revertir publican la N+1 desde la publicada. Candado por origen, compartido por sus fórmulas (`formulas:` y después `plantillas:`, el orden de las carreras). En las RPC del borrador, la validación (lo caro) va fuera del candado.
- **Varias fórmulas por origen, una activa** (`docs/COTIZADOR.md` › «Fórmulas del origen»):
  - La primera publicada de un origen sin activa la activa: si no, un origen nuevo no se cotizaría.
  - Una copia de otro origen copia la publicada (lo probado) y no los colores (son de la empresa).
  - Un trigger cuelga de la de trabajo lo insertado sin fórmula (semilla, pruebas, carreras y e2e insertan directo); las RPC siempre pasan el id.
  - Activar pide la activa que se vio (la segunda, PT409). Una archivada no se edita ni se desarchiva: se copia.
  - Publicar una tabla publica la N+1 de cada fórmula no archivada que la use.
  - Planilla, Hoja y Tarjeta escriben en la fórmula de su URL: activar otra con el editor abierto no hace saltar lo escrito. Sus acciones no revalidan (pisaría lo que está a medio tipear).
- **La planilla: A1 a la vista, ids guardados.** `nodo.texto` nunca lleva una celda: insertar o mover filas no reescribe texto. Un solo orden, el de `definicion.nodos`: «sólo filas de arriba» es lo que se ve. Eliminar una fila que rompería la tarjeta o la hoja se rechaza. «Publicar…» espera a que no haya cambios sin guardar: publicar algo distinto de lo que se ve es un error de dinero.
- **La planilla a todo el ancho, con la información en un modal;** en el celular y al 200 % se desplaza de costado. Descartados: la columna D junto a Ejemplo (repite la cifra), el costado fijo (quita ancho) y convertir en silencio una celda del asesor en valor fijo.
- **Escribir sin saber la sintaxis:** las operaciones rápidas insertan el texto con lugares por llenar, no un asistente (se aprende mirándolo). La barra va en dos filas fijas y el resultado, con alto reservado: nada salta al escribir.
- **«+ Nuevo color» desde la banda, por un hueco** (`formula` no importa `diseno`) y en `?color=nuevo`: `?panel=` es el de la banda, debajo.
- **El ⚙ espera la publicada que leyó el panel**, nunca la versión que dibuja la hoja. El de la cabecera: parámetros tipados, no un `jsonb` abierto.
- **Los «Decimales» son del nodo y sólo de la vista:** el motor no los lee; sin ellos es «Automático», sin migrar. Se redondea antes de `Intl` (como la base).

### La hoja

- **Las cotizaciones hermanas (la variante en par).** Qué va en par es una regla estática: la hoja no cambia de forma al tipear. La opción la pone la base: un nivel que esconde la variante cotiza igual. Las RPC en par llaman a las de siempre. Se guardan juntas sólo si quien mira puede guardar las dos.
- **Vehículo y lead obligatorios: dos libertades por rol y origen** (`cotizaciones.crear.sin_vehiculo`, `.sin_lead`; se suman, sin deny). «Ver como» nunca afloja. El dueño las tiene sin origen: si no, nadie podría concederlas.
- **El lead de una guardada se cambia al guardar (`p_lead`), no con otra RPC:** un solo camino con versión, intento y revisión. Nulo no lo toca; quitarlo no existe.
- **Pisar un cálculo: lo dice la hoja, no la fórmula** (`docs/COTIZADOR.md` › «Pisar un cálculo»); `sobrescribible` sigue en el contrato, sin migrar. Un pct compartido no se reescribe por la espalda. Aviso en línea, no toast (se pierde). Techo de la hoja: 525 nodos (500 + 5 %); más se recorta.
- **Revisiones:** el diff se compara después de recortar; el cambio de vehículo encabeza la línea (si no, quedaría en «y N más»).
- **Restaurar deshace los `diff` hacia atrás, sin una foto por revisión** (el `{de, a}` alcanza) y escribe por `cotizacion_guardar()`: un solo camino. Lead y vehículo se cambian aparte, no se restauran. `parcial` dice que algo que no ves o no editas quedó distinto, nunca qué: sin él, quien restaura creería que volvió todo.
- **La hoja con el aspecto de V1**, sin un nodo más por celda ni por sección. La XCell es una línea de alto fijo (ni el estado ni las acciones lo cambian); al editar, toda ella es el campo. Descartados: alto en px (la «Letra» grande o el 200 % lo cortaría), la nota siempre en globo (no se ve en el celular), `<label htmlFor>` (no abre la edición), la geometría en clases (crecería por celda), `opacity-50` en la apagada (bajaría de AA) y una caja en el valor (foco y «modificado» son de la celda).
- **La hoja sin el resumen de la derecha:** la cabecera sube a la fila de las barras. Descartados: las barras dentro de la hoja (se remontan con cada `key` y pierden el foco), los controles de la cabecera en `src/app` (dependen del estado de la hoja) y `display: contents` (rompe `@container/hoja`). «Vista previa» va fuera del orden de Tab.
- **Arriba de la hoja, dos filas** (barras y pasos), fuera de la `key` de la hoja. La tarjeta del vehículo baja a su lugar por un portal a un contenedor estable. «Privada» llega por otra ranura: su estado vive en la hoja. «Ver total» es un interruptor: la casilla de `shared` sumaría JS en frío.
- **El total y el paso «Hoja» se explican en un modal.** La ayuda del total es la `descripcion` de la fórmula, sin texto fijo. «Qué suma» lista sólo lo que la hoja dibuja: un concepto sin celda pudo dejarse fuera a propósito (un margen) y el modal se abre frente al cliente. Quién marcó la final sale de la actividad (`actividad.ver`), sin otra lectura.
- **La ayuda de una celda es una lista de bloques.** El texto sólo interpreta saltos y `**negrita**`: nada de HTML ni Markdown de quien configura. La forma sin bloques se lee como bloques: las publicadas no se migran. Descartados un botón por tipo y llevar a la Planilla (deja cambios sin guardar).
- **La ayuda en el Live se recorta en el servidor** (`docs/COTIZADOR.md` › «La ayuda en el Live»): con CSS lo oculto viajaría igual. Una fila se reconoce por sus valores (publicar la tabla reescribe sus ids). El Live es una cookie, no un permiso: quien llama a la RPC sin el bloque recibe lo que su nivel ya lee.
- **Llenar una celda desde la ayuda es tipear** (con «Deshacer»): toda cifra de sus tablas llena la celda dueña; manda la columna con otra celda configurada que se tipea, y si ésa tiene candado, la dueña. Descartado elegir la fila entera (llena varias: el error se nota tarde).
- **El catálogo de tablas se revisa sólo al publicar a mano:** si no, una ayuda que nombra una columna quitada trabaría publicar la tabla. Una tabla que sólo nombra una ayuda se lee viva.
- **Editar la tabla desde la ayuda es publicarla entera, sobre la viva**, sólo en la hoja nueva; si cambió desde que se abrió la hoja, sólo se abre. Descartado guardar cada fila (una N+1 por fila).
- **El editor de la hoja da el ancho al lienzo.** El inspector y «Sin lugar en la hoja» son drawers, nunca dos a la vez, y el lienzo se reajusta al ancho que dejan: ninguna pieza queda debajo.

### Diseño, plantilla y tarjeta

El qué: `docs/COTIZADOR.md` › «El diseño de la hoja» y «Plantilla de tarjeta (PDF)»; pantallas, ficha de `cotizaciones`.

- **La hoja en una rejilla libre.** Posición por sección y por ítem, huecos respetados y nada se corre solo; «Avanzado» es una fila propia. Descartados: intercambiar al soltar (con tamaños distintos habría que empujar), colapsar pieza por pieza (una a 12 columnas pisaría a la vecina), filas vacías que colapsan (perderían el hueco a propósito) y `react-grid-layout` (empuja al soltar).
- **Desde 64 rem de hoja manda lo guardado,** no los 16 rem por pieza: ese corte se mide contra la sección y en una laptop ninguna llega (el costo: una celda de una columna es angosta). Debajo de 64 rem, y en «Avanzado», siguen los 16 rem.
- **Piezas arriba y abajo: una sola rejilla con una pista del medio,** no dos contenedores: no suma nodos y altos, filas vacías y bordes siguen siendo los de una rejilla. Se guarda el lado, no otra fila: mover una pieza no cambia su «Va». Costo aceptado: sin nada que sobre, un espacio de más entre los grupos.
- **La rejilla se convierte al leerla y no se migra,** tampoco la forma 1 de la tarjeta: una publicada es inmutable y una guardada dibuja con la de su `formula_id`. Los editores guardan sólo la forma nueva; los ids de la conversión son deterministas (retoques y editor se apoyan en ellos). La semilla de oficina sigue en forma 1, así la conversión queda sembrada.
- **El total y el vehículo son piezas (`total`, `vehiculo`), no un `lugar` aparte:** se mueven como las demás sin otro editor ni índice.
- **Mover una pieza a otra sección avisa el cambio de nivel en vez de prohibirlo.**
- **El editor de la hoja edita sobre su vista** (los componentes de cotizar, `inert`): se ve como lo verá quien cotiza. El servidor no limita la `definicion` a rótulo y formato: mismo permiso y RPC que la Planilla.
- **El lienzo se escala con CSS `zoom`, no `transform: scale`:** puntero y `getBoundingClientRect` coinciden, que es lo que mide dnd-kit.
- **La plantilla lee la fórmula con lo que mira `validarPlantilla()`**, no con `esquemaDefinicion`: no se rompe con cada cambio de la fórmula.
- **La tarjeta es una cuadrícula declarativa de listas cerradas.** Colores por clave del catálogo o `auto` (que nunca es clave), nunca hex ni texto libre (uno se salta el catálogo; el otro podría nombrar cualquier nodo). Sin subtotales por grupo: serían dinero calculado fuera de la base.
- **El tope real de la cuadrícula son 24 KiB** (el doble de la plantilla real más grande), no las 1.000 celdas; una operación se rechaza sólo si pasa un tope **y crece**. Atajos con Alt y por `code`: Ctrl+letra choca con el navegador y Cmd+letra con el sistema.
- **El texto con datos se guarda en partes, no con marcas:** sin parser en dos lenguajes; normalizado, el tope mide algo real y dos iguales se comparan iguales. Su campo es un `contentEditable` propio (un editor enriquecido pesa decenas de KB), no en el lugar: el del lienzo es texto plano.
- **Condiciones y lista de respaldo son datos cerrados, no expresiones:** la tarjeta no tiene motor. El «si no» es obligatorio: una celda nunca queda indefinida.
- **El color de una sección no pinta su fondo:** la base sólo garantiza el AA de la tinta sobre el fondo derivado, no del texto de la interfaz.
- **El color de una celda pisa el de su grupo sólo en la hoja** (tarjeta y PDF tienen el suyo); «Como su grupo» quita la clave, nunca la copia.
- **La variante del logo de una celda no se valida al publicar:** quitarla en Empresa rompería la publicada; va el Principal con aviso.
- **Un solo modelo de dibujo para HTML, PDF e imagen**, con posiciones absolutas: lo único que entienden igual HTML, react-pdf y satori. Ninguno agranda y la página nunca se desplaza de costado. «Vencida» no va en la tarjeta: es aviso de trabajo.
- **Logo y foto pasan a PNG al dibujar, no al subir:** los ya subidos sirven sin migrar. Un SVG que nombra otro archivo no se dibuja.
- **El asesor de la tarjeta es quien la mira o comparte:** el cliente escribe a quien se la mandó. El teléfono va tal cual (E.164): es lo que abre WhatsApp.
- **El título de la cotización llega por la página, no por `cotizacion_tarjeta`**; los metadatos del PDF no lo llevan: puede nombrar el vehículo.
- **`cotizaciones.moneda_mostrar` y `cotizaciones.plantilla_id` no se usan** y se quitan juntas (`docs/PENDIENTES.md`): no volver a darles uso.
- **PDF e imagen sólo en servidor**, por `import()` desde la composición. Geist de `vercel/geist-font` v1.9.2 (OFL 1.1), una copia en `public/fuentes/geist/`. sha256: zip `15f066d58dcb99fb10014a49913009fdaf41e464cfb8851a44b44e593c95d3d8`; Regular `2c460a7a71063e53491f343d44b382267bc0cf496e31db64865f962af3152e68`; SemiBold `01923aa148e5202ae70a2e11b2ab4dc41b80bcc374aedccc913d47bb2f591c06`; Italic `14b65c2dce6eb81a68bee916fed0e63f6d8526400b364cabf166f58e49c71b14`; SemiBoldItalic `5434c3634179082d63c80a4748df2d4ef2632d69c445cf47f2ef2ac101a582b3`; Medium (artes) `e9099e006d4934cae4a8c7d14a1ca2ea724ee2f69f9bdd5b2ffe715baf5524fc`; Bold (artes) `1c24df313b8ddc9550e060cfe5321c6374997f2892880af303b5ded45fed2582`.
- **La imagen de la tarjeta no se guarda:** sería una por persona y cotización, invalidada con cada cambio de perfil o permiso; la caché del navegador (ETag, 304) evita redibujar. Una incompleta va `no-store`. Se pide a la vista con turno y `eager` (una `lazy` dejaría el turno tomado).
- **En la tarjeta de una cotización (lista y fichas) la imagen comparte**, sin botón ni visor, sólo con la oferta «Compartir» del «⋯» (también en el Live), que la repite: es el camino sin la imagen.
- **La revisión de un retoque guarda cantidades, no textos** (una página llegaría a ≈ 1 MB). «Retocar» se apaga con la hoja sin guardar (PT409 contra uno mismo). «Volver a la plantilla» pregunta en el pie (no modal sobre modal).
- **El editor de la tarjeta: una barra y un panel en cajón con URL** (dos barras y un panel fijo achican el lienzo); el canal del desplazamiento se reserva por CSS, sólo ahí.
- **La muestra del panel es el mismo dibujo, recortado.** Sus dos columnas al 200 % salen del tamaño de letra: el cajón crece con ella y una consulta de contenedor no lo nota.
- **Compartir: las cifras salen del servidor**, de la geometría de la tarjeta de lo guardado, nunca de `valores` sueltos; sin clave propia.
- **Compartir en el navegador:** la imagen copiada está lista en PNG antes del toque (Safari pierde el gesto si espera). Tres vistas en una caja de alto fijo, fuera de la URL. Vista previa del PDF con el motor de artes (`<iframe>` no existe en el celular; pdf.js pesa cientos de KB). Avisos de a uno en un hueco fijo, nunca un toast (tapa el pie y se va).
- **La vista por defecto de compartir la resuelve el servidor, una vez por apertura**, sin otra lectura ni un salto. La de la empresa se escribe por RPC con versión (es de todos); la de la persona es una preferencia.
- **«Actualizar datos del vehículo» es un ícono al pie con el toque en un popover** (consultar gasta cuota). Toda consulta que escribe vuelve a leer, y la siguiente espera la versión que dejó la anterior: si no, «Reintentar» chocaría con un `PT409` propio.

### Tablas de referencia

El qué: `docs/COTIZADOR.md` › «Las tablas congeladas (D5)».

- **Una celda sin tocar no se reaplica:** pasar con Tab no redondea; nunca se publica un número distinto del escrito.
- **Las claves no cambian:** nodos, celdas guardadas y `desde`/`hasta` las nombran literal.
- **«En uso» suma el borrador** (si no, se rompería al publicarse); el mensaje nombra hasta tres usos y «y otras fórmulas», nunca un total.
- **Hasta 100 tablas activas por origen:** el tope de la lista y del catálogo de BUSCARV.
- **El PT409 de columnas y desactivar es el de publicar:** cambiar columnas también firma `publicado_por` y `publicado_en`.
- **Una etiqueta con espacios en los bordes nacida por SQL cuenta como renombrada** (la base la recorta).
- **La actividad de crear guarda `cuantas_columnas`, nunca las columnas** (contenido oculto).

### Final, comprobantes y comentarios

- **Final.** Una `reportada` o `invalida` no ocupa el lugar; crear sobre otra activa da 23505. Marcar no lleva versión esperada (aceptado).
- **El orden de los rechazos no delata:** cartera, después ver el vehículo y recién la ayudante; si no, un 23505 o 23514 diría si hay final, vínculo o preventas.
- **Reportar no mueve la versión.** Tope de 20 adjuntos sin candado: pueden quedar 21 (aceptado).
- **Una final no se edita; se le quita la final:** editarla movería lo que ya cerró el vehículo (el comprobante, la aprobada). Su hoja es de sólo lectura en la app (`seEdita()`), no en `puede_guardar`: comentar, adjuntar y la papelera siguen su permiso.
- **Quitar la final deshace con una anotación en tabla aparte**, no con columnas en `cotizaciones` (pedirían grant, inventario y espejo); lo que no se anotó no se adivina (`sin_anotacion`).
- **Quitar la final no deshace el vínculo ni la marca privada** (pudieron existir antes) y anula el comprobante con el permiso de finales: si no, quedaría vigente sobre una preventa.
- **Completar al marcar no recalcula ni toca el título:** marcar no es guardar. Un vehículo de otro origen es 22023, no 42501: se ve.
- **Lo que se dice antes de confirmar (marcar, quitar, restaurar) sale de RPC que sólo leen**: la app no ve la anotación ni sabe recortar.
- **Las pestañas del resumen piden sólo ver la cotización:** ninguna se esconde. Un comprobante no es un adjunto: va bajo ellos, de sólo lectura. Con alcance «propios» sobre una ajena que la cartera deja editar, se adjunta desde la guardada.

### La cotización aprobada

El qué: `docs/COTIZADOR.md` › «La cotización aprobada» y la ficha del área `aprobada`.

- **Una sola regla de reposición:** dos darían otro resultado según el orden de los eventos.
- **La final es la aprobada:** dos marcas sobre un vehículo confundían el costo estimado. Marcar aprueba sin `cotizaciones.aprobar`: cerrar la venta ya es más.
- **`cotizaciones.aprobar` se concede a quien ya cierra finales**, en su origen.
- **«De este vehículo» tiene su propia lectura:** cambiar el retorno de `cotizaciones_listado()` es `drop` + `create` y rompe infra, `datos`, pruebas y medición.
- **«Compartir…» del vehículo es otro panel (`compartir-vehiculo`), no `compartir` con otro `para`:** `para=<id>` sería una cotización o un vehículo según quien lo lea. Abre el mismo modal en la aprobada o la más reciente visible; sin ninguna, en las fotos y sin PDF.
- **El modo del «Costo estimado» va por una RPC invocadora:** PostgREST no llama `_nombre_del_modo()` en un `select`.
- **Comparar vive en el área `aprobada`** (necesita «Aprobar esta») y alinea por sección del diseño: la etiqueta de un grupo de la fórmula no viaja a quien no configura. La aprobada es la referencia de lo distinto.
- **Las destacadas del lead se leen aparte** (`cotizaciones_destacadas_del_lead()`): sumarlas a `cotizaciones_listado()` cargaría el listado entero. Si fallan, falla la fila: si no, parecería que no hay final.
- **Dónde va la destacada en una ficha lo decide el ancho del bloque, no el de la ventana:** con el texto al 200 % o en una columna angosta va arriba.

### Cotizaciones privadas

El qué: `docs/COTIZADOR.md` › «Cotizaciones privadas».

- **Quien aprueba o marca final la hace pública aunque no la haya creado;** sólo cambiar la marca por sí sola es de quien la creó. La pantalla pregunta antes.
- **Donde una privada ajena frena algo, se sabe que existe y nada más:** el 42501 de siempre, sin número ni monto; en la cadena de versiones, «oculta». El tablero la cuenta (sin ids ni montos).
- **El interruptor vive en la URL** (`?privada=si`): la hoja nueva se remonta al elegir cliente o vehículo. Un pendiente sin el campo se guarda pública. En la guardada, cambiar la marca o aprobar una privada espera a que se guarde lo tipeado. Interruptor y línea del «⋯» viajan con la hoja: diferidos parpadearían.
- **Los niveles de acceso y «Quién crea y quién ve» viven en la matriz de Roles:** otra pantalla partiría una misma decisión. «Quién crea y quién ve» es un modal sobre la matriz, no otro permiso ni una grilla rol × origen (no cabe en el celular).

### Papelera

- **Papelera con permiso propio** (`cotizaciones.papelera.purgar`, global); la policy de lotes tiene una rama por tipo sin `else`: un tipo nuevo no hereda claves.
- **Enviar mira ver antes de tomar la fila y después:** quien no la ve recibe lo de una inexistente y nunca espera el candado.
- **Una cotización de la papelera frena la purga de lo que nombra** (su lead, su vehículo en otro lote): el `set null` cambiaría algo que aún se restaura. A una viva, purgar su lead la deja sin cliente.
- **Quién restaura:** quien envió el lote, entero aunque ya no vea alguna; los demás, con `purgar`. Restaurar es todo o nada; purgar no.
- **La tarjeta de una ficha, de tamaño fijo, también en la ranura:** la ranura de arriba (sin ancho) no se estira a lo ancho del bloque, que hacía crecer la imagen y la tarjeta con la ventana; mide 17 rem como las de la fila y su título va en una línea (el de la lista, dos). El esqueleto copia ese alto.

## Artes

Lo demás, en las fichas de `artes` y de su editor.

- **Los formatos viven en código, y el PDF en puntos.** Sin catálogo por empresa: otra medida es otro arte.
- **Una ruta por hash no mira de quién es el objeto:** las RPC validan la forma de la ruta, no el dueño (rompería la segunda subida del mismo archivo); nombrar el de otro exige su sha256.
- **Usos de una imagen en una tabla puente:** contar leyendo documentos recorrería la tabla; quitar cuenta también las plantillas que no ves.
- **Sin auditoría:** las artes son material de trabajo, no dato del negocio.
- **Una plantilla nace privada.** Hacerla de la empresa es aparte, con «Deshacer»; hacer privada la de otra persona confirma: dejas de verla.
- **«Ver más» por una Server Action:** son de configuración, sin conteo ni medición; «Mías» sale de la sesión.
- **Caja fija y acciones en el «⋯»:** nada salta; botones a la vista no caben al 200 %.

### El editor de artes

- **Konva, no un lienzo a mano:** transformar, capas y PNG son un motor 2D; va diferido.
- **El documento es propio (versión 3), no `stage.toJSON()`:** Konva no serializa imágenes y guardaría sus clases. Uno más nuevo que la app no se abre: «Recarga».
- **Duplicar en otro formato ancla cada capa a su centro y no toca el tamaño del texto:** escalarlo lo achica en cada ida y vuelta. Sólo entre formatos del mismo tipo; la copia es otra plantilla.
- **A pantalla completa, en su grupo de rutas.** Al cambiar de layout la lista no se conserva: volver la repone desde `sessionStorage`.
- **Tres paneles fijos, a lo Figma:** nada cambia el tamaño del lienzo. Descartados: paneles flotantes (saltan) e inspector en barra contextual (no cabe al 200 %).
- **Se guarda con «Guardar» o Ctrl+S, no solo:** un guardado automático pisaría a otra persona sin que nadie lo decida; el borrador sí se anota solo. El nombre no entra al deshacer.
- **El borrador al abrir:** sobre una versión vieja se ofrece con «Recuperarlos» y «Descartar», no un toast.

### El editor de artes con datos

- **Los datos reales los arma `src/app`, no un import:** compartir es `cotizaciones → artes` y lo inverso sería un ciclo. Rutas GET: son lecturas, una Server Action revalidaría.
- **Sin nada elegido, todo es de ejemplo; con un vehículo, todo es real, sin mezclar:** mezclar mostraría un arte que nunca va a salir. La miniatura sólo con ejemplo: la lista no muestra clientes ni precios.
- **Los montos del lienzo van con `formatearMonto`, no con `<Monto>`**: el lienzo es la imagen que se entrega; en el Modo Live, sin moneda.
- **La cotización no tiene «Ninguna»; el lead sí («Ninguno»).** Entra la aprobada o la primera de «De este vehículo». Selects nativos: un menú en el popover sería un segundo nivel.
- **«Vehículo de ejemplo» es un disparador en la barra con su popover** de medidas fijas: a 1024 px entran «Guardar» y el «⋯».
- **Una subasta pasada igual llena su valor**: avisar es de compartir.
- **Dejar la plantilla desde el «⋯» no apila diálogos.** «Reemplazar» confirma y después abre «Nueva plantilla»; la vieja se elimina al crear la nueva, así cancelar no borra nada.

### Las plantillas de arte en PDF

- **El PDF se ve como su lienzo:** una regla de texto y los mismos TTF; lo mide `e2e/artes-pdf-contra-el-lienzo.spec.ts`, cuyo umbral nunca sube de 3 %.
- **react-pdf nunca baja una URL**: no tendría tope y quedaría en la caché del proceso.
- **«Descargar PDF» del editor es un `POST` de lo que se ve**, también sin guardar. Va con moneda también en el Live: un PDF se manda.
- **El PDF de la cotización usa la plantilla de PDF por defecto**; sin una válida, la tarjeta de siempre. La hermana no va (el arte nombra una cotización). Un arte que falla da 500, nunca la tarjeta en silencio.
- **Una página de un PDF lleva hasta 500 líneas de texto**: un documento válido puede pedir cientos de miles de `<Text>`. La que pasa da 422; el lienzo no tiene tope.
- **Los datos de un texto se eligen en un buscador, no en botones:** hay cientos de campos. Dibuja de a 50 (cmdk dibujaría 500 nodos); seis atajos fijos (lo que «más usa la empresa» no se mide). «Texto con datos» agrega la capa al elegir el dato: cancelar no deja un texto vacío.
- **«Textos» es un selector y dos secciones montadas;** la que no se ve va `hidden`: desmontarla perdería su versión y su borrador (`PT409` contra uno mismo).

## Flujos

Firmas, órdenes de validación y pantallas: ficha de `flujos`.

- **Un solo motor de flujos.** Por origen, uno de logística y uno de repuestos, más «Sin vehículo»; tablas hijas con dos FK nullable y CHECK, y una sola `cambiar_fase`.
- **El flujo de repuestos de un origen va en `origen_repuestos_id`:** en `origen_id`, todo lo que une por él sin mirar el ámbito duplicaría filas.
- **Las fases de repuestos de un origen piden `flujos.configurar` ahí, como las de logística;** «Usa repuestos», `origenes.gestionar`; `repuestos.configurar`, sólo «Sin vehículo», los catálogos y el cotizador.
- **Una espera nueva mira el otro flujo de su mismo origen;** «Sin vehículo» no las admite. Las guardadas no se revalidan.
- **Versión por flujo, no por fila:** dos personas en el mismo flujo chocan con PT409 (aceptable). Mover sin cambio también la mueve: una regla sola.
- **Inexistente = PT409 «Recarga», no 42501**; el permiso antes del candado: quien no puede no espera ni hace esperar.
- **Mostrar de más es reversible; esconder, no** (también en la bandeja y con un flujo ilegible): cuentan la papelera y las fases jubiladas.
- **Requisitos:** `formatos: []` se rechaza (nunca se cumpliría), nulo = todos; al editar se revalida sólo el grupo que cambió.
- **`flujo_fuera_de_regla` es muestra, sólo para quien configura** (≤ 1.000 por fase); no se ensancha a `logistica.ver`.
- **Reglas:** los nombres humanos viven en TS; la base da mensajes genéricos.
- **«Revisar» avisa y nunca frena**; una invitación sin aceptar cuenta como persona activa.
- **Copiar las fases**, dentro de un ámbito: `bloqueante` va tal cual (el destino no tiene unidades); la oferta de transporte no se copia y una espera se salta con su motivo.
- **Transiciones:** cambiar el destino es eliminar y crear; vacía, hereda la lista de la fase destino.
- **Un ítem «Perdido» no frena al vehículo** (`_repuesto_ante_espera`).
- **Tipos de documento:** `proposito` no se edita; un vencimiento inválido se rechaza, no se limpia; apagar `visible_portal_permitido` no oculta lo marcado.
- **La posición de una fase es una sola, del flujo, en rem.** Descartados: por persona (cada uno vería otro flujo), en px (cambia con la letra), dagre o elk.
- **El panel del flujo no es modal desde 1024 px**: el diagrama sigue a la vista.
- **El panel de una fase va en tres pestañas, con «Reglas» primero** (lo que más se edita); Identidad y Ajustes son un solo formulario.
- **Arrastrar mueve, no ordena**: acomodar el dibujo no cambia por dónde pasan los vehículos. Crear una salida arrastrando el asa, sí: es lo que se espera de un diagrama.
- **Posiciones en lote con la versión del flujo, todo o nada** (la excepción al lote parcial de `.claude/rules/datos.md`): a medias, el dibujo queda partido.

## Logística

Qué se ve: `docs/UX.md` › «Logística: estados propios»; piezas y RPC: ficha de `logistica`; topes: `docs/RENDIMIENTO.md`.

### La cadena y la unidad

- **Logística siempre en un origen, el último que usaste.** Sin «Todos» ni redirigir; entrar a un vehículo no lo guarda. **La barra la dibuja cada página, no el layout** (no recibe `searchParams`). Además:
  - un flujo ilegible deja el origen con reglas nulas: la base exige regla y permiso;
  - ninguna lista mezcla orígenes, salvo «Buscar en todos los orígenes» de «Dónde está»: buscar una patente sin saber su origen es una tarea real;
  - el transporte de repuestos (sin origen) no sale en Embarques.
- **Tarjetas de alto fijo, no pestañas:** todo de un vistazo a 1440×900 (una pestaña escondería cuatro de cinco). La forma es CSS de contenedor y el alto lo pone `src/app`, que sabe cuánto ocupa el marco. Descartado `useAlMenos` (salta al hidratar).
- **En laptop las tarjetas miden su contenido** (`unidad-en-laptop`: tres columnas desde 60 rem **de la unidad**; en dos no entran a 1366×768). No saltan: cada esqueleto reserva las líneas de su resumen.
- **Resúmenes en el servidor, «Qué falta» en el navegador:** llevarlo al servidor alarga el TTFB sin acortar la tarea de oro.
- **`?hueco=`, `?fase_vista=` e `?historial_*` con `shallow`** (excepción a `ui.md`): un repintado releería los siete resúmenes. En un drawer, `?seccion=` y `?subir=`: `?panel=` cerraría el de afuera.
- **«Qué falta»: renglones fijos y un solo modal** que se aparta ante otra capa: nada salta ni se apila. Sus acciones las resuelve la action de la lectura; descartados `mis_permisos` en el navegador (JS y permisos expuestos) y un contexto desde la página.
- **El botón del renglón dice el destino, no la acción de la salida** (que queda en el modal): «a dónde pasa» se entiende sin conocer el flujo. Una fase final **con** salidas las sigue ofreciendo.
- **«Revisar» antes que «Subir»:** `por_revisar` cuenta lo subido que cumpliría al aprobarse; sin eso, quien sube vería «Subir» otra vez.
- **El historial se filtra por `a_fase_id` y `usuario_id`:** la fase de destino distingue cada cambio; un `tipo` sería migrar datos.
- **«La ganamos» es el mover de siempre:** `vehiculo_subasta_ganada` envuelve `cambiar_fase` en una transacción; `cambiar_fase` no se toca.
- **Mover sin actualización optimista;** `cambiar_fase` toma la unidad `for no key update`.
- **La cadena es una fila de pastillas con su número, no un kanban:** con cientos de miles, una columna con «Ver más» no da un número útil.
- **La cadena es una franja de 3 rem y la bandeja del día es lo grande de Hoy:** lo que hay que hacer hoy manda; dónde está todo es contexto. Demorados y trabados van con ícono (reloj, candado), número y color, y el texto entero en `title` y en el nombre accesible.
- **Hoy junta la cadena y la bandeja del día:** lo pendiente se mira junto a dónde está todo; las mismas lecturas, en paralelo.
- **El número de cada fase es un conteo con tope por índice, no una tabla resumen:** siempre fresco y con el alcance de quien mira; la tabla pondría una fila caliente en cada mover (deadlock) y daría totales exactos.
- **«Propios» parte de la cartera:** `_logistica_lo_propio` va `materialized` antes de unirse; unido a la vez, el planificador recorre `vehiculos` entera.
- **Las lecturas de la cadena son `security definer`:** las policies preguntan por fila; la definer resuelve el alcance una vez por origen.
- **Inexistente, en papelera o sin acceso: un texto y 42501 hint `acceso`**, nunca cadena vacía; quién movió (PT409) sólo tras el acceso.
- **Los jobs de alertas no toman candado:** hacer esperar a quien mueve es peor.
- **«Salen hoy» = `zarpe_el` de hoy** (un solo zarpe: no se detecta uno atrasado).
- **Un demorado de la bandeja del día dice los días en la fase**, no los de la alerta.
- **«Estado» del ítem separa el paso de la cotización:** la fase «Por cotizar» y la cotización al cliente comparten palabras. La cotización sale de sus líneas (aceptada, o el último borrador), no del precio; toda fase final se trata igual: nada en la base distingue «Perdido».
- **Los teléfonos del cliente, por una RPC y no por la RLS de `leads`:** logística llama al cliente sin ver leads. `logistica_cliente_telefonos()` pide la clave en el origen, la unidad visible y el vehículo en logística; si no, `null`, sin decir por qué.
- **La ficha del cliente por trabajo, derivada y por RPC:** `lead_ficha_por_trabajo()` calcula la razón en cada lectura: no se escribe la cartera y el acceso se va solo. Trae el número propio con la regla de la ficha (quien lo creó o `leads.numero_global.ver`). Descartada una policy de lectura en `leads`: abriría el lead en listados, búsqueda y toda RPC invocadora. Ninguna escritura acepta este acceso.
- **«Pedirlo»:** una tarea, sin tipo de aviso nuevo. La base acota las claves que se buscan (`agenda_quienes_reciben`, `CLAVES_QUE_SE_PIDEN`): si no, se averiguaría quién tiene cualquier permiso. Al responsable se le exige recibir tareas, no la clave.

### Documentos

- **Un objeto y N filas** (≤ 100), ids `md5(p_id || ':' || unidad)::uuid` (reintento idempotente); eliminar es suave y no se deshace; mime y bytes de `storage.objects.metadata`, no del cliente. Quien aprueba puede aprobar lo propio (sin cuatro ojos).
- **Subir: el tipo antes que los archivos;** uno por vez, cortando ante un fallo que se repetiría.
- **El PDF, en `<iframe>` y como icono:** descartado `pdfjs-dist` en la app por su peso.
- **La vista previa mide siempre lo mismo (`altoFijo` del `<Modal>`) y el visor absorbe lo que sobra:** el pie existe sólo si hay que revisar y nada reserva alto vacío.

### Gastos y pagos

- **El tipo de cambio lo elige quien carga;** la base guarda valor e id; moneda→base multiplica, base→moneda divide; en moneda base, 22023.
- **Un pago confirmado no se deshace: se anula** (motivo 1–500); ni `service_role` lo edita (triggers). La «venta» del margen = pagos confirmados.
- **Más de dos decimales es error, mirado antes de asignar:** `numeric(18,2)` redondea en silencio. Gasto ≥ 0, pago > 0; prorrateo en partes iguales, 1–200.
- **Un comprobante se lee por la fila que lo nombra:** por la carpeta, quien ve pagos bajaría comprobantes de gastos.
- **Un pago va sin lead:** `trg_lead_visible` rechazaría al asesor sin acceso.
- **Gestionar la aduana y confirmar pagos son globales:** por origen cambiaría el catálogo y la matriz de Roles.

### Transporte, catálogos y aduana

- **Catálogos propios o compartidos.** Un propio **activo** tapa al compartido de su clave (`_catalogo_clave()`: `_tabla_referencia_clave()` confunde «Puerto-Arica» con «Puerto Arica»). Tapar se calcula: lo guardado se rotula, nunca se vacía. Un compartido pide la clave en cada origen que lo usa (también inactivos, salvo los que lo tapan antes y después), con el candado de la tabla antes que la fila. Lo «de otro origen» es 22023; un compartido tapado se acepta. Prorratear sólo ofrece compartidos que nadie tapa.
- **Catálogos sin eliminar, salvo el tipo de documento sin uso;** orden por número, no flechas (dos escrituras sin transacción).
- **Embarque y contenedor son entidades.** Candados embarque → contenedor → unidad → fila. Entrar a uno existente rechaza lo tipeado distinto de lo suyo (no se pisa un ajeno); renombrar a una clave existente se rechaza (no se funden). Por uuid en todas partes. Sin dígito de control ISO 6346.
- **«Mover el contenedor» a la vista:** en el «⋯» le sumaría un toque a la tarea de oro.
- **El estado del embarque se filtra con tope de recorrido:** es calculado, sin índice.
- **«Dónde viaja» se elige o se crea en un modal:** tipear crearía uno con errata. Con embarque, lo suyo es texto: un campo cambiaría de paso a todos sus vehículos.
- **Mover a otro contenedor se confirma en el mismo modal** («Moverlo»): un `<Confirmar>` encima abriría un modal sobre otro.
- **Aduana:** el canal congela la composición; agregar pide la regla `aduana`, quitar no; `pagada` es de todos los vivos, `faltan` de los vistos.
  «Agregar vehículos» es un paso del mismo drawer, no un modal: la declaración sigue a la vista y en el celular no se apilan capas. Sin buscar ofrece sólo
  las fases con aduana (la base no deja agregar otras); al buscar, todo el origen con el motivo en la fila apagada. «Quitar» guarda al instante con «Deshacer».
- **`flujos/pantallas/catalogos-del-flujo.ts` es de cliente:** `pantallas/documentos.ts` trae un Server Component async.

## Repuestos

Qué se ve, en `docs/UX.md`; la base, en la ficha de `repuestos`.

- **Sin INSERT directo de proyectos:** crearía uno de un vehículo que no se ve.
- **El proyecto guarda su flujo al crearse (`flujo_id`):** si su vehículo cambia de origen, va a la papelera o se purga, los ítems siguen en su fase; vale aun sin ver el vehículo.
- **«Usa repuestos» apagado sólo frena crear:** lo abierto sigue entero hasta cerrarse.
- **Un origen por vez (`?origen=`):** con fases distintas no hay tablero común. «Stock» suma el apagado con stock (no se vería); reasignar busca en todos.
- **La vista «Stock» no guarda su vista en la URL:** `?vista=` ya elige Proyectos, Cadena o Stock; «Tabla | Tarjetas» es una preferencia por persona (`repuestos.stock_vista`).
- **Los repuestos de un proyecto, una sola lectura en tabla o tarjetas:** el conmutador no pide nada (`repuestos.items_vista`, por persona; `?vista=` manda si está). La columna «Proveedor» no existe sin `repuestos.costos.ver`: su dato ni se lee.
- **El cliente y el VIN de un stock salen de la base:** `repuestos_stock_listar()` los devuelve ya enmascarados (`cliente_oculto`, VIN sólo con `puede_vehiculo`); el navegador no recibe lo que quien mira no ve.
- **Nada se copia del lead al proyecto:** el teléfono quedaría sin enmascarar y el nombre a la vista de quien no ve el lead.
- **El alta lee `vehiculos_inventario` por origen y une en el navegador:** una RPC propia repetiría RLS e índices.
- **«Vender suelto» no registra precio.** Un total que no cabe en `numeric(18,2)` es error de la línea, no un recorte.
- **`pago_registrar_proyecto` es gemela:** no toca la firma de `pago_registrar`.
- **La cotización se numera con `identity`, con huecos:** no es comprobante.
- **La hoja de una cotización de repuestos es la planilla de la persona:** un bloque por lugar y su TOTAL al pie, nada se mueve (el aviso, en alto reservado; el total, con ancho reservado). «Guardar» va en una barra pegada al pie de la ventana, última del formulario (deja su lugar al llegar al final: no tapa la última fila). «Costo × factor» sólo se ve (se calcula con `decimal.ts` del snapshot y nunca se envía). Descartados: una tarjeta por línea (no se compara de un vistazo), un acordeón para la configuración (una línea y un modal con su URL) y una caja con scroll propio (la página se desplaza, la tabla sólo de lado).
- **Los pasos salen del flujo, no de nombres;** el hito va antes de su fase (lo pide para entrar). Descartado un kanban de ítems (arrastrar prohibido).
- **La hoja nunca se desmonta** (`hidden`): sus filas vivas dan el progreso y lo escrito no se pierde. Se pega sólo la barra de pestañas.
- **El panel del ítem va de arriba abajo, con el estado primero:** lo que se abre a ver es en qué paso va y qué sigue; los datos del pedido se editan en su lugar con las mismas celdas que la tabla (una sola forma de guardar). Lo que no cabe en el grid (qué es, cantidad y moneda, país) va al «⋯» con su modal, no a una sección más. Las tarjetas son una fila de alto fijo debajo, para no bajar siete secciones.
- **El historial del ítem es una línea de tiempo de 5 en el estado, con «Ver todo»:** reutiliza la primera página del hueco «Historial» (su índice) y el hueco entero se abre en su drawer (`?seccion=historial`); ya no es una tarjeta.
- **Ítems en tarjetas, la fila en un drawer de abajo:** a la derecha no tendría el ancho.
- **Filtrar ítems con `shallow` y `replace`** (excepción a `ui.md`): en el navegador sobre ≤ 200 filas; si otra navegación pisa una letra, se acepta.
- **La ayuda de columna va en `title`:** un `Popover` arrastra Base UI en frío y el `popover` nativo falla en Safari.
- **«Abiertos» ordena aun siendo el valor por defecto:** si no, «Ordenar» no haría nada.
- **Sin la fase del vehículo, sin insignia:** «Sin fase» mentiría.
- **La cabecera pone al cliente primero, con su teléfono:** quien trabaja un proyecto llama al cliente; el teléfono sale por el mismo camino y con la misma regla que su ficha (`leads_vista`, o la ficha por trabajo con `repuestos.cliente.ver` y el proyecto abierto), nunca de un `select` a `leads`. Fuera de la cartera sin esa clave, enmascarado; sin acceso, ni enlace ni número. El externo muestra lo que se escribió, porque lo escribió quien lo ve.
- **La cabecera es una tarjeta de alto fijo y su esqueleto la reutiliza:** el mismo marco (`<MarcoDeLaCabecera>`) en ambos, así nada salta al llegar los datos. Cada línea es una (elipsis y `title`); en el celular el aviso del AP dice los días y la fecha entera queda en el `title`.
- **«Vencimiento AP…» vive en el «⋯» de la cabecera, no en un campo de la página:** es un dato que se toca pocas veces; se escribe por RPC con la versión del proyecto y, con el proyecto cerrado, no se ofrece.
- **Tras un pago se repide la página:** las actions de pagos no revalidan.
- **Un archivo por pago y compra:** varios pedirían una tabla.
- **«Agregar ítem» es un formulario corto, no una hoja:** pide lo que hace falta para seguir el pedido (taller, bodega, fecha, N.º de orden y tracking, opcionales) y «Agregar y seguir» conserva sólo lo común de la tanda (no la descripción ni el tracking); el país de origen sale del alta (se completa en el ítem). Sin aviso (taparía un campo en el celular; lo dice el contador) ni precio.
- **«Publicar cambios» de la fórmula de repuestos no usa la barra de cambios sin guardar**: publicar suma una versión.
- **Los datos de la hoja «Pedidos» van en el ítem; el proveedor no:** sale de su compra viva más reciente (un costo, con `repuestos.costos.ver`). El
  Vencimiento AP es del proyecto y se escribe por RPC (versión del proyecto). Taller y Bodega son catálogos sin país fijo: los nombra la empresa.
- **«Viaja con el vehículo» es una RPC propia que vacía lo propio del ítem** (contenedor, embarque, fechas): dos fuentes de la verdad se contradirían.
- **El contenedor propio de un ítem es un dato de repuestos:** lo lee quien ve el ítem; el del vehículo con el que viaja, sólo quien ve el vehículo. La
  oferta (`contenedores_para_el_item`) pide la clave de `transporte_guardar` (`repuestos.editar`), no `logistica.ver`: quien carga la hoja elige el contenedor.
- **Compras y pagos de un proyecto son tablas con su «⋯»** (tarjetas bajo 768 px), no una lista de tarjetas: la planilla de la persona los lee por columnas. El pago de un vehículo, en un panel estrecho, sigue en tarjetas.
- **Un pago anulado no está en la tabla**: la base lo borra con suavidad y guarda el motivo en la actividad, así que la insignia sólo dice «Sin confirmar» o «Confirmado» (quién y cuándo, en su `title`). Mostrar anulados pediría otra lectura.
- **El repuesto de una compra se elige de una lista con buscador filtrada en el navegador**: son los ítems vivos del proyecto (≤ 200) que la página ya leyó; no hay pedido por tecla.
- **La ayuda al cotizar no entra en el snapshot ni en la fórmula:** es referencia; la cifra tocada va a la última celda con foco, como si
  se tipeara (un tramo, a la Logística; una caja, a la Caja si es del snapshot; sin celda, se copia: elegir la línea sería adivinar).
  Tablas propias, no `tablas_referencia` (de `cotizaciones`, atadas a su fórmula); por moneda, como tramos y cajas.

## Agenda

- **`p_datos`: clave presente = cambio, ausente = no toca, nulo = quita**; desconocida, 22023. Orden: `assert_activo()` → fila `for update` → permiso (42501) → `sin_cambios` → versión (PT409) → cambio.
- **La agenda es una libreta: abre en la hoja del día.** Jornada fija con huecos; descartadas la grilla por duración (frágil al 200 %) y la lista continua. Un evento puede empezar en el pasado.
- **Pendientes en plpgsql con `estado = 'pendiente'` literal**: como parámetro de PostgREST, el plan no usa el índice parcial.

## Chat

- **`chat_leer` recibe hasta dónde se leyó**: con `clock_timestamp()` marcaría leído un mensaje ajeno de otra transacción con hora anterior.
- **El widget guarda su estado en local, no en la URL**: abrirlo no cambia la pantalla de atrás. En el celular la burbuja es un enlace a `/chat`.
- **«Ya no existe» sólo a quien lo vería vivo** (`chat_menciones_eliminadas`); a los demás, «no puedes ver»: si no, la mención filtraría que algo ajeno existió.
- **Una mención de la agenda abre su panel en `/chat`** (`?evento|tarea|recordatorio=`), no un drawer propio: un solo panel con sus permisos y su `PT409`.
- **Si copiar el enlace falla, un modal con el enlace seleccionado**, no un error.

## Notificaciones

- **Repetir un aviso borra el abierto anterior y deja uno nuevo**: si no, el antispam se lo traga.
- **«Ya avisado» de la limpieza es tabla propia**: una columna en `vehiculos` movería `actualizado_en`; un `exists` sobre `notificaciones` se pierde al purgar.
- **El cuerpo no lleva fechas formateadas en SQL**; un mes en texto sale de un arreglo fijo, no de `lc_time`.
- **Web Crypto propio, no `web-push`**: no admite `fetch` inyectado. La privada VAPID vive sólo en la función `push`; Next no firma nada.
- **Correo sin reintentos ni idempotencia**, tope 10 s; el error nunca lleva la clave ni el texto del proveedor. El adaptador es `resend-rest.ts`, sin SDK (`NINGUN_SDK_DE_CORREO`).

## Actividad

- **Cada cambio se lee como frase con su antes → después, con los valores ya recortados por la base** (`primer_cambio` de `actividad_listar`). Descartado `actividad_diff` por fila (N+1).
- **El detalle de un cambio se abre en un drawer** (`?cambio=`, `push`: «atrás» lo cierra): la fila no cambia de alto y la lista no se mueve.
- **Los filtros de la actividad son chips arriba, a todo el ancho**, con `<select>` nativo; `<FilterShell>` le quita ancho a la frase.

## Web y portal

### Sitio público

- **Revalidación por cola y job, triggers por sentencia, sin índice único ni `on conflict`**: serializaba las escrituras de vehículos. «Probar» acepta loopback sólo si la base es loopback; lo que resuelve el DNS no se ataja.
- **El editor de guías va a mano sobre Tiptap, sin dependencias nuevas.** Descartados: barra fija (manda el texto) e `iframe` para el video (HTML ajeno desde la base).
- **El `slug` sale del título al crear y después no lo sigue**: renombrar algo publicado no mueve su URL.
- **Publicar una guía pone `publicada_en` un minuto antes**: el reloj de Next no es el de la base.

### Portal del cliente

- **Acceso por RPC con `otorgado_en` como versión.** La clave la genera la base (bcrypt), nunca en claro ni en argumentos (`logging.serverFunctions: false`). Nunca costos, VIN completo ni privados.
- **Sesión de 7 días cortada por `otorgado_en`**; `salir` no revoca: el corte es revocar u otorgar de nuevo. Por acceso, 5 fallos = 15 min de bloqueo; `documentos/[id]` mira la cookie antes que el id.

## Buscador

- **«Mis propias» con consultas estáticas**, no `execute … using` (con el texto planificaba Seq Scan); con > 1.000 coincidencias de título se toman 1.000 cualesquiera.
- **`#n` busca leads y cotizaciones, no vehículos.**
- **Elegir un lead de la cartera pide 20 candidatos y filtra los de la cartera**: con 5, quien ve «todos» no encontraría uno propio tapado por ajenos.

## Tablero

- **Inicio es la bandeja:** sólo los bloques; a `/tablero` se llega por el menú del perfil. Fuera: widgets en Inicio, exportar una gráfica, comparar períodos.
- **La disposición de Inicio se aplica en el navegador y guarda por una action que revalida `/`**: se ve sin red, y el cierre del modal descartaría un `router.refresh()`. Lo de un bloque que el rol ya no deja ver se conserva: «Ver como» no borra nada.
- **Definiciones de Inicio.** «Recordatorios de hoy» incluye los vencidos; «Sin seguimiento» = mi cartera, sin seguimiento y creado hace > 24 h (su enlace va sin `alcance`: «míos»); «Personas sin rol» = activa, sin bloqueo y sin rol (un filtro de `equipo_lista()`, no un estado).
- **La conversión cuenta por la clase del tipo de lead y por `cliente_desde`** (sólo el paso de prospecto a cliente: un alta como cliente no infla la tasa). Puede pasar de 1.
- **Ranking por dueño vigente**: sin dueño o en baja cuenta en el total y no en el ranking.
- **El margen del mes cuenta cada vehículo en el mes de su último pago confirmado vivo**: un mes pasado puede cambiar, no se presenta como cerrado.
- **«Documentos por aprobar» pide sólo `logistica.documentos.aprobar`**: la lectura es la de logística; con la de repuestos saldría vacío.
- **La preferencia guarda `orden` con las ocultas**; una clave que ya no existe se ignora y un widget nuevo cae al final.

## Datos

- **Exportar lee de la tabla bajo la RLS**, no de las RPC de listado (cortan en 100). Un fallo gasta el cupo.
- **Idempotencia de la importación total por `md5(importación:fila)::uuid`** y `procesadas` bajo `for update`; `importar-csv` trabaja ≤ 45 s sin `waitUntil` y el job retoma.

## Pruebas, CI y despliegue

Niveles y e2e afectados: `.claude/rules/e2e.md`; CI: `docs/FLUJO.md`; demo, base remota y clientes: `docs/DESPLIEGUE.md`.

- **Cuentas del e2e en paralelo:** la dueña primero y las demás a la vez; al borrar, ella al final (la base rechaza una asesora sola en empresa vacía).
- **Una medición que siembra lo suyo vacía su tabla dentro de su transacción revertida.**
- **`db:medir` y `db:medir:volumen` fuera del CI** (`FUERA_DE_CI`): un runner de 2 vCPU los vuelve inestables. Entrar pide runner dedicado y 5 corridas a ≤ 10 % de su mediana.
- **La pestaña «Cotizaciones» del proyecto es sólo tarjetas, sin «Tabla | Tarjetas»:** con 50 como tope y pocos datos por cotización una tabla no suma nada y la preferencia pediría una migración. Los repuestos por bloque y quién creó cada una vienen en la misma lectura (embebidos `lineas` y `creador`, nunca una lectura por tarjeta); la aceptada, si no cabe en la página, en una segunda de una fila.
- **`deno check` fuera del CI**: meter las funciones Deno en lint y typecheck pide una dependencia nueva.
- **Una URL vieja como dato en un test de `shared` no es un enlace**: no prueba una redirección y se queda.
- **`verificar.sh` pasa shellcheck a todo `.sh` que la rama toca**, también fuera de los dos globs del CI: si no, nadie lo revisaría.
- **`e2e-afectados --correr` compila una sola vez y con candado** (dos `pnpm test:e2e` compilarían dos veces). Un spec renombrado cuenta como nuevo (el CI lo deja fuera) y uno de la rama entra aunque el tope lo deje fuera.
- **Sólo lo de un texto que se fue se salta `movil`**: el localizador que ya no encuentra su texto cae igual en escritorio. Lo que pasó al «⋯» sigue en los dos: el menú cambia con el ancho.
