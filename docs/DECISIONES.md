# Decisiones

Las decisiones de diseño **vigentes**, por área: lo que una sesión podría deshacer o reabrir si no lo supiera, con su porqué. No es un
registro: si una decisión cambia, se edita o se quita su viñeta (la historia está en git). Las reglas de construcción están en
`.claude/rules/*`; el contrato de cada módulo, en su `CLAUDE.md`; las trampas, en `docs/LECCIONES.md`; la fórmula, en `docs/COTIZADOR.md`.

**Una decisión nueva** va en su área, en una viñeta: `- **Título corto.** Qué se eligió y por qué, en una frase (y lo descartado, si evita reabrirlo).`

## Stack y arquitectura

- **Lo descartado del arranque.** TS 7, Biome, husky y Serwist, a propósito; boundaries va con la sintaxis v7 (`policies`): la legacy muere en la v8.
- **Sin paquetes nuevos para lo que se resuelve con lo que hay.** Gráficas en HTML y SVG propio, la cookie del portal con `node:crypto`, el barrido AA por CDP. Sólo entra lo de `scripts/orquestador/dependencias-aprobadas.txt` (el hook `bloquear-peligrosos.sh` frena el descuido, no a quien edita la lista); sumar una es el último recurso, con «Dependencias nuevas» en el PR (`scripts/orquestador/prompts/tarea.md` › «Dependencias»). Actualizar o quitar lo decide la persona.
- **Fuera a propósito.** Directorio de contactos: navieras es un catálogo plano y los proveedores son texto en gastos.
- **Componer desde `src/app` por ranuras.** Un módulo no importa otro para dibujar algo ajeno: la página pasa un `ReactNode` o datos serializables.
- **El motor de campos es de `shared`.** Cada módulo conserva su política; `shared` no sabe qué es un lead. En SQL, `_campo_*` no lee tablas.
- **Una regla que vive en SQL y en TS se prueba como espejo.** Los mismos casos en Vitest y en `db:probar`; decide la base; cambiar un lado exige cambiar el otro.
- **Stack local por variables de entorno** (`.env.carril`): no se genera un `config.toml` por worktree.
- **El orquestador y sus hooks** (cola de integración, GitHub App, e2e ajeno, límite del plan, sesiones que se siguen, esperas, mensaje del commit): `docs/FLUJO.md` y `scripts/orquestador/README.md`.

## Base de datos y permisos

- **Las migraciones son la única fuente.** Sin `supabase/schemas/` declarativo: serían dos fuentes y su diff no lleva policies ni grants.
- **Catálogo de permisos fijo, roles libres.** Unión sin herencia, por origen (`NULL` = todos) y alcance; `dueno` nunca pierde `equipo.*` y un permiso nuevo de `equipo` se le otorga en la misma migración. Un test compara el catálogo de `puede()` con la base.
- **«No existe» y «no la ves» dan el mismo error** (P0002, 42501 o PT409 según el área): no se filtra que existe.
- **Escritura directa bajo RLS en tablas que no otorgan permisos.** FAQs, testimonios (salvo `consent_*`), guías, categorías, tramos, cajas y preferencias van sin RPC; con versión, `.eq('actualizado_en', esperado)` y 0 filas se relee. Sin versión gana la última escritura (categorías de guía, tramos, cajas, `cola_web_asesores`: pocas filas, una persona a la vez); no se reabre sin un caso real.
- **Reordenar renumera 0…n−1 y escribe sólo las filas que cambian.** Con todas en 0, intercambiar dos no ordenaría. No es atómico (aceptado); con la lista cortada por el tope, mover se apaga con su motivo.
- **La base no guarda secretos para llamar afuera**: dispara con un pase de un uso; las claves viven en Vault o en la función.
- **RLS no esconde claves de un jsonb.** Ocultar un dato exige columna más vista o RPC que recorte.
- **Las funciones `sql` que se inlinean van sin `set search_path`**, con su motivo: un `SET` impide inlinear. `storage_refcount()` conserva `execute` para `authenticated` mientras `quitarSiHuerfano()` corra en el navegador.
- **Advisors en cero con una sola lista de motivos** (`advisors-con-motivo.json`, para PGlite y la base real). Único ERROR admitido: `security_definer_view` de `web`. Las RPC de `anon` van fijadas por `md5(prosrc)`.
- **Un nombre que se elige es un catálogo por contexto** (glosario › «Grupo de campos»). Descartados: `<select>` con gestión aparte (no crea al elegir), `<datalist>` normalizado al guardar (deja «Motor» y «Motores») y grupos editables dentro del editor.

## Interfaz (transversal)

- **Una sola vista por lista, elegida en el servidor** por la cookie `ancho` (o el user-agent); cortes 640/768/1024.
- **Paginación por cursor sin «página N»**: «Los más recientes» o «Creados hasta el …» con «Volver al principio».
- **La columna pegada lleva sombra sólo mientras hay más a la derecha** (`scroll-state`, sin JS). Descartados: `box-shadow` por celda, animación ligada al desplazamiento (los e2e esperan que termine), un observador (JS), sombra fija o al pasar el mouse.
- **Reintento sólo al volver la conexión**; con red se ofrece «Reintentar»: no se martilla un servidor caído.
- **Un monto o una cifra desconocidos son nulos, nunca 0** («Sin datos»); una tasa nula nunca es «0 %».
- **Foco visible.** Un token se corrige hacia la tinta en los dos temas, nunca hacia el fondo.
- **El `h1` de un listado es `sr-only`, en el `page.tsx` fuera del `<Suspense>`**: está también cargando y sin permiso.
- **Barrido de accesibilidad por CDP.** 44 px es regla del proyecto (AA pide 24); los blancos chicos conocidos van con su `max` por ruta.
- **Tonos de las papeleras.** «Enviar a la papelera», `outline`; «Purgar», `destructive` y después de «Restaurar».
- **Avisos con acciones** (`.claude/rules/ui.md`): en un lote se listan los motivos, sin acciones; tras «Quitar el vínculo» se **ofrece** la papelera, no se envía.
- **«Nuevo» de la barra cruza claves, no permisos**: el layout no carga `permisos.ts`. Seguimiento y recordatorio llevan a la **ficha** del lead (el modal del listado sólo abre filas visibles).
- **«Vista y opciones»: popover desde 768 px, hoja inferior por debajo, sin URL.** Es un menú: cerrarlo no escribe ni pisa la navegación elegida (se pierde «atrás» en Android). Quedan fuera las listas con menos de tres opciones y, en la agenda, «Día | Semana | Mes». Descartados: modal (tapa el cambio), drawer (pide URL, quita ancho), `DropdownMenu` (sin `select` accesible) y barra que se desplaza.
- **Configuración: un registro único de secciones y sub-rutas** (`secciones.ts`); los grupos son «Grupo de Configuración», no «área».
- **Una sección sin sub-sección índice redirige a la primera que se puede abrir** (cada una pide otro permiso), nunca a la raíz (bucle). Una sub-sección cerrada va apagada con su motivo si lo declara; si no, no se ve.
- **Configuración › Leads: seis tarjetas, y «Campos» su única sub-ruta** (otro permiso). Un ítem es un modal **hermano** del de la lista. Descartados: acordeones, pestañas, drawer y el catálogo entero en la tarjeta.
- **La barra de cambios sin guardar va como hermana con `order-last`** si el formulario no cierra la página: `sticky` sólo se pega dentro de su padre.
- **Los flotantes publican su lugar y la barra superior su alto, y todo lo demás los lee.** `<Flotantes>` mide y fija `--reserva-flotante-derecha` y `--reserva-flotante-abajo` en `<html>` (0 si no se ven); el marco fija `--alto-de-la-barra` (= `--topbar`, que sigue siendo la cifra en `design/tokens.css`). La barra de abajo se achica por la derecha en todo ancho y, bajo 640 px, sube sobre los botones (`deja-libre-lo-flotante`, `globals.css`). Excepciones de la guarda: lo que se pega dentro de una caja que se desplaza sola (matriz de roles, tabla de la ayuda) y lo de modales y drawers.
- **La barra de cambios sin guardar no frena el «atrás» del navegador**: habría que parchear el historial, y eso rompe la vuelta del foco.
- **El origen como centro de la configuración.** Todo lo que depende de un origen vive en su página; no hay secciones Cotización, Flujos, Logística ni Catálogos. Sus actions revalidan `/configuracion/origenes` con `'layout'`. Descartada: una columna de pasos al costado (quita ancho).
- **La vista previa de la hoja va al costado desde `xl` sólo abierta**: no se abre sola (cuesta, y el e2e corre a 1280 px).
- **«Agregar ítem» es un formulario corto, no una fila de hoja.** Descripción, cantidad y los cuatro datos de catálogo que más se cargan; lo demás se completa en el panel del ítem. «Agregar y seguir» conserva sólo lo común de una tanda (tipo, condición, país, vía), no la cantidad. Sin aviso al agregar (el contador de la tanda lo dice; un aviso tapaba un campo en el celular). El botón que termina se llama «Listo» (la ✕ del panel ya es «Cerrar»). Cerrar pregunta sólo por la descripción o una cantidad cambiada, no por lo elegido en las listas. Descartada: pedir el precio en el alta (es un grupo del ítem).
- **«Publicar cambios» de la fórmula de repuestos no usa la barra de cambios sin guardar**: publicar suma una versión.
- **El menú de Configuración va en toda página (salvo la de un origen); el inicio vive en `/configuracion/inicio`.** Al navegador cruzan títulos, rutas y palabras. Descartados: pestañas de secciones (desbordan), sólo migas y un menú sin buscador.
- **El buscador de Configuración lee el registro, no la base**: filtra las `palabras` en el navegador y no indexa los campos de cada pantalla.
- **Lo que falta en el inicio de Configuración: sólo lo accionable, una línea por origen.** Si la integración no se lee, apibara cuenta como activa.
- **PWA.** `id: '/'` igual que `start_url` (cambiarlo reinstala la app); sin aviso de instalar; los atajos del manifest no se filtran por permiso.
- **El menú lateral se pliega a sólo íconos, por persona y sin animar** (reacomodaría la página en cada cuadro); tooltip `title` nativo. Descartados: plegar al pasar el puntero, ancho arrastrable y plegar el del celular.
- **El menú lateral desplegado mide 180 px, en px** (no en rem: con el texto al 200 % no crece y los nombres se cortan con elipsis, con su `title`). Los avisos (`<Toaster>`) salen sobre él con un carril propio de 13,5 rem: 180 px no alcanza para un aviso legible.
- **La acción rápida es una de las de «Nuevo», no un atajo libre.** Reutiliza su catálogo y su `puede()` (sin permiso nuevo ni destino propio) y se guarda como preferencia con `check` por clave: una elegida que se pierde se ignora sin borrarla, porque el permiso puede volver. Descartados: elegir cualquier ruta y un botón fijo por rol.
- **Atrás y adelante de la barra usan el historial del navegador**; «Adelante» sólo se apaga si la Navigation API lo permite saber (no hay forma fiable en Safari/Firefox): ahí queda encendido y sin efecto.
- **Las páginas de ajustes son tarjetas resumen que se editan en un modal** (ficha de `shared/ui/tarjetas-de-ajustes`). **Una escritura por modal**: dos encadenadas sobre la misma versión chocan; la versión nunca va en la `key`. Descartados: bloques plegables, edición en el lugar, drawer al costado y mampostería con JS.
- **Una ruta que se muda no redirige** (`.claude/rules/rutas.md`); lo guardado sin destino se olvida.
- **«Programar próximo contacto» suma un campo y no se pliega**: mostrarlo siempre sugeriría un recordatorio al registrar.
- **El Modo Live oculta la moneda y lo que sus ajustes apagan, nunca el número de lo que se ve.** Lo oculto no se dibuja; el número sin moneda sale de `formatToParts`, nunca recortando texto. Lo copiado o compartido sale completo (va a un cliente).
- **El Modo Live va en una cookie (`modo-live`), no sólo en `localStorage`**: el servidor no dibuja ni manda lo oculto.
- **Con el Modo Live, el marco se achica:** sin campana, sin «Ver como» (nombra los roles) y sin el ítem «Modo Live» del menú del usuario para quien no puede encenderlo.

### La página del origen en pestañas planas

- **Siete pestañas planas: Fases · Planilla · Hoja · Tarjeta · Campos · Alta · Categorías**, cada una su sub-ruta; «Alta» va tras Campos (lo que
  se acomoda son esos campos) y sin `origenes.gestionar` no hay nada que ver en ella. Descartadas: una pestaña «Fórmulas» con su lista (dos niveles) y la edición a pantalla completa.
- **La página va a todo el ancho**, sin el menú de Configuración: las migas hacen de vuelta. Descartado: `cmdk` en el selector de origen.
- **Los datos del origen van en un drawer** (`?panel=datos`): se cambian poco.
- **«Para cotizar y mover» se ve en las pestañas, no en una tira** (⚠ en la que falta algo); no mira apibara, que se arregla en Integraciones.
- **Entrar a un origen abre la última pestaña que la persona abrió ahí**; si ya no la abre, la primera que abre; sin ninguna, `fases`.
- **La barra de la fórmula es una sola para Planilla, Hoja y Tarjeta**; cada editor sigue dueño de su estado.
- **«Versiones» vive en la Planilla**: leerlas en las tres pestañas sumaría una lectura a cada una.
- **«Tablas» es un drawer sobre la pestaña abierta**, leído sólo al abrirlo.

## Equipo

Detalle: ficha de `equipo`; pantallas del Live: `docs/UX.md`.

- **«Visto» en su tabla, no en `visitados`.** `visitados` es la lista corta del buscador (tope 50); `vistos` crece por módulo y persona, con antirrebote de 30 s y techo de 20.000 filas en la RPC (el id no se valida contra su tabla) y purga por la retención de cada persona (7 días por defecto).
- **Dónde no se marca «visto».** Notificaciones (su «leída» ya lo es), aduana (su fila es una declaración), Inicio, papeleras, listas de configuración, la fila del embarque (sí sus vehículos) y los pendientes de la agenda (son cosas por hacer).
- **«Visto» se lee como un correo.** Sin saber qué se vio (apagado, sin leer, lectura fallida, fuera del tope) no hay marca: nunca una negrita falsa. El peso es una clase sobre la fila, no un nodo. «Ver como» no registra a nombre del otro.
- **Dominancia sobre la persona.** Bloquear, desbloquear, dar de baja y asignar o quitar roles exigen dominarla (`rol_dominado()`); el rol `dueno` domina a todos. Orden: `_dominancia_tomar()` → permiso → propia → perfil `for update` → dominancia (42501) → estado (PT409). El candado común va primero: lo de quien llama puede cambiar mientras actúa y candados por fila formarían ciclos (40P01); la baja lo toma compartido para que dos corran a la vez. Lo no dominado se ve apagado con motivo, nunca escondido, y un error nunca habilita.
- **Los avisos de la matriz de Roles viven en un «!», no en línea.** El de la página es `?panel=avisos-de-la-pagina` y no `?panel=avisos` a secas: en el celular `rol` siempre está.
- **«Ver como» y el Modo Live sólo dibujan.** Recortan `sesion.permisos`; RLS, RPC y `actionClient` siguen con los reales. Por eso los ajustes del Live no pasan por `/actividad` ni exigen dominar a la persona: no otorgan permisos. Con «Ver como», `/perfil` es de sólo lectura.
- **Ajustes del Live: los del rol principal, pisados por los propios.** Viajan en `mi_sesion()`; el rol principal es `roles[0]` para poder decir «Como su rol (<rol>)». «Ajustes por persona» pide además «Ver el equipo» (`live_personas()` da nombres y correos); `live.configurar` no es un permiso del equipo.
- **La guarda del Live va en cada `page.tsx` y `route.ts`, no en un layout.** Un layout no se redibuja al navegar dentro de su segmento: lo oculto llegaría igual. Áreas en `pantallas-del-live.ts`; `scripts/guardas/live-en-las-paginas.test.ts` falla si una página no se guarda.
- **Lo que el Live muestra, área por área** (lo más conservador): «Sólo nombres» no abre `/leads` (pediría otra lectura grande); las papeleras se ocultan siempre; la tarjeta de la cotización y lo que se comparte dicen «Cliente» según los ajustes (otra imagen y otra ETag; `clienteDe()` es la única entrada); el tablero, sin «Por origen» si se ven sólo algunos orígenes; la paleta y «Últimos abiertos» buscan leads sólo con «Completo», y vehículos y cotizaciones sólo con todos los orígenes (sus RPC no filtran por origen); los tipos de cambio de la barra, sin moneda y sin lápiz: `empresa` se oculta siempre.
- **La ventana de cámara se guarda en `preferencias_usuario` (`live.ventana`) y la cámara nunca se graba ni se sube.** Video siempre 16:9 (`object-fit: cover`) para que cargar, fallar y mostrar midan lo mismo; «Cargo de mi ficha web» cambia sólo el cargo.
- **Variantes del logo: el orden por teclado va en el asa (↑ ↓), no en el `KeyboardSensor` de dnd-kit.** El diálogo de Base UI detiene las flechas antes del documento.
- **Invitación.** Si el correo falla se muestra el enlace; «Copiar enlace» genera uno nuevo e invalida el anterior.
- **Auth sin variables de la app.** `/auth/callback` acepta `code` (Google) y `token_hash` (correos); el botón de Google sale sólo si `/auth/v1/settings` dice que está encendido.

## Empresa

- **Monedas se ordena por par de monedas.** El par es lo que se compara (descartado agrupar por tipo). La moneda base se elige sólo en Monedas.
- **Asistente de IA: la llamada vive en el servidor de la app, no en una función edge.** Tiempo máximo y errores quedan en la action; el e2e alcanza el proveedor falso del host. Cambiar el origen de la dirección borra la clave: si no, quien gestiona la apuntaría a su servidor. El contador informa, no limita ni factura. El pedido firma con el nombre del perfil y ningún otro dato personal. Prompt base y atajos van en `config`, sin tabla propia; los últimos 4 de la clave los lee toda persona activa: no sirven para usarla.
- **Íconos dibujados con Canvas en el navegador, sin `sharp`.**
- **La barra la elige la empresa.** «En la barra» va en `tipo_cambio_guardar(p_en_la_barra)`, no en una RPC gemela que daría PT409 contra el panel. Reactivar uno marcado con 3 ya a la vista no se rechaza: la barra corta en 3 por el orden de `vigentes()` y el panel del que queda afuera lo dice.
- **Compartir los tipos de cambio sale del servidor.** Zona, locale, logo y leyenda son los de la empresa, y texto e imagen dicen lo mismo. Se piden al elegir y se guardan: copiar, descargar y compartir son síncronos con el gesto (Safari no escribe el portapapeles tras un `await`). Con el Live la vista previa va sin moneda, pero «1 USD =» queda: sin él no se sabe de qué tipo es la cifra.
- **Ajustes de cotización aparte.** La vigencia tiene su RPC con `cotizaciones.configurar` sin origen: dos permisos no se mezclan en una RPC.
- **Sitio web: cinco tarjetas en Ajustes y una por documento en Legales.** `web_ajustes_guardar` reemplaza `redes` y `seo` enteras: cada tarjeta manda todas las claves. **El estado de un legal es «Publicada» o «Sin publicar»**: guardar publica; sin borrador ni programación (piden una regla que nadie decidió).
- **«Ayuda» del menú lee al abrirse, desde el navegador.** El layout no paga una lectura que casi nadie pide. `?panel=ayuda` y no `enlaces-de-ayuda`, que es el de Perfil y Configuración.
- **En Perfil, tocar una fila de la empresa abre el enlace; tocar una propia, la edita.** Es una lista de preferencias: guarda al instante, sin «Guardar».

## Orígenes

- **«De fábrica», no «de sistema».** Un campo `es_sistema` se dice «De fábrica»; «Sistema» nombra al rol dueño.
- **Los datos clave son del origen.** Los de fábrica los pone un trigger `before insert`, no `origen_crear()`: el seed, los e2e y las pruebas insertan directo. Reactivar un campo no lo vuelve a sumar.
- **Un editor de campos para todo layout.** Origen y leads usan `<EditorDeCampos>` de `shared/ui/campos`. Las banderas son insignias en la fila y se editan en el panel, nunca con un interruptor en la lista. La `key` del formulario del panel es el campo y la apertura, no la versión: un cambio ajeno no borra lo escrito.
- **Cada catálogo vive en el área que lo usa; Configuración no tiene Catálogos.** Colores y Vigencia, en Orígenes › «Para todos los orígenes»; Niveles de acceso y Quién crea y quién ve, en el bloque «Cotizaciones» de Roles; Puertos, Navieras, Categorías de gasto y Tipos de documento, en la pestaña Fases de cada origen; Flujo, Cotizador y Catálogos de repuestos, en `/repuestos/configuracion/<pestaña>`; las tablas, en el drawer «Tablas» de cada origen. Descartadas: una página de configuración en Logística y Catálogos como atajo (dos entradas al mismo editor).
- **Las tablas compartidas se ven y se editan desde el drawer del origen.** Sin página propia ni destino en el buscador; una pide `cotizaciones.configurar` de cada origen que la usa.
- **La lista de orígenes son tarjetas con lo que les falta.** Descartada una tabla compacta: no deja ver las faltas sin ruido.
- **La puesta en marcha es una página por paso, derivada de lo que hay.** Un editor por cosa, con el ancho que la planilla y la tarjeta necesitan; «Seguir» no guarda ni exige. Descartados: modal o drawer (sin ancho ni URL por paso), una columna `origenes.paso_actual` (se desfasa de lo hecho) y saltar los pasos hechos.

## Vehículos

Qué hace cada pieza: ficha de `vehiculos` y `docs/UX.md`; aquí, el porqué.

- **Una sola situación real, guardada.** La calcula la base (texto con `check`, no enum: bajo RLS la igualdad de un enum no es condición de índice); 10 min de desfase del job son aceptables; lo ambiguo queda «Sin resolver». Fuera del tramo de subasta manda la fase, también sobre el resultado: nada queda oculto por un dato que ya no aplica.
- **El resultado vive en la fila** (lo lee el trigger); resolver no mueve la versión: el estado hace de versión.
- **«No ganada» deja de contar** en cadena, bandeja, alertas e inventario, no en el tablero (pagos confirmados: esconder dinero confirmado sería peor). En femenino (la subasta); en el filtro, «No ganadas».
- **El aviso de subasta cerrada al cotizar sale de la situación real**: un vehículo en su fase es lo normal. «Refrescar» pide un toque (apibara gasta cuota); «Reintentar» nunca con la cuota agotada. Botones locales: ampliar `AccionDelAviso` (`src/shared`) dispara el e2e completo.
- **El inventario filtra por «Subasta» y por «Fase», por separado.** Una lista «Situación» repetiría «En subasta» y no cabrían las ventanas del cierre. «Subasta» por defecto es «Cualquiera» («Todas» se confunde con «Todas las vivas»). Descartados: «Orden» en «Vista y opciones» y botones en la barra (no caben en el celular).
- **Las ventanas del cierre empiezan ahora y sólo traen vivas**: una que cerró no «cierra hoy» aunque el job vaya atrasado. La semana, de lunes a domingo en la zona de la empresa.
- **«Cierre más próximo» va por tramos, en la base**: PostgREST no ordena por tramos, así que ese orden va siempre por `vehiculos_inventario()` y un filtro rechazado es un error con «Recarga».
- **El alta exige el permiso de su contexto** (suelta o desde cotizar): límite de flujo, no de seguridad dura. Descartado crear el vehículo al guardar la cotización: la hoja lo necesita elegido antes.
- **El alta de vehículo es un modal en tarjetas, con su acomodo y su campo activo por origen**, como «Nuevo lead»: cada origen tiene otros campos.
  Van en una tabla propia (`vehiculos_alta_por_origen`, una fila por origen, dos versiones) y no en `origenes`: ni el acomodo ni el campo activo
  chocan con los datos del origen, y lo que otorga cada RPC queda en `vehiculos`. La edición sigue en drawer (abre sobre la lista o la ficha) y el
  alta de la hoja sigue en su panel, con el mismo orden y campo activo: un modal sobre la hoja la taparía.
- **Fotos hechas en el navegador**, sin optimizador; Storage se borra por cola con ≥ 24 h. Las de subasta, sin job en segundo plano (se reabre sólo con reportes de fotos perdidas).
- **Vitrina: una sola definición de lo público** (`interno.vitrina_vehiculos`); despublicar apaga el destacado. Desde la lista se abre el panel completo de la ficha, no uno que pida sólo el precio.
- **Un solo «⋯» del vehículo, con «Cotizar vehículo» primero.** Sin poder editar ese vehículo, sus acciones apagadas con el motivo; sin la clave en el origen, ocultas (un lector no ve un «⋯» lleno de apagadas).
- **«Ver ficha» abre el «⋯» de la lista, sola y antes de «Cotizar vehículo»,** en todo origen y para todo rol (por eso toda fila tiene «⋯»); en la ficha no va. Es un enlace real (Ctrl o el botón del medio, otra pestaña), no una acción con `router.push`.
- **En una subasta la lista dice nombre, cuenta regresiva y «Costo estimado»,** la cuenta en un tamaño entre el del nombre y el de las filas (derivado de dos tokens: no hay uno intermedio). En la tabla, «Cierre» y el costo van pegados al nombre; el costo de un origen manual queda donde estaba.
- **Los paneles del «⋯» de la lista se leen en el servidor al abrirse**: el bruto de la subasta no cruza, la galería se redibuja sola y ninguna fila suma hooks ni nodos.
- **«Actualizar los datos» es «Refrescar» con confirmación y las fotos que faltan**; su `<Modal>` es propio porque `<Confirmar>` fija «Cancelar».
- **Los avisos llevan rutas resueltas por `src/app`** (`vehiculos` no conoce `logistica` ni `repuestos`); «Ver el proyecto de repuestos» sólo en la ficha, sin una lectura más por página.
- **La zona de una subasta sale del estado del patio** («hora del patio»); sin estado, nunca una inventada.
- **Las fechas de subasta a mano llevan zona**: sin zona se rechazan, para no depender de la hora del servidor; apibara manda sobre lo escrito. Refrescar no pisa lo editado salvo los campos de subasta.
- **Los textos dicen «subasta»**; «apibara», sólo donde se configura.
- **Limpieza automática**: una vez por día desde las 03:00 locales, aviso con 3 días; el interruptor apagado lo borra todo.
- **«Cierre subasta» es columna generada**: PostgREST no ordena por expresión; descartados RPC invocadora e índice de expresión.
- **Sin Zod para `p_filtros`**: las condiciones salen de un esquema validado y la base las valida (`inventario.test.ts` las ata).
- **«Relacionados» se lee con una `security definer` que copia el predicado de las policies**: bajo RLS cada fila paga dos `puede_*` sin tope de recorrido, y la definer cuenta lo oculto sin sus datos. Un lead en limbo cuenta como oculto (sigue frenando vincular).
- **«Relacionados» sin ruido**: chips en una línea donde un bloque alto no cabe (logística), compacto en las fichas. Descartados: pestaña, sección plegada y barra lateral.
- **La ficha del vehículo: izquierda lo que se le muestra a un cliente; derecha sólo ventas**, sin repetir. La ficha completa es un modal cuyas fotos no abren el visor encima. Descartados: tira vertical (no entra al 200 %), puntos, «Ver más» en acordeón, pestañas y tres columnas.
- **Las cotizaciones de las fichas, en una fila de tarjetas**: las últimas 10 y «Ver más» al listado filtrado; imagen y total dicen más que texto.
- **Aprobar desde la ficha refresca la página**: el «Costo estimado» se lee en el servidor.
- **La izquierda dice subasta y costo con los componentes de la tarjeta de la lista**: nada se dice dos veces distinto; la situación la dice la cabecera.
- **La lista abre la ficha; no hay resumen.** Enlace real en el nombre, el resto de la fila le pasa el clic, sin prefetch (cien pedidos). Descartados: «stretched link» (encerrado por la celda `sticky`) y `<a>` que envuelve el `<tr>`.
- **Las tarjetas miden lo mismo sólo con CSS.** Descartados `subgrid`, alto fijo en rem (falla al 200 %) y medir con JS.
- **Una sola tarjeta, foto arriba, en escritorio y celular**: la miniatura al costado no admite chip, casilla ni «⋯», y no salta al hidratar.

## Leads

### Identidad y alta

- **Teléfono enmascarado también al dueño** fuera de su cartera; el código de país es de la empresa y no se adivina un «+». El número propio nunca se reutiliza.
- **«Extras como el principal» con candado, no índice único**: un índice no abarca dos tablas y los duplicados previos quedan. Apagada, un repetido sólo avisa y un limbo no se nombra; restaurar la mira sólo para el principal.
- **Los choques enmascaran el número**; nombre y enlace sólo de un lead que quien configura ve.
- **Alta rápida**: un `<Modal>` ancho montado que cambia de cuerpo, tarjetas en dos columnas (un drawer no las da) y un solo «Crear lead»;
  `Ctrl/Cmd+S` guarda y deja el alta para otro; `N` abre lo propio de la pantalla o «Nuevo lead».
- **El primer seguimiento se anota en el panel de la ficha**, no en el alta: un solo redactor. Sin `leads.editar` no se anota al crear.
- **El campo que abre activo se resuelve en el navegador** (la persona → la empresa → el teléfono) con lo de `lead_alta_contexto()`, sin otra
  lectura.
- **Los teléfonos extra del alta entran por `lead_telefono_guardar`** dentro de `crear_lead`: una sola puerta de validación y nada a medias.
- **«Lead creado» comparte `?panel=` con el alta** y reemplaza su entrada: no conviven y «atrás» vuelve a donde se estaba.
- **El acomodo del alta es una rejilla libre por tarjeta, con los controles en flujo dentro**: mover un campo no recalcula lugares y la
  rejilla es la de la hoja (`shared/lib/rejilla`, sin lo atado a `Diseno`). Nulo es el de fábrica calculado con el layout de hoy, nunca
  congelado; un título o una descripción nulos son los automáticos. La base valida la forma, no que las claves existan: lo borrado se salta.
- **En el editor del acomodo no se quita ningún campo** (se apaga en «Campos»); un campo apagado sale del acomodo al guardar y, encendido,
  vuelve con su grupo. El inspector aplica en el acto (sin formulario propio): lo no guardado lo cuida la barra de la página.
- **El lienzo del acomodo dibuja siempre los teléfonos extra** (aunque el alta sólo los muestre a quien los carga) y sus controles con ids
  `muestra-*`: el alta abierta a la vez no pierde el foco del campo que abre activo.
- **En la vista «Celular» del editor sólo se mueven los controles**: las tarjetas apiladas no tienen lugar que elegir.

- **«Tabla | Tarjetas» en `/leads`, igual que en `/vehiculos`** (`leads.vista`, `?vista=` manda; `?vista=embudo` no es de esta lista y sigue siendo el kanban). La tarjeta del celular se reemplaza por la ancha de dos partes: lo que perdió (origen, campos «en la tabla», recordatorio) queda en la tabla. Las vistas guardadas recuerdan `?vista=` sólo si la persona lo eligió, para no apagar las que ya tenían.
- **Las oportunidades de la tarjeta y el nombre del dueño vienen de `leads_de_la_pagina(ids)`, una llamada por página**, no de columnas nuevas en `leads_vista` (rehacerla mueve `leads_cartera_vista` y la medición del último contacto). El conteo tiene tope (`limit 10`, «9+») y sólo cuenta las abiertas de quien mira.
- **La tarjeta no dice el país por nombre**: la tabla de países se pide con `import()` y 100 tarjetas no la pagan; el código del país va en el número («+591 …»).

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

- **El embudo de la ficha se arrastra con mouse y teclado, no con el dedo**: arrastrar pelearía con el desplazamiento y «Mover a» ya existe. Crear en otro embudo pasa a ése y lo recuerda. Descartados asa de arrastre y conteos por columna (serían totales).
- **La ficha del lead en dos columnas.** El «⋯» en la fila del nombre (flotando taparía un nombre largo al 200 %); «Ver más» es modal (un acordeón mete los grupos en un documento al tope); «Compartir acceso» copia el código (la clave no se conoce después); el portal va con los datos (la tarea de oro, sin el índice). Sus menús no van con `diferido()`: ya viajan con el «⋯» de la cabecera. Descartados: pestañas, mini kanban, acordeones, tres columnas y «Vehículos» aparte de Relacionados.
- **La ficha en dos columnas: la página quieta, cada columna por dentro.** El alto lo sabe el marco compartido, no cada pantalla. Con el banner de «ver como» la página se desplaza un poco: aceptable. Descartadas columnas `sticky` con la página desplazándose (se pierde la izquierda al bajar).
- **La ficha del lead lleva el trabajo a la izquierda y los datos a la derecha** (3/5 y 2/5, el lateral con 20 rem de mínimo): el seguimiento se usa y pide ancho; los datos se miran de reojo. El marco recibe el lado del lateral (`ladoDelLateral`; la del vehículo no cambia) y lo coloca la grilla, sin mover el DOM: en una columna, cabecera y «Datos» van primero; con el teclado, Tab recorre la derecha antes. Descartados: invertir el DOM y `order` (en el celular los bloques quedarían antes de saber de quién es la ficha).
- **Los listados con filtros, en una caja que se desplaza por dentro.** Mismo criterio que la ficha en dos columnas: la barra y la paginación a la vista. Es una variante de CSS (`caja:`, media y contenedor), no JS: el servidor dibuja lo mismo en todo ancho y el celular o el texto al 200 % vuelven solos a la página que se desplaza. El alto es un mínimo (nunca un alto fijo) para que, si no cabe, vuelva el desplazamiento de la página. La tabla deja su desplazamiento propio en la caja: con dos, la cabecera no se pega. La posición se recuerda por URL en memoria, no en `history.state` (lo pisa `shallow: false`). El área no lleva `tabIndex` (las filas ya son paradas de Tab); es `region` «Lista» sólo si se desborda. Fuera: el kanban de leads (`?vista=embudo`), las papeleras, `/actividad` y el stock (sin `<FilterShell>`).
- **Los datos principales de la ficha: de fábrica, tipo, origen, país y teléfono; se filtran al leer.** Una empresa que no entra a
  Configuración ve lo de siempre con las notas arriba; «ninguno» es una elección. Un campo borrado o apagado se salta al leer y no se rellena:
  así no se redefinen `lead_campo_eliminar` ni `lead_campo_guardar`; la clave vieja sale al guardar otra vez. En la ficha, a la vista sólo el número
  propio, sin «Tu» («N.º 12 · Berta» si es de otra persona: sin el nombre se leería como de quien mira); el dueño y el global, en
  «Información del lead».
- **Los teléfonos de la ficha son de sólo lectura; se editan en el panel**: un solo lugar. «Cambiar el principal» se apaga con algo escrito (mueve la versión).
- **La lista de leads lleva a la ficha, como en vehículos**; el kanban de `/leads` no se arrastra («Mover a…»).
- **El «⋯» del lead llega a otros módulos con `MARCADOR_DE_LEAD`**, sin un pedido por fila; la principal se destaca en negrita, no con color (es un menú). Descartado navegar a la ficha para editar (pierde la lista).
- **Todo lead nuevo nace con su oportunidad base**: basta `leads.crear` (es parte del alta); un adoptado no suma; deshacer una importación ignora la base intacta. La etapa inicial no se quita con bases abiertas.
- **«Nueva oportunidad…» desde el «⋯», con aviso de las que ya tiene**: la persona prefiere no duplicar sin saber. Sólo las que quien mira ve; si no lee, deja «Crear igual».
- **Una oportunidad abierta por lead y embudo, sin índice único parcial**: las duplicadas previas harían caer la migración en la nube. Transferir y guardar etapas no pasan por la guarda (en masa, no crean).
- **El embudo filtrado por lead son lecturas aparte**: `embudo_tablero` no cambia de plan.
- **Anotar o agendar desde la lista sólo por el «⋯»**; al guardar, `router.refresh()` en vez de inventar el dato (la visibilidad la decide la vista). El embudo no relee.
- **El último contacto va en la vista**: una columna por trigger escribiría `leads` en cada seguimiento y no sabría de quien mira.
- **El listado no se ordena por último seguimiento ni recordatorio**: todos sus caminos van por `creado_en`; para eso está «Sin seguimiento» de Inicio.
- **«Hace 3 días» siempre con número** (no «ayer»).
- **«Míos» y búsqueda por candidatos**: «todos» por la cartera si es corta (≤ 5.000); nombre desde 3 alfanuméricos.
- **Embudos personales** (3–12 etapas, ≥ 1 ganada y ≥ 1 perdida); transferir lleva las abiertas al del destino; la baja las cancela. Kanban: 50 por columna, hasta 500, lo antiguo por «Buscar en el embudo».
- **Plantillas: null = la de fábrica**; guardar el texto de fábrica tal cual manda null, para que le llegue un cambio futuro.
- **El mensaje del portal rechaza toda `{…}` desconocida**: una errata no sale literal; decide la base, TS es su espejo.
- **Importar CSV no nombra a nadie**; deshacer: sólo lo intacto, 24 h, quien importó.

## Cotizaciones

Sólo el porqué; el cómo, en `docs/COTIZADOR.md` y las fichas de `cotizaciones` y `src/shared/ui/xcell`.

### Estructura y reglas de base

- **Áreas y núcleo.** Un área no importa otra y el núcleo no importa áreas (`areas-de-cotizaciones.test.ts`): lo que cruza áreas va por huecos o se compone en `src/app`.
- **Lo que no se ve no viaja.** Grant por columna; las lecturas recortan por nivel sin ser oráculo; un detector sobre `pg_proc` exige registrar toda función que lea contenido (la que no lo devuelve, como `no_devuelve`). Niveles: sólo estrechan, ver restringido con editar abierto se rechaza, la fórmula sólo viaja con `cotizaciones.configurar`.
- **Buscar: una función aparte, invocadora, una ruta por fuente.** Bajo la RLS el `ilike` sobre `cotizaciones` no usa índice: cada fuente nombra hasta 50 ids (`acotada`) y lee por su índice; el título, por un ayudante definer que sólo nombra lo que quien busca ve. Por autor, las ajenas sólo donde se ve «todos» (con «propios» costaba un `en_cartera()` por fila sin encontrar nada nuevo).
- **Título automático o manual.** La base pone el automático (el del vehículo, 120) al crear y en cada guardado: no se confía en el cliente y no sigue a un renombre del vehículo. Sin vehículo el título es manual y obligatorio. Es dato de la cotización: quien la ve lo lee aunque no vea el vehículo. `p_titulo_manual` va al final con default nulo: las llamadas posicionales no cambian de sentido.
- **El título se escribe arriba del panel del vehículo, y la guardada lo muestra en la barra de su cabecera.** `vehiculos` no conoce `cotizaciones`: recibe el título resuelto y un hueco.
- **Un solo «⋯» de cotización.** La lista y el orden son del núcleo (`accionesDeCotizacion()`) para el listado y la guardada. El del listado se compone en `src/app` con lo que decide el servidor (sin permisos al navegador; una fila sin sus marcas leídas no tiene «⋯»); el de la guardada lo suma cada área desde donde vive, porque «Cotizar encima» necesita `hayCambios`, que vive en la hoja. A la vista en la guardada: «Guardar», «Compartir», «Aprobar»/«Aprobada», insignias y cadena. Un solo «Guardar», por portal desde el cierre de la hoja; descartados dos «Guardar» y una barra pegada arriba.
- **Listado.** Página de 50 para toda vista (una tarjeta suma ≈ 40 nodos: 100 no caben en el presupuesto); la base admite 100. Nace en tarjetas y agrupada por vehículo (lo pidió la persona); la URL manda y elegir guarda; cambiar la vista no relee, agrupar sí.
- **La agrupada pagina por la cabeza de cada grupo, no por `vehiculos.cotizado_en`.** Por la fecha del vehículo se perderían grupos de vehículos no visibles, «propios» recorrería ajenos y la fecha no retrocede con la papelera ni sabe de filtros. Con búsqueda se agrupa la página: agrupar en la base duplicaría cada fuente.
- **El grupo se abre en un modal de líneas compactas**, no desplegado (mueve y alarga la lista; lo pidió la persona); sin cliente ni «⋯» por línea. Con ese panel, `?vehiculo=` no filtra la lista de atrás.
- **El resumen: barra de acciones y cabecera fijas, pestañas con desplazamiento propio** (`ancho="amplio"`: en el normal no cabe la barra). Fuera del listado su lectura vive en `src/app` porque nombra lead y vehículo. «De este vehículo» es pestaña, no bloque (empujaría las pestañas fuera de la vista).
- **Tarjeta de la lista.** «Vencida» una sola vez (al pie); el origen como insignia; no repite el vehículo ni dice «Preventa» (sólo marca «Final»). La miniatura (`?ancho=480`) se achica del PNG, nunca de un WebP (doble compresión).

### La fórmula

- **`HOY()` no se admite** (lo decidió la persona; `hoy_no_soportado`). Si hace falta: un nodo `fecha_cotizacion` congelado con la cotización, con paridad.
- **El SI con condición es `elegir`; el `si` de una bandera no cambia:** ampliarlo lo volvería de dos formas con chequeos cruzados en Zod y SQL. Las dos ramas se evalúan siempre: el faltante de la no elegida queda (un SI no vuelve opcional un input; para eso `condicion` y `requerido_si`).
- **BUSCARV sin nodo propio** (compila a `tabla`/`tramo`); si el catálogo no se lee, sólo BUSCARV falla y lo demás se edita.
- **Mensajes del compilador:** el ejemplo usa el nombre escrito, nunca A1; se simplifican sólo en TS: los de `validar_formula()` espejan la base y cambiarlos pide migración.
- **Sin «Sugerido: X» junto a un valor modificado** (basta el anillo y ↺).
- **Publicar nunca pisa el borrador.** El ⚙ y revertir publican la N+1 desde la publicada. Candado por origen, compartido por todas sus fórmulas (`formulas:` y después `plantillas:`: un solo orden, el de las carreras). En las RPC del borrador: permiso, validación fuera del candado (lo caro), candado, `for update`, esperadas, escritura.
- **Varias fórmulas por origen, una activa:**
  - La primera publicada de un origen sin activa la activa: si no, un origen nuevo no se cotizaría.
  - Una copia de otro origen queda marcada hasta que sus datos del vehículo existan en el destino; copiar no toca los colores (el catálogo es de la empresa). Se copia la publicada (lo probado).
  - Un trigger cuelga de la de trabajo lo insertado sin fórmula del origen: semilla, pruebas, carreras y e2e insertan directo y reescribirlos no vale el riesgo. Las RPC siempre pasan el id.
  - Activar pide la activa que se vio (la segunda, PT409). La activa no ofrece «Activar…»; una archivada no se edita (se copia). No hay desarchivar: archivar pide confirmar; eliminar sólo la que nunca estuvo activa.
  - Publicar una tabla publica la N+1 de cada fórmula no archivada que la use, no sólo la activa.
  - Planilla, Hoja y Tarjeta escriben en la fórmula de su URL: activar otra con el editor abierto no hace saltar lo escrito.
  - Se eligen en el selector de la barra de la fórmula; descartadas una grilla de tarjetas y una tabla (se parte en el celular).
  - Sus acciones no revalidan (pisaría lo que está a medio tipear): devuelven el dato. Los avisos de la copia quedan hasta «Ocultar», no en un toast.
- **La planilla: A1 a la vista, ids guardados.** `nodo.texto` nunca lleva una celda, así insertar o mover filas no reescribe texto. Un solo orden, el de `definicion.nodos`, para que «sólo filas de arriba» sea lo que se ve; sin seudobandas (el tipo lo dice el color). El rango no crece solo. Eliminar una fila se rechaza con su motivo (si no, publicar dejaría la tarjeta sin plantilla o la hoja sin sección); deshacer de un nivel, sin Ctrl+Z general. Editar un valor nunca pregunta. «Publicar…» espera mientras haya cambios sin guardar: publicar algo distinto de lo que se ve es un error de dinero.
- **La planilla a todo el ancho, con la información en un modal.** En el celular y al 200 % se desplaza de costado. Descartados: la columna D junto a Ejemplo (repetía la cifra), el costado fijo en columna (quita ancho), convertir en silencio una celda del asesor en valor fijo, un modo de sólo lectura, las tarjetas plegables y un drawer para la información (se lee y se cierra).
- **Escribir sin saber la sintaxis:** las operaciones rápidas insertan el texto con lugares por llenar en vez de un asistente (se aprende mirándolo). La barra va en dos filas fijas: en una el texto quedaba en pocos caracteres y partirla al escribir hacía saltar la grilla. El resultado al lado sólo con un texto que compila, tras una pausa y con alto reservado; descartado el error en la caja (ya está bajo la barra).
- **«+ Nuevo color» desde la banda, por un hueco:** el área `formula` no importa `diseno`; abre `?color=nuevo` (no `?panel=`: es el de la banda, debajo).
- **El ⚙ espera la publicada que leyó el panel**, nunca la versión que dibuja la hoja. El de la cabecera: parámetros tipados, no un `jsonb` abierto; escribe las tres claves juntas (sin normalización que espejar); reenviar es seguro.
- **Los «Decimales» son del nodo y sólo de la vista:** el motor no los lee y lo que no los tiene es «Automático», sin migrar. Se redondea antes de `Intl` (como la base; formatear el doble da otra cifra en un casi empate). Lo que no es una celda sigue con 2. Panel propio, no un submenú (no deja ver el ejemplo).

### La hoja

- **Las cotizaciones hermanas (la variante en par).** Qué va en par es una regla estática, para que la forma de la hoja no cambie al tipear. La opción la pone la base: un nivel que esconde la variante cotiza igual. Las RPC en par llaman a las de siempre con un ajuste de la transacción en vez de partirlas: sus firmas las fijan pruebas de medición, candados y auditoría. Se guardan juntas sólo si quien mira puede guardar las dos (nunca se dibuja editable lo que no se guarda).
- **Vehículo y lead obligatorios: dos libertades por rol y origen** (`cotizaciones.crear.sin_vehiculo`, `.sin_lead`; se suman, sin deny). «Ver como» nunca afloja. El dueño las tiene sin origen: si no, nadie podría concederlas.
- **Pisar un cálculo: lo dice la hoja, no la fórmula** (`docs/COTIZADOR.md` › «Pisar un cálculo»). `sobrescribible` sigue en el contrato y no se migra ninguna. Un pct compartido no se reescribe por la espalda. Lo pisado sólo por su celda no gana el punto de «sugerido». Aviso en línea, no toast (se pierde). Techo de la hoja: 525 nodos (500 + 5 %); más se recorta.
- **Revisiones:** el diff se compara después de recortar. El cambio de vehículo encabeza la línea (si no, quedaría en «y N más»).
- **La hoja con el aspecto de V1:** el de las capturas de V1, sin ningún nodo más por celda ni por sección. La XCell es un campo de alto fijo que nunca cambia con el estado; toda la celda es el campo; candado · ⚙ · ? · ↺. Descartados: un alto en px literal (la «Letra» grande o el 200 % lo cortaría), una sola disposición, la nota siempre en globo (en el celular no se ve), `<label htmlFor>` (no abre la edición ni elige el lado), la geometría en clases o subir el tope de bytes (crecía con cada celda: va en `xcell.css`) y `opacity-50` en la celda apagada (el monto bajaría de AA). La celda de `repuestos` sigue densa (es una tabla).
- **La hoja sin el resumen de la derecha.** La cabecera sube a la fila de las barras por una ranura: la hoja gana ancho y alto. Descartados: las barras dentro de la hoja (se vuelven a montar con cada `key` y pierden el foco), los controles de la cabecera en `src/app` (dependen del estado de la hoja), una grilla con `display: contents` (rompe `@container/hoja`) y la tarjeta flotando al costado. La ranura se llena en el navegador: hasta hidratar muestra la cabecera quieta, porque reservar un alto no alcanza. «Vista previa» va fuera del orden de Tab (la tarea de oro no suma paradas; lo pidió la persona).
- **Arriba de la hoja, tres filas como en la v1:** barras (orígenes y modos segmentados, «Ver total», ⚙), pasos en tarjetas iguales («Hoja · Preventa», «Cliente», «Vista previa», «Privada») y la tarjeta del vehículo a todo el ancho. Las tres viven fuera de la `key` de la hoja (elegir no las vuelve a montar ni pierde el foco). «Privada» llega a la fila por una segunda ranura (`RanuraDeLosPasos`, `display: contents`: sólo ella, no la hoja) porque su estado vive en la hoja; el ancho de las tarjetas lo da la grilla (columnas por el ancho del contenedor, en rem), nunca su contenido. «Ver total» sigue siendo un interruptor (no una casilla): la casilla de `shared` sumaría JS al presupuesto de la hoja en frío. «Privada» no lleva punto de estado: su interruptor ya lo dice. Se quitó «Escribir el título»: sin vehículo ni título, la tarjeta del vehículo lo ofrece.
- **El modo elegido se dibuja aunque no sea visible:** la visibilidad no es regla de guardado (una guardada vieja no pierde el suyo).
- **La ayuda de una celda es una lista de bloques.** El texto sólo interpreta saltos y `**negrita**`: nada de HTML ni Markdown (no abre una puerta a dibujar lo que escribe quien configura; descartado un texto enriquecido). La ayuda sin bloques se lee como bloques en la base y en TS: las versiones publicadas son inmutables y no se migran.
- **La ayuda en el Live se recorta en el servidor, nunca en el navegador:** Next arma la hoja sin lo oculto con la cookie del Live (`ayudaDeLaHoja(crudo, live)`) y la base recorta la tabla por el bloque que la pide (`cotizacion_tabla(p_nodo, p_bloque)`, también a quien configura). Una fila se reconoce por sus valores enteros, como los compara la base: publicar la tabla reescribe sus ids. Editar una fila oculta la vuelve visible; el inspector avisa las que ya no están («Quitarlas de la lista»). Tope de 500 por bloque; más de 2.000 filas no se eligen en el inspector. Descartado esconder con CSS o en el navegador (lo oculto viajaría igual). El Live es una cookie de la app, no un permiso: quien llama a la RPC sin el bloque recibe lo que su nivel ya puede leer.
- **Llenar una celda desde la ayuda es tipear** (con «Deshacer») y toda cifra de sus tablas llena la celda dueña, sin configurar nada; la columna con otra celda configurada que se tipea manda. Si esa otra celda tiene candado, cae a la dueña. La fila usada se marca («Usada») sólo mientras la celda conserve ese valor tipeado; al tocar, la ayuda se cierra igual. Descartados llenar sin cerrar la ayuda (tapa la celda) y elegir la fila entera (llena varias: el error se nota tarde).
- **El catálogo de tablas se revisa sólo al publicar a mano:** si no, una ayuda que nombra una columna quitada trabaría publicar la tabla. Una tabla que sólo nombra una ayuda se lee viva.
- **Editar la tabla desde la ayuda es publicarla entera, sobre la viva**, sólo en la hoja nueva; si cambió desde que se abrió la hoja, sólo se abre. Descartados guardar cada fila (una N+1 por fila) y editar la copia congelada (no es lo que se cotiza).
- **El aviso de subasta cerrada de una guardada es sólo del vehículo recién elegido:** la guardada no paga esas lecturas al abrir.
- **El editor de la hoja da el ancho al lienzo; lo demás se abre cuando hace falta.** El inspector y «Sin lugar en la hoja» son drawers al costado (no modales, como el panel de la pestaña Tarjeta; `ancho="estrecho"`: 28 rem, completo bajo 40 rem), los avisos un botón con su modal y «Vista» un select. Mientras un drawer está abierto el lienzo se reajusta al ancho que deja (en vez de desplazarse): ninguna pieza queda debajo y un clic en otra pieza sigue valiendo. El drawer tapa la barra de la fórmula; «Guardar» de la barra de abajo queda a la vista. Nunca dos drawers a la vez: elegir una pieza cierra «Sin lugar» y abrir «Sin lugar» suelta la pieza.

### Diseño, plantilla y tarjeta

El qué: `docs/COTIZADOR.md` › «El diseño de la hoja» y «Plantilla de tarjeta (PDF)»; pantallas, ficha de `cotizaciones`. Aquí, el porqué.

- **La hoja en una rejilla libre.** Posición por sección y por ítem, huecos respetados y nada se corre solo, en variables de estilo en línea y clases por corte sobre los nodos de siempre (la hoja está al borde de su tope de nodos). Descartados: posición sólo en secciones o sólo en ítems, intercambiar al soltar (con tamaños distintos habría que empujar), colapsar pieza por pieza (una a 12 columnas pisaría a la vecina), filas vacías que colapsan (se perdería el hueco a propósito) y `react-grid-layout` (dependencia y JS por lo que dnd-kit ya hace; empuja al soltar).
- **El bloque «Avanzado» es una fila** propia a todo el ancho: la semilla lo dibuja entre secciones y la conversión lo conserva ahí.
- **La rejilla se convierte al leerla y no se migra.** Una versión publicada es inmutable y una guardada dibuja con la de su `formula_id`: migrar reescribiría publicadas. El editor guarda en rejilla.
- **La forma 1 se convierte al leerla y no se migra.** Ids deterministas porque retoques y editor se apoyan en ellos; título, tipo de cambio y plazo de un grupo abarcan las filas de sus miembros (un encabezado no se ocultaría con ellos). Las semillas de USA son forma 2 (la 1 no dice el porcentaje de cada cotización); la de oficina, forma 1, para que la conversión siga sembrada.
- **La plantilla lee la fórmula con lo que mira `validarPlantilla()`** (`looseObject`), no con `esquemaDefinicion`: no se rompe con cada cambio de la fórmula.
- **La tarjeta es una cuadrícula declarativa de listas cerradas.** Colores por clave del catálogo o `auto`, nunca hex ni texto libre (uno se salta el catálogo; el otro podría nombrar cualquier nodo); `auto` nunca es clave (`_tono_clave()` la salta). Tope 24 KiB: el doble, a KiB enteros, de la plantilla real más grande. Sin subtotales por grupo: serían dinero calculado fuera de la base.
- **El texto con datos se guarda en partes, no con marcas:** sin parser en dos lenguajes y sigue siendo `tipo: 'texto'`; una sola escritura normalizada, así el tope de partes mide algo real y dos iguales se comparan iguales. Su campo es un `contentEditable` propio (un editor enriquecido pesa decenas de KB) y no se escribe en el lugar: el campo del lienzo es texto plano y perdería los datos.
- **Un solo modelo de dibujo para HTML, PDF e imagen**, con posiciones absolutas: lo único que entienden igual HTML, react-pdf y satori (sin `grid`; una `<table>` no la dibujan). Ninguno agranda y la página nunca se desplaza de costado. «Vencida» no va en la tarjeta: es aviso de trabajo.
- **Logo y foto pasan a PNG al dibujar, no al subir:** se sirven los ya subidos sin migrar. Un SVG que nombra otro archivo no se dibuja. Sin foto, iniciales: dicen más que una silueta.
- **El asesor de la tarjeta es quien la mira o comparte:** el cliente escribe a quien se la mandó. El teléfono va tal cual (E.164): es lo que abre WhatsApp.
- **El título de la cotización llega por la página, no por `cotizacion_tarjeta`** (esa RPC es la plantilla de la fórmula); los metadatos del PDF no lo llevan: puede nombrar el vehículo.
- **`cotizaciones.moneda_mostrar` y `cotizaciones.plantilla_id` no se usan** y se quitan juntas (`docs/PENDIENTES.md`): no volver a darles uso.
- **El color de una sección no pinta su fondo:** la base sólo garantiza el AA de la tinta sobre el fondo derivado, no del texto de la interfaz.
- **Condiciones y lista de respaldo son datos cerrados, no expresiones:** la tarjeta no tiene motor. El «si no» es obligatorio para que una celda nunca quede indefinida; una fila no lo tiene (sería «se dibuja»).
- **PDF e imagen sólo en servidor**, por `import()` desde la composición. Geist de `vercel/geist-font` v1.9.2 (OFL 1.1), una copia en `public/fuentes/geist/`. sha256: zip `15f066d58dcb99fb10014a49913009fdaf41e464cfb8851a44b44e593c95d3d8`; Regular `2c460a7a71063e53491f343d44b382267bc0cf496e31db64865f962af3152e68`; SemiBold `01923aa148e5202ae70a2e11b2ab4dc41b80bcc374aedccc913d47bb2f591c06`; Italic `14b65c2dce6eb81a68bee916fed0e63f6d8526400b364cabf166f58e49c71b14`; SemiBoldItalic `5434c3634179082d63c80a4748df2d4ef2632d69c445cf47f2ef2ac101a582b3`; Medium (artes) `e9099e006d4934cae4a8c7d14a1ca2ea724ee2f69f9bdd5b2ffe715baf5524fc`; Bold (artes) `1c24df313b8ddc9550e060cfe5321c6374997f2892880af303b5ded45fed2582`.
- **La imagen de la tarjeta no se guarda:** sería una por persona y cotización, sin tope, invalidada con cada cambio de perfil o permiso; la caché del navegador (ETag, 304) evita redibujar. Una incompleta va `no-store`: un fallo que se repite paga armarla siempre, pero nunca fija una a medias. Se pide a la vista con turno y entonces `eager` (una `lazy` fuera de la vista dejaría el turno tomado).
- **El barrido de cada bucket tiene su rama** (los diez): `not exists` por el índice de su columna, no `storage_refcount()` por objeto. Una tabla nueva con rutas del bucket va en las dos, con su índice y su rescate (`areas/storage/barandilla.sql`).
- **Una miniatura cuenta sólo si su foto existe** en `storage.objects` (o si es la foto misma: < 480 px, un SVG), igual en la rama y en el refcount: si no, la foto borrada dejaría la miniatura para siempre. La foto se busca con `name collate "C"`, el del índice `(bucket_id, name)` de `storage.objects` (la base es ICU). La miniatura de una plantilla de artes no es variante de una foto: cuenta siempre.
- **El CSV de una importación cuenta hasta que vence su detalle** (`_vida_del_detalle_de_importacion()`, 30 días, la misma de la purga), aunque la fila siga; una terminada o fallida sin `terminada_en` no vence.
- **Documentos y comprobantes cuentan toda fila en el barrido, también la eliminada:** el barrido nunca decide sobre un documento eliminado ni sobre un comprobante de una fila eliminada (siguen por la cola al eliminar o se quedan, hasta que la persona decida). Un comprobante reemplazado, sin fila, sí se barre.
- **Los diez buckets en cada `reclamar`, con 2 s de presupuesto y el más atrasado primero**, en vez de repartirlos por noches: con datos al día entran los diez; con atraso, la llamada queda en su presupuesto y lo que no entró va primero en la siguiente. Un bucket tomado por otra pasada se salta (`skip locked`).
- **Toda columna de ruta tiene rescate** (un trigger `before insert or update` que llama `storage_gc_rescatar()`): con el barrido en los diez buckets, cualquier archivo puede estar reclamado cuando una fila nueva lo nombra.
- **La revisión de un retoque guarda cantidades, no textos** (una página llegaría a ≈ 1 MB). «Retocar» se apaga con la hoja sin guardar (daría PT409 contra uno mismo). «Volver a la plantilla» pregunta en el pie, no con `<Confirmar>` (modal sobre modal).
- **El editor de la hoja edita sobre su vista** (los componentes de cotizar, `inert`): se ve como lo verá quien cotiza. El servidor no limita la `definicion` a rótulo y formato: mismo permiso y RPC que la Planilla. Cifras en 0 (`cifrasDelDiseno()`): el área `diseno` no importa `formula`.
- **Mover una pieza a otra sección avisa el cambio de nivel en vez de prohibirlo;** nada se corre al arrastrar (en el lienzo escalado se escalaría dos veces).
- **El lienzo se escala con CSS `zoom`, no `transform: scale`:** puntero y `getBoundingClientRect` coinciden con lo dibujado, que es lo que mide dnd-kit.
- **El total es una pieza `{ tipo: 'total' }`, no un `tarjeta_total.lugar`:** se mueve como las demás sin otro editor ni índice.
- **«Publicar…» de la Hoja lo compone `src/app`** con el de la Planilla: un área no importa otra.
- **La ayuda se arma con un menú «+ Bloque».** Descartados un botón por tipo y llevar a la Planilla (dejaba cambios sin guardar).
- **El editor de la tarjeta: una barra y un panel en cajón con URL** (dos barras y un panel fijo achicaban el lienzo). Menú contextual con `DropdownMenu`, sin `context-menu` en `shared/ui`. El canal de la barra de desplazamiento se reserva sólo en esa pantalla (`html:has([data-lienzo-marco])`), sin `setTimeout` ni histéresis.
- **El tope real de la cuadrícula son los 24 KiB, no las 1.000 celdas;** una operación se rechaza sólo si pasa un tope **y crece**. Atajos con Alt y por `code`: Ctrl+letra choca con el navegador y Cmd+letra con el sistema.
- **Compartir: las cifras salen del servidor**, de la geometría de la tarjeta de lo guardado, nunca de `valores` sueltos; sin clave propia. `cotizaciones` depende de `artes`, nunca al revés.
- **Compartir en el navegador:** la imagen copiada es la de la tarjeta pasada a PNG y lista antes del toque (Safari pierde el gesto si espera). Tres vistas en una caja de alto fijo (descartadas pestañas y seis botones); la vista no va a la URL. Vista previa del PDF con el motor de artes (`<iframe>` no existe en el celular; pdf.js pesa cientos de KB). Selector sin miniaturas. Collage en un canvas. Con el Modo Live el texto es de sólo lectura. Avisos de a uno en un hueco fijo, nunca un toast (tapa el pie y se va). La imagen de la tarjeta se pide al abrir, a la par de los datos (su armado es lo más largo): la toma una vez la primera lectura; «Reintentar» y releer piden otra.
- **La vista por defecto de compartir la resuelve el servidor y se fija una vez por apertura.** Viaja con los datos de `…/compartir` (la de la persona y la de la empresa; `vistaAlAbrir()` decide en el navegador sólo si hay red para el PDF): sin otra lectura ni un salto de vista al llegar, y ni actualizar el vehículo ni releer la pisan. La de la empresa se escribe por RPC con versión (es de la empresa, no de quien mira); la de la persona es una preferencia más. En la tuerca la opción es «Lo de la empresa (X)» (completa «Abrir siempre en»); en el perfil, «La de la empresa (X)» (habla de la vista).
- **«Actualizar datos del vehículo» es un ícono al pie, con el toque en un popover y lo que trajo en un aviso.** Consultar gasta cuota: el toque se queda, pero sin ocupar el aviso ni la línea del vehículo, que eran dos lugares según el caso. Toda consulta que escribe vuelve a leer, también sin datos nuevos: la base mueve la versión y la última actualización. Hasta que llega lo releído, la siguiente espera la versión que dejó la anterior, o «Reintentar» chocaría con un `PT409` propio.

### Tablas de referencia

El qué: `docs/COTIZADOR.md` › «Las tablas congeladas (D5)».

- **Una celda sin tocar no se reaplica:** para no redondear al pasar con Tab; nunca se publica un número distinto del escrito.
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
- **Las pestañas del resumen piden sólo ver la cotización:** ninguna se esconde. Un comprobante no es un adjunto y va bajo ellos, de sólo lectura. Con alcance «propios» sobre una ajena que la cartera deja editar, se adjunta desde la guardada.

### La cotización aprobada

El qué: `docs/COTIZADOR.md` › «La cotización aprobada» y la ficha del área `aprobada`.

- **Una sola regla de reposición:** dos darían otro resultado según el orden de los eventos.
- **`cotizaciones.aprobar` se concede a quien ya cierra finales**, en su origen.
- **«De este vehículo» tiene su propia lectura:** cambiar el retorno de `cotizaciones_listado()` es `drop` + `create` y rompe infra, `datos`, pruebas y medición.
- **«Compartir…» del vehículo es otro panel (`compartir-vehiculo`), no el `compartir` con otro `para`.** Con el mismo nombre, `para=<id>` sería una cotización o un vehículo según quien lo lea. Abre el mismo modal: con una cotización visible, la aprobada o la más reciente (`cotizacionConQueAbre()`); sin ninguna, en las fotos, con el texto base sin las líneas de la cotización (el texto ya quita la línea con una variable vacía) y el PDF apagado. Las lecturas salen de `/vehiculos/<id>/compartir…` (la fuente), no de las de una cotización inexistente.
- **El modo del «Costo estimado» va por una RPC invocadora:** PostgREST no llama `_nombre_del_modo()` en un `select`.
- **Comparar vive en el área `aprobada`** (necesita «Aprobar esta») y alinea por sección del diseño: la etiqueta de un grupo de la fórmula no viaja a quien no configura. Columnas en el orden de «De este vehículo»: la aprobada es la referencia de lo distinto. Su `returnTo` va sin filtros (pedirían `useSearchParams()` fuera de `<Suspense>`).

### Cotizaciones privadas

El qué: `docs/COTIZADOR.md` › «Cotizaciones privadas».

- **Quien aprueba o marca final la hace pública aunque no la haya creado;** sólo cambiar la marca por sí sola es de quien la creó. La pantalla pregunta antes.
- **Donde una privada ajena frena algo, se sabe que existe y nada más:** el 42501 de siempre, sin número ni monto; en la cadena de versiones, «oculta». El tablero la cuenta (sin ids ni montos).
- **El interruptor vive en la URL** (`?privada=si`): la hoja nueva se remonta al elegir cliente o vehículo. Un pendiente sin el campo se guarda pública. En la guardada, cambiar la marca o aprobar una privada esperan a que se guarde lo tipeado.
- **Los niveles de acceso y «Quién crea y quién ve» viven en la matriz de Roles:** otra pantalla partiría una misma decisión. «Quién crea y quién ve» es un modal por URL y un cuadro sobre la matriz, no otro permiso ni una grilla rol × origen (no cabe en el celular). Descartados el cuadro a la vista en el bloque y un drawer (escribe al instante).
- **El interruptor y la línea del «⋯» viajan con la hoja:** diferirlos haría parpadear la fila y el menú.

### Papelera

- **Papelera con permiso propio** (`cotizaciones.papelera.purgar`, global); la policy de lotes tiene una rama por tipo sin `else`: un tipo nuevo no hereda claves.
- **Enviar mira ver antes de tomar la fila y después:** quien no la ve recibe lo de una inexistente y nunca espera el candado.
- **Una cotización de la papelera frena la purga de lo que nombra** (su lead, su vehículo en otro lote): el `set null` cambiaría algo que aún se restaura. A una viva, purgar su lead la deja sin cliente.
- **Quién restaura:** quien envió el lote, entero aunque ya no vea alguna; los demás, con `purgar`. Restaurar es todo o nada; purgar no.

## Artes

Lo demás, en las fichas de `artes` y de su editor.

- **Los formatos viven en código, y el PDF en puntos.** Una medida fija, no un catálogo por empresa; otra medida es otro arte.
- **Una ruta por hash no mira de quién es el objeto.** Las RPC validan la forma de la ruta, no el dueño (rompería la segunda subida del mismo archivo); nombrar el de otro exige su sha256.
- **Usos de una imagen en una tabla puente.** Contar leyendo documentos recorrería la tabla; quitar cuenta también las plantillas que no ves, para no romper la de otra persona.
- **Sin auditoría.** Las artes son material de trabajo, no dato del negocio.
- **Una plantilla nace privada.** Hacerla de la empresa es aparte, con «Deshacer»; hacer privada la de otra persona confirma: dejas de verla.
- **«Ver más» por una Server Action.** Son de configuración: sin conteo ni medición; «Mías» sale de la sesión.
- **Caja fija y acciones en el «⋯».** Nada salta; botones a la vista no caben al 200 %.

### El editor de artes

- **Konva, no un lienzo a mano.** Transformar, capas y PNG son un motor 2D; va diferido.
- **El documento es propio (versión 3), no `stage.toJSON()`.** Konva no serializa imágenes y guardaría sus clases; guarda unidades lógicas del formato. Uno más nuevo que la app no se abre: «Recarga».
- **Duplicar en otro formato ancla cada capa a su centro y no toca el tamaño del texto.** Escalar y redondear el texto lo achica en cada ida y vuelta. Sólo entre formatos del mismo tipo; la copia es otra plantilla.
- **A pantalla completa, en su grupo de rutas.** Al cambiar de layout la lista no se conserva: volver la repone desde `sessionStorage`.
- **Tres paneles fijos, a lo Figma.** Nada cambia el tamaño del lienzo. Descartados: paneles flotantes (saltan), inspector en barra contextual (no cabe al 200 %), capas a la derecha (chocan con el inspector).
- **Se guarda con «Guardar» o Ctrl+S, no solo.** Un guardado automático pisaría a otra persona sin que nadie lo decida; el borrador sí se anota solo. El nombre no entra al deshacer.
- **El borrador al abrir:** sobre una versión vieja se ofrece con «Recuperarlos» y «Descartar»: dos salidas, no un toast.

### El editor de artes con datos

- **Los datos reales los arma `src/app`, no un import.** Compartir es `cotizaciones → artes`: lo inverso sería un ciclo. Rutas GET: son lecturas, una Server Action revalidaría.
- **Sin nada elegido, todo es de ejemplo; con un vehículo, todo es real, sin mezclar.** Mezclar mostraría un arte que nunca va a salir. La miniatura sólo con ejemplo: la lista no muestra clientes ni precios; lo elegido es de quien mira, no del arte.
- **Los montos del lienzo van con `formatearMonto`, no con `<Monto>`**: el lienzo es la imagen que se entrega; en el Modo Live, sin moneda.
- **La cotización no tiene «Ninguna»; el lead sí («Ninguno»).** Entra la aprobada o la primera de «De este vehículo». Selects nativos: un menú en el popover sería un segundo nivel.
- **«Vehículo de ejemplo» es un disparador en la barra con su popover**, de medidas fijas por ancho de pantalla, no por contenido: a 1024 px entran «Guardar» y el «⋯». Descartado: tres controles en la barra.
- **Una subasta pasada igual llena su valor**: avisar es de compartir.
- **Dejar la plantilla desde el «⋯» no apila diálogos.** «Reemplazar» confirma primero (nombra la que se elimina) y recién después abre «Nueva plantilla»; la vieja se elimina al crear la nueva, así cancelar no borra nada. Si esa eliminación falla (conflicto), la nueva ya existe: se avisa y se abre igual. «Descartar» olvida lo no guardado al abrir la nueva, no antes. «Deshacer» de «Vaciar» sólo deshace si lo último fue vaciar. Lo que «Eliminar» dice de la por defecto es sólo la de quien mira (`artes_por_defecto` la lee su dueño).

### Las plantillas de arte en PDF

- **El PDF se ve como su lienzo.** Una regla de texto y los mismos TTF (ficha y `docs/LECCIONES.md`); lo mide `e2e/artes-pdf-contra-el-lienzo.spec.ts`, cuyo umbral nunca sube de 3 %.
- **react-pdf nunca baja una URL**: no tendría tope y quedaría en la caché del proceso.
- **«Descargar PDF» del editor es un `POST` de lo que se ve**: como el PNG, también sin guardar. Va con moneda aunque el Modo Live esté encendido: un PDF se manda.
- **El PDF de la cotización usa la plantilla de PDF por defecto**; sin una válida, la tarjeta de siempre. **La hermana no va** (el arte nombra una cotización). Un arte que falla da 500, nunca la tarjeta en silencio.
- **La tira de páginas va abajo en el panel izquierdo, alto fijo, sólo en Carta y A4.** Descartadas: bajo el lienzo (el marco en frío no sabe el formato) y una pestaña (escondería las páginas al trabajar en «Capas»).
- **Una página de un PDF lleva hasta 500 líneas de texto**: un documento válido puede pedir cientos de miles de `<Text>`; una página legible no llega. La que pasa da 422; el lienzo no tiene tope.
- **Los datos de un texto se eligen en un buscador, no en una lista de botones:** con cientos de campos de ficha una lista a la vista es un desplazamiento enorme. `BuscadorDeDatos` (`Popover` + `Command` con el filtro de cmdk apagado, que no dibujaría 500 nodos) filtra con `buscarDatos()`, puro, y dibuja de a 50 con «Ver más»; a la vista, seis atajos fijos (lo que «más usa la empresa» no se mide). «Texto con datos» agrega la capa al elegir el dato —no antes—, así cancelar no deja un texto vacío; dentro del texto de una capa (que se escribe en el lienzo) no hay buscador: es texto plano.
- **«Textos» es un selector y dos secciones montadas.** Alto fijo para la vista previa y el editor, que se desplazan por dentro; el texto que no se ve se esconde con `hidden` en vez de desmontarse, porque desmontarlo perdería su versión y su borrador (`PT409` contra uno mismo).

## Flujos

Firmas, órdenes de validación y pantallas: ficha de `flujos`.

- **Un solo motor de flujos.** Uno por origen y uno de repuestos; tablas hijas con dos FK nullable y CHECK, y una sola `cambiar_fase`.
- **Versión por flujo, no por fila.** Dos personas en el mismo flujo chocan con PT409: aceptable en pantalla de dueño.
- **Inexistente = PT409 «Recarga», no 42501**; el permiso antes del candado: quien no puede no espera ni hace esperar.
- **Mostrar de más es reversible; esconder, no.** Cuentan las unidades en la papelera y las fases jubiladas.
- **Mover sin cambio también mueve la versión**: una regla sola.
- **Requisitos.** `formatos: []` se rechaza (nunca se cumpliría), nulo = todos; al editar se revalida sólo el grupo que cambió.
- **`flujo_fuera_de_regla` es muestra, sólo para quien configura** (≤ 1.000 por fase); no se ensancha a `logistica.ver`.
- **Reglas.** Los nombres humanos viven en TS; la base da mensajes genéricos.
- **«Revisar» avisa y nunca frena**; una invitación sin aceptar cuenta como persona activa.
- **Copiar las fases**: `bloqueante` va tal cual (el destino no tiene unidades); la oferta de transporte no se copia (es de logística).
- **Transiciones.** Cambiar el destino es eliminar y crear; vacía, hereda la lista de la fase destino.
- **Un ítem «Perdido» no frena al vehículo** (`_repuesto_ante_espera`).
- **Tipos de documento.** `proposito` no se edita; un vencimiento inválido se rechaza, no se limpia; apagar `visible_portal_permitido` no oculta lo marcado.
- **La posición de una fase es una sola, del flujo, en rem.** Descartados: por persona (cada uno vería otro flujo), en px (cambia con la letra), dagre o elk (otra dependencia, cruces igual). La atribución de React Flow se oculta (enlace en inglés; la licencia lo permite).
- **El panel del flujo no es modal desde 1024 px**: el diagrama sigue a la vista; bloques a la vista, no «puros acordeones».
- **El panel de una fase va en tres pestañas, con «Reglas» primero** (lo que más se edita). Identidad y Ajustes **son un solo formulario**: partirlo es otra decisión. El aviso de jubilada va sobre las pestañas (es de toda la fase); Reglas va fuera del `key` del formulario para no reiniciarse al subir la versión.
- **Arrastrar mueve, no ordena**: acomodar el dibujo no cambia por dónde pasan los vehículos. **Crear una salida arrastrando el asa, sí:** lo que se espera de un diagrama.
- **Posiciones en lote con la versión del flujo, todo o nada**: la excepción al lote parcial (`.claude/rules/datos.md`); a medias, el dibujo queda partido.

## Logística

Qué se ve: `docs/UX.md` › «Logística: estados propios»; piezas y RPC: ficha de `logistica`; topes: `docs/RENDIMIENTO.md`. Aquí, el porqué.

### La cadena y la unidad

- **Logística siempre en un origen, el último que usaste.** Sin «Todos» ni redirigir; entrar a un vehículo no lo guarda. **La barra la dibuja cada página, no el layout:** un layout no recibe `searchParams` ni se redibuja entre hermanas, y la unidad marca el origen de su vehículo. Descartados: selector compacto (un clic más) y ruta paralela `@barra` (estado frágil). Además:
  - la fila de orígenes va también con uno solo (dice cuál; el esqueleto no cambia de alto);
  - un flujo ilegible deja el origen con reglas nulas (Cadena y Bandeja): mostrar de más se revierte y la base exige regla y permiso;
  - ninguna lista mezcla orígenes (el «Ver todas» de Inicio abre el último), salvo «Buscar en todos los orígenes» de «Dónde está»: buscar una patente sin saber su origen es una tarea real;
  - el transporte de repuestos (sin origen) no sale en Embarques.
- **Tarjetas de alto fijo, no pestañas:** todo de un vistazo y sin desplazar la página a 1440×900 (una pestaña a la vez escondería cuatro de cinco). La forma es CSS de contenedor (mismo DOM, nada salta) y el alto lo pone `src/app`, que sabe cuánto ocupa el marco. Descartados: `useAlMenos` (salta al hidratar) y resúmenes leídos en el navegador (siete viajes).
- **`TARJETA_DEL_HUECO` es un mapa del núcleo**, no de cada área: `repuestos` no conoce las tarjetas y el `Record` exige tarjeta a toda clave nueva. «Dinero» es la palabra de la persona.
- **Resúmenes en el servidor, «Qué falta» en el navegador:** llevarlo al servidor alarga el TTFB sin acortar la tarea de oro; el aviso de un requisito que falta sale de ese último «Qué falta», sin otra consulta.
- **`?hueco=`, `?fase_vista=` e `?historial_*` con `shallow`** (excepción a `ui.md`): un repintado releería los siete resúmenes. En un drawer, `?seccion=` y `?subir=`: `?panel=` cerraría el de afuera.
- **El historial se filtra por `a_fase_id` y `usuario_id`:** la fase de destino distingue cada cambio; un `tipo` sería migrar datos.
- **«La ganamos» es el mover de siempre:** `vehiculo_subasta_ganada` envuelve `cambiar_fase` en una transacción; `cambiar_fase` no se toca.
- **La cadena es una gráfica y no un kanban:** con cientos de miles, una columna con «Ver más» no da un número útil.
- **El número de cada fase es un conteo con tope por índice, no una tabla resumen:** cuesta según las fases, siempre fresco (la demora depende del reloj) y con el alcance de quien mira; una tabla resumen pondría una fila caliente en cada mover (bloqueos, deadlock) y daría totales exactos.
- **«Propios» parte de la cartera:** `_logistica_lo_propio` va `materialized` antes de unirse; unido a la vez, el planificador recorre `vehiculos` entera.
- **Los jobs de alertas no toman candado:** hacer esperar a quien mueve es peor.
- **Bandeja conservadora:** mostrar de más es reversible, esconder no. «Salen hoy» = `zarpe_el` de hoy (un solo zarpe: no se detecta uno atrasado).
- **Las lecturas de la cadena son `security definer`:** las policies preguntan por fila; la definer resuelve el alcance una vez por origen.
- **Inexistente, en papelera o sin acceso: un texto y 42501 hint `acceso`**, nunca cadena vacía; quién movió (PT409) sólo tras el acceso.
- **Mover sin actualización optimista;** `cambiar_fase` toma la unidad `for no key update`.
- **Acciones de «Qué falta» resueltas en la action de la lectura.** Descartados: `mis_permisos` en el navegador (JS y permisos expuestos) y un contexto desde la página.
- **«Revisar» antes que «Subir»:** `por_revisar` cuenta lo subido que cumpliría al aprobarse; sin eso, quien sube vería «Subir» otra vez.
- **Los teléfonos del cliente, por una RPC y no por la RLS de `leads`:** logística llama al cliente sin ver leads. `logistica_cliente_telefonos()` es la única salida del teléfono completo fuera de la cartera: la clave en el origen, la unidad visible y el vehículo en logística («Sin fase» no cuenta); si no, `null`, sin decir por qué. El nombre es texto (la ficha la abre «Relacionados») y en el Live no se dibuja; `estaEnLogistica` sólo evita pedirla.
- **«Pedirlo»:** una tarea, sin tipo de aviso nuevo. La base acota las claves que se buscan (`agenda_quienes_reciben`, `CLAVES_QUE_SE_PIDEN`): si no, se averiguaría quién tiene cualquier permiso. Al responsable se le exige recibir tareas, no la clave.

### Documentos

- **Un objeto y N filas** (≤ 100), ids `md5(p_id || ':' || unidad)::uuid` (reintento idempotente); eliminar es suave y no se deshace; mime y bytes de `storage.objects.metadata`, no del cliente. Quien aprueba puede aprobar lo propio (sin cuatro ojos).
- **Subir: el tipo antes que los archivos;** uno por vez, cortando ante un fallo que se repetiría.
- **El PDF, en `<iframe>` y como icono:** descartado `pdfjs-dist` en la app por su peso.

### Gastos y pagos

- **El tipo de cambio lo elige quien carga;** la base guarda valor e id; moneda→base multiplica, base→moneda divide; en moneda base, 22023.
- **Un pago confirmado no se deshace: se anula** (motivo 1–500); ni `service_role` lo edita (triggers). La «venta» del margen = pagos confirmados.
- **Más de dos decimales es error, mirado antes de asignar:** `numeric(18,2)` redondea en silencio. Gasto ≥ 0, pago > 0; prorrateo en partes iguales, 1–200.
- **Un comprobante se lee por la fila que lo nombra:** por la carpeta, quien ve pagos bajaría comprobantes de gastos.
- **Un pago va sin lead:** `trg_lead_visible` rechazaría al asesor sin acceso.
- **Gestionar la aduana y confirmar pagos son globales:** por origen cambiaría el catálogo y la matriz de Roles.

### Transporte, catálogos y aduana

- **Catálogos propios o compartidos.** Un propio **activo** tapa al compartido de su clave (`_catalogo_clave()`; no `_tabla_referencia_clave()`, que confunde «Puerto-Arica» con «Puerto Arica»). Tapar se calcula, no reescribe: lo guardado se rotula, nunca se vacía. Un propio sí toma la clave de un compartido activo (se guarda el id). Versión por trigger con `greatest(clock_timestamp(), anterior + 1 µs)` sólo si algo cambió; sin actividad. Un compartido pide la clave en cada origen que lo usa (también inactivos, salvo los que lo tapan antes y después del cambio), con el candado de la tabla antes que la fila. La base rechaza lo «de otro origen» (22023) en transporte, oferta, gasto, prorrateo y documento; un compartido tapado sí se acepta. Borrar un origen se lleva sus propios. Prorratear entre orígenes sólo ofrece compartidos que nadie tapa.
- **Catálogos sin eliminar, salvo el tipo de documento sin uso;** orden por número, no flechas (dos escrituras sin transacción).
- **Embarque y contenedor son entidades.** Candados embarque → contenedor → unidad → fila. Entrar a uno existente rechaza lo tipeado distinto de lo suyo (no se pisa un ajeno); renombrar a una clave existente se rechaza (no se funden). Por uuid en todas partes. Sin dígito de control ISO 6346.
- **«Mover el contenedor» a la vista:** en el «⋯» le sumaría un toque a la tarea de oro.
- **El estado del embarque se filtra con tope de recorrido:** es calculado, sin índice.
- **«Dónde viaja» se elige o se crea en un modal:** tipear crearía uno con errata. Con embarque, lo suyo es texto: un campo cambiaría de paso a todos sus vehículos.
- **Mover a otro contenedor se confirma en el mismo modal** («Moverlo»): un `<Confirmar>` encima abriría un modal sobre otro.
- **Aduana:** el canal congela la composición; agregar pide la regla `aduana`, quitar no; `pagada` es de todos los vivos, `faltan` de los vistos.
- **`flujos/pantallas/catalogos-del-flujo.ts` es de cliente:** `pantallas/documentos.ts` trae un Server Component async; los tipos llegan como hijo de servidor.

## Repuestos

Qué se ve: `docs/UX.md` › «Repuestos: proyecto (estados propios)»; la base: ficha de `repuestos`.

- **Sin INSERT directo de proyectos:** se crearía uno de un vehículo que no se ve.
- **Nada se copia del lead al proyecto:** el teléfono quedaría sin enmascarar y el nombre a la vista de quien no ve el lead.
- **«Nuevo lead» es el alta del shell:** una propia duplicaría la verificación y el borrador.
- **«Vender suelto» no registra precio.** Un total que no cabe en `numeric(18,2)` es error de la línea, no un recorte.
- **`pago_registrar_proyecto` es gemela:** no toca la firma de `pago_registrar`.
- **La cotización se numera con `identity`, con huecos:** no es comprobante.
- **La hoja de una cotización no se mueve:** el aviso, bajo «Guardar» en alto reservado. Descartados: pie fijo con total (tapa en el celular) y tabla con encabezados.
- **Los pasos salen del flujo, no de nombres;** el hito va antes de su fase (lo pide para entrar). Descartados: kanban de ítems (arrastrar prohibido) y un asistente por ítem.
- **La hoja nunca se desmonta** (`hidden`): sus filas vivas dan el progreso y lo escrito no se pierde. Se pega sólo la barra de pestañas.
- **Panel del ítem en dos columnas:** apilado obligaría a bajar siete secciones.
- **Ítems en tarjetas, la fila en un drawer de abajo.** Descartados: tabla además, drawer a la derecha (la fila necesita el ancho) y un panel de filtros.
- **Filtrar ítems con `shallow` y `replace`** (excepción a `ui.md`): en el navegador sobre ≤ 200 filas; si otra navegación pisa una letra, se acepta.
- **La ayuda de columna va en `title`:** un `Popover` arrastra Base UI en frío y el `popover` nativo falla en Safari.
- **Sin la fase del vehículo, sin insignia:** «Sin fase» mentiría.
- **Tras un pago se vuelve a pedir la página:** las actions de pagos no revalidan.
- **Un archivo por pago y por compra:** varios pedirían una tabla. Sin campo de archivo nativo ni acordeón.

## Agenda

Lo de cada módulo, en su ficha (`src/modules/<módulo>/CLAUDE.md`); aquí, el porqué.

- **`p_datos`: clave presente = cambio, ausente = no toca, nulo = quita**; desconocida, 22023. Orden: `assert_activo()` → fila `for update` → permiso (42501) → `sin_cambios` → versión (PT409) → cambio.
- **La agenda es una libreta: abre en la hoja del día.** Jornada fija con huecos, como quien anota a mano; descartadas la grilla por duración (frágil al 200 % y en el celular) y la lista continua de días. Un evento puede empezar en el pasado. En el celular los pendientes van debajo de la hoja, sin pestaña.
- **Pendientes en plpgsql con `estado = 'pendiente'` literal**: por PostgREST el estado llega como parámetro y el plan genérico no usa el índice parcial.
- **«Nuevo» de la agenda es el modal de la barra**: uno propio duplicaría el catálogo y el paso de elegir lead.

## Chat

- **`chat_leer` recibe hasta dónde se leyó**: con `clock_timestamp()` marcaría leído un mensaje ajeno de otra transacción con hora anterior.
- **El widget guarda su estado en local, no en la URL**: abrirlo no cambia la pantalla de atrás. En el celular la burbuja es un enlace a `/chat`.
- **«Ya no existe» sólo a quien lo vería vivo** (`chat_menciones_eliminadas`): a los demás, «no puedes ver»; si no, la mención filtraría que algo ajeno existió.
- **Una mención de la agenda abre su panel en `/chat`** (`?evento|tarea|recordatorio=`), no un drawer propio: un solo panel con sus permisos y su `PT409`.
- **Recargar y copiar el enlace, sin librería.** Recargar es `location.reload()` (el `beforeunload` ya pregunta); si copiar falla, un modal con el enlace seleccionado, no un error.

## Notificaciones

- **Repetir un aviso borra el abierto anterior y deja uno nuevo**: si no, el antispam se lo traga.
- **«Ya avisado» de la limpieza es tabla propia**: una columna en `vehiculos` movería `actualizado_en`; un `exists` sobre `notificaciones` se pierde al purgar.
- **El cuerpo no lleva fechas formateadas en SQL**; un mes en texto sale de un arreglo fijo, no de `lc_time`.
- **Web Crypto propio, no `web-push`**: no admite `fetch` inyectado. La privada VAPID vive sólo en la función `push`; Next no firma nada.
- **Correo sin reintentos ni idempotencia**, tope 10 s; el error nunca lleva la clave ni el texto del proveedor. El adaptador es `resend-rest.ts`: `NINGUN_SDK_DE_CORREO` rechaza una ruta `resend`.

## Actividad

- **Cada cambio se lee como frase con su antes → después, y los valores salen de la base ya recortados** (`primer_cambio` de `actividad_listar`). Descartados `actividad_diff` por fila (N+1) y leer `actividad.detalle`. El campo va sin artículo: no se acierta con los del layout.
- **El detalle de un cambio se abre en un drawer** (`?cambio=`, `push`: «atrás» lo cierra), igual esté o no la fila en la página; la fila no cambia de alto y la lista no se mueve.
- **Los filtros de la actividad son chips arriba, a todo el ancho**, con `<select>` nativo; descartado `<FilterShell>` (su panel le quita ancho a la frase).

## Web y portal

### Sitio público

- **Revalidación por cola y job, triggers por sentencia, sin índice único ni `on conflict`**: serializaba las escrituras de vehículos. «Probar» acepta loopback sólo si la base es loopback; lo que resuelve el DNS no se ataja.
- **El editor de guías va a mano sobre Tiptap, sin dependencias nuevas.** Descartados: barra de herramientas fija (manda el texto), `iframe` para el video (HTML ajeno desde la base) y la galería como carrusel (la dibuja el sitio).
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

- **Inicio es la bandeja.** Widgets sólo en `/tablero`; fuera: widgets en Inicio, exportar una gráfica, comparar períodos.
- **Definiciones de Inicio.** «Recordatorios de hoy» incluye los vencidos; «Sin seguimiento» = mi cartera, sin seguimiento y creado hace > 24 h: su enlace va sin `alcance` («míos»); «Personas sin rol» = activa, sin bloqueo y sin rol (un filtro de `equipo_lista()`, no un estado).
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

- **Cuentas del e2e en paralelo.** La dueña primero y las demás a la vez; al borrar, ella al final (la base rechaza una asesora sola en empresa vacía).
- **Una medición que siembra lo suyo vacía su tabla dentro de su transacción revertida.**
- **`db:medir` y `db:medir:volumen` fuera del CI** (`FUERA_DE_CI`): un runner de 2 vCPU los vuelve inestables. Entrar pide runner dedicado y 5 corridas a ≤ 10 % de su mediana.
- **`deno check` fuera del CI**: meter las funciones Deno en lint y typecheck pide una dependencia nueva.
- **Una URL vieja como dato en un test de `shared` no es un enlace**: no prueba una redirección y se queda.
- **`verificar.sh` pasa shellcheck a todo `.sh` que la rama toca, no sólo a `scripts/` y `.claude/hooks/`.** El CI revisa esos dos globs; la sesión revisa lo tocado donde esté, así que un guion fuera de ellos se revisa antes de publicar aunque el CI no lo mire.
