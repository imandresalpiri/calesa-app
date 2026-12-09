# Decisiones

Las decisiones de diseño **vigentes**, por área: lo que una sesión podría deshacer o reabrir si no lo supiera, con su porqué. Si una
decisión cambia, se edita o se quita su viñeta. Las reglas de construcción están en `.claude/rules/*`; el contrato de cada módulo, en su
`CLAUDE.md`; las trampas, en `docs/LECCIONES.md`; la fórmula, en `docs/COTIZADOR.md`.

**Una decisión nueva**, en su área: `- **Título corto.** Qué se eligió y por qué, en una frase (y lo descartado, si evita reabrirlo).`

## Stack y arquitectura

- **Lo descartado del arranque.** TS 7, Biome, husky y Serwist, a propósito; boundaries va con la sintaxis v7 (`policies`): la legacy muere en la v8.
- **Sin paquetes nuevos para lo que se resuelve con lo que hay.** Gráficas en HTML y SVG propio, la cookie del portal con `node:crypto`, el barrido AA por CDP. Sólo entra lo de `scripts/orquestador/dependencias-aprobadas.txt` (`bloquear-peligrosos.sh` frena el descuido, no a quien edita la lista) y sumar una es el último recurso. Actualizar o quitar lo decide la persona.
- **Sin directorio de contactos:** navieras es un catálogo plano y los proveedores, texto en gastos.
- **Componer desde `src/app` por ranuras.** Un módulo no importa otro para dibujar algo ajeno: la página pasa un `ReactNode` o datos serializables.
- **El motor de campos es de `shared`.** Cada módulo conserva su política; `shared` no sabe qué es un lead. En SQL, `_campo_*` no lee tablas.
- **Una regla que vive en SQL y en TS se prueba como espejo.** Los mismos casos en Vitest y en `db:probar`; decide la base; cambiar un lado exige cambiar el otro.
- **Stack local por variables de entorno** (`.env.carril`): no se genera un `config.toml` por worktree.

## Base de datos y permisos

- **Las migraciones son la única fuente.** Sin `supabase/schemas/` declarativo: serían dos fuentes y su diff no lleva policies ni grants.
- **Catálogo de permisos fijo, roles libres.** Unión sin herencia, por origen (`NULL` = todos) y alcance; `dueno` nunca pierde `equipo.*` y un permiso nuevo de `equipo` se le otorga en la misma migración. Un test compara el catálogo de `puede()` con la base.
- **«No existe» y «no la ves» dan el mismo error** (P0002, 42501 o PT409 según el área): no se filtra que existe.
- **Escritura directa bajo RLS en tablas que no otorgan permisos.** FAQs, testimonios (salvo `consent_*`), guías, categorías, tramos, cajas y preferencias van sin RPC; con versión, `.eq('actualizado_en', esperado)` y 0 filas se relee. Sin versión gana la última escritura (`cola_web_asesores`, tramos, cajas: pocas filas, una persona a la vez); no se reabre sin un caso real.
- **Reordenar renumera 0…n−1 y escribe sólo las filas que cambian.** Con todas en 0, intercambiar dos no ordenaría. No es atómico (aceptado); con la lista cortada, mover se apaga con su motivo.
- **La base no guarda secretos para llamar afuera**: dispara con un pase de un uso; las claves viven en Vault o en la función.
- **RLS no esconde claves de un jsonb.** Ocultar un dato exige columna más vista o RPC que recorte.
- **Las funciones `sql` que se inlinean van sin `set search_path`**, con su motivo: un `SET` impide inlinear. `storage_refcount()` conserva `execute` para `authenticated` mientras `quitarSiHuerfano()` corra en el navegador.
- **Advisors en cero con una sola lista de motivos** (`advisors-con-motivo.json`, para PGlite y la base real). Único ERROR admitido: `security_definer_view` de `web`. Las RPC de `anon` van fijadas por `md5(prosrc)`.
- **Un nombre que se elige es un catálogo por contexto** (glosario › «Grupo de campos»). Descartados: `<select>` con gestión aparte (no crea al elegir), `<datalist>` normalizado al guardar (deja «Motor» y «Motores») y grupos editables dentro del editor.
- **El barrido de cada bucket tiene su rama** (los diez): `not exists` por el índice de su columna, no `storage_refcount()` por objeto. **Toda columna de ruta tiene rescate** (`storage_gc_rescatar()`): el archivo que nombra una fila nueva puede estar ya reclamado. Una columna nueva va en la rama y el refcount, con su índice y su rescate (`areas/storage/barandilla.sql`).
- **Los diez buckets en cada `reclamar`, con 2 s de presupuesto y el más atrasado primero**: lo que no entró va primero en la siguiente. Uno tomado por otra pasada se salta.
- **Una miniatura cuenta sólo si su foto existe** en `storage.objects` (o es la foto misma), igual en la rama y en el refcount: si no, quedaría para siempre. La foto se busca con `name collate "C"`, el del índice. La de una plantilla de artes cuenta siempre: no es variante de una foto.
- **El CSV de una importación cuenta hasta que vence su detalle** (`_vida_del_detalle_de_importacion()`, la misma vida de la purga), aunque la fila siga; una terminada o fallida sin `terminada_en` no vence.
- **Documentos y comprobantes cuentan toda fila en el barrido, también la eliminada:** el barrido no decide sobre ellos (siguen por la cola al eliminar o se quedan, hasta que la persona decida). Un comprobante reemplazado, sin fila, sí se barre.

## Interfaz (transversal)

- **Una sola vista por lista, elegida en el servidor** por la cookie `ancho` (o el user-agent); cortes 640/768/1024.
- **Paginación por cursor sin «página N»**: «Los más recientes» o «Creados hasta el …» con «Volver al principio».
- **La columna pegada lleva sombra sólo mientras hay más a la derecha** (`scroll-state`, sin JS). Descartados: `box-shadow` por celda, animación ligada al desplazamiento, un observador (JS) y sombra fija.
- **Reintento sólo al volver la conexión**; con red se ofrece «Reintentar»: no se martilla un servidor caído.
- **Un monto o una cifra desconocidos son nulos, nunca 0** («Sin datos»); una tasa nula nunca es «0 %».
- **Foco visible.** Un token se corrige hacia la tinta en los dos temas, nunca hacia el fondo.
- **El `h1` de un listado es `sr-only`, en el `page.tsx` fuera del `<Suspense>`**: está también cargando y sin permiso.
- **Barrido de accesibilidad por CDP.** 44 px es regla del proyecto (AA pide 24); los blancos chicos conocidos van con su `max` por ruta.
- **Tonos de las papeleras.** «Enviar a la papelera», `outline`; «Purgar», `destructive` y después de «Restaurar».
- **Avisos con acciones** (`.claude/rules/ui.md`): en un lote se listan los motivos, sin acciones; tras «Quitar el vínculo» la papelera se **ofrece**.
- **«Nuevo» de la barra cruza claves, no permisos**: el layout no carga `permisos.ts`. Seguimiento y recordatorio llevan a la **ficha** del lead.
- **«Nuevo» sin botón en la barra, con `Shift+N`:** cada lista ya tiene su «Nuevo …» y la acción rápida repite lo de «Nuevo»; la barra queda para navegar. El modal sigue montado en el marco (la tecla y `?panel=crear` lo necesitan).
- **El menú del perfil es una rejilla de íconos:** «Ver como» abre un submenú con los roles (no caben en una baldosa); la densidad ofrece sólo cómoda y compacta (la «automática» se elige en `/perfil`); el modal de «Copiar el enlace» va fuera del menú, que se desmonta al cerrarse.
- **«Vista y opciones»: popover desde 768 px, hoja inferior por debajo, sin URL.** Es un menú: cerrarlo no navega (se pierde «atrás» en Android). Fuera, las listas con menos de tres opciones y «Día | Semana | Mes» de la agenda. Descartados: modal (tapa el cambio), drawer (pide URL) y `DropdownMenu` (sin `select` accesible).
- **Configuración: un registro único de secciones y sub-rutas** (`secciones.ts`); los grupos son «Grupo de Configuración», no «área».
- **Una sección sin sub-sección índice redirige a la primera que se puede abrir** (cada una pide otro permiso), nunca a la raíz (bucle).
- **Configuración › Leads: ocho tarjetas y dos sub-rutas, «Campos» (otro permiso) y «Formulario de alta» (el editor del acomodo).** Un ítem es un modal **hermano** del de la lista. Descartados: acordeones, pestañas, drawer y el catálogo entero en la tarjeta.
- **La barra de cambios sin guardar** va como hermana con `order-last` si el formulario no cierra la página (`sticky` se pega dentro de su padre) y no frena el «atrás» del navegador: habría que parchear el historial, y eso rompe la vuelta del foco.
- **Los flotantes publican su lugar y la barra superior su alto, y todo lo demás los lee** (`--reserva-flotante-*`, `--alto-de-la-barra`). Excepciones: lo pegado dentro de una caja que se desplaza sola, los modales y los drawers.
- **El origen como centro de la configuración.** Todo lo que depende de un origen vive en su página; no hay secciones Cotización, Flujos, Logística ni Catálogos.
- **La vista previa de la hoja va al costado desde `xl` sólo abierta**: no se abre sola (cuesta, y el e2e corre a 1280 px).
- **El menú de Configuración va en toda página (salvo la de un origen); el inicio vive en `/configuracion/inicio`.** Descartados: pestañas de secciones (desbordan) y sólo migas.
- **El buscador de Configuración lee el registro (`palabras`), no la base**, y no indexa los campos de cada pantalla.
- **Lo que falta en el inicio de Configuración: sólo lo accionable, una línea por origen.** Si la integración no se lee, apibara cuenta como activa.
- **PWA.** `id: '/'` igual que `start_url` (cambiarlo reinstala la app); sin aviso de instalar; los atajos del manifest no se filtran por permiso.
- **El menú lateral se pliega a sólo íconos, por persona y sin animar** (reacomodaría la página en cada cuadro); `title` nativo. Descartados: plegar al pasar el puntero, ancho arrastrable y plegar el del celular.
- **El menú lateral desplegado mide 180 px, en px:** con el texto al 200 % no crece (los nombres se cortan con su `title`). Los avisos salen sobre él.
- **La acción rápida es una de las de «Nuevo», no un atajo libre.** Una elegida que se pierde se ignora sin borrarla, porque el permiso puede volver. Descartado un botón fijo por rol.
- **Atrás y adelante de la barra usan el historial del navegador**; «Adelante» sólo se apaga donde la Navigation API deja saberlo.
- **Las páginas de ajustes son tarjetas resumen que se editan en un modal** (ficha de `shared/ui/tarjetas-de-ajustes`). **Una escritura por modal**: dos encadenadas sobre la misma versión chocan. Descartados: bloques plegables, edición en el lugar y drawer.
- **«Programar próximo contacto» suma un campo y no se pliega**: mostrarlo siempre sugeriría un recordatorio al registrar.
- **El Modo Live oculta la moneda y lo que sus ajustes apagan, nunca el número de lo que se ve.** Lo oculto no se dibuja; el número sin moneda sale de `formatToParts`, nunca recortando texto. Lo copiado o compartido sale completo (va a un cliente).
- **El Modo Live va en una cookie (`modo-live`), no sólo en `localStorage`**: el servidor no dibuja ni manda lo oculto.
- **Con el Modo Live, el marco se achica:** sin campana, sin «Ver como» (nombra los roles) y sin el ítem «Modo Live» del menú del usuario para quien no puede encenderlo.
- **Los listados desplazan la página, con la barra pegada y «Volver arriba»**: una caja que se desplaza por dentro quitaba alto y escondía la página; que los filtros no se vayan lo resuelve `sticky`. La cabecera de una tabla ancha se corre con JS: su desplazamiento de costado impide el `sticky`, y `animation-timeline` traba las pruebas. Fuera: kanban, papeleras, `/actividad` y stock.

### La página del origen en pestañas planas

- **Siete pestañas planas: Fases · Planilla · Hoja · Tarjeta · Campos · Alta · Categorías**, cada una su sub-ruta; «Alta» sólo con `origenes.gestionar`. Descartadas: una pestaña «Fórmulas» con su lista (dos niveles) y editar a pantalla completa.
- **La página va a todo el ancho**, sin el menú de Configuración: las migas hacen de vuelta.
- **Los datos del origen van en un drawer** (`?panel=datos`): se cambian poco.
- **«Para cotizar y mover» se ve en las pestañas, no en una tira** (⚠ en la que falta algo); no mira apibara, que se arregla en Integraciones.
- **Entrar a un origen abre la última pestaña que la persona abrió ahí**; si ya no la abre, la primera que abre; sin ninguna, `fases`.
- **La barra de la fórmula es una sola para Planilla, Hoja y Tarjeta**; cada editor sigue dueño de su estado. «Versiones» vive en la Planilla (en las tres sumaría una lectura a cada una); «Tablas» es un drawer que se lee al abrirlo.

## Equipo

Detalle: ficha de `equipo`; pantallas del Live: `docs/UX.md`.

- **El saludo nunca corta un nombre.** Una primera palabra de más de 12 letras se reconoce contra una lista fija (en el servidor: no viaja) por el prefijo más largo («danielalvarez» da «Daniela»: se corrige en `/perfil`); sin coincidencia, sin nombre. El correo no lo reemplaza.
- **«Visto» en su tabla, no en `visitados`** (la lista corta del buscador): crece por módulo y persona, con techo de 20.000 filas en la RPC (el id no se valida contra su tabla) y purga por la retención de cada persona.
- **Dónde no se marca «visto».** Notificaciones (su «leída» ya lo es), aduana (su fila es una declaración), Inicio, papeleras, listas de configuración, la fila del embarque (sí sus vehículos) y los pendientes de la agenda (son cosas por hacer).
- **«Visto» se lee como un correo.** Sin saber qué se vio (apagado, sin leer, lectura fallida, fuera del tope) no hay marca: nunca una negrita falsa. «Ver como» no registra a nombre del otro.
- **Dominancia sobre la persona.** Bloquear, desbloquear, dar de baja y asignar o quitar roles exigen dominarla (`rol_dominado()`); el rol `dueno` domina a todos. Orden: `_dominancia_tomar()` → permiso → propia → perfil `for update` → dominancia (42501) → estado (PT409). El candado común va primero: lo de quien llama puede cambiar mientras actúa y candados por fila formarían ciclos (40P01); la baja lo toma compartido para que dos corran a la vez. Lo no dominado se ve apagado con motivo, y un error nunca habilita.
- **Los avisos de la matriz de Roles viven en un «!», no en línea**, con `?panel=` propio: en el celular `rol` siempre está.
- **«Ver como» y el Modo Live sólo dibujan.** Recortan `sesion.permisos`; RLS, RPC y `actionClient` siguen con los reales. Por eso los ajustes del Live no pasan por `/actividad` ni exigen dominar a la persona: no otorgan permisos. Con «Ver como», `/perfil` es de sólo lectura.
- **Ajustes del Live: los del rol principal (`roles[0]`), pisados por los propios.** «Ajustes por persona» pide además «Ver el equipo» (`live_personas()` da nombres y correos); `live.configurar` no es un permiso del equipo.
- **La guarda del Live va en cada `page.tsx` y `route.ts`, no en un layout.** Un layout no se redibuja al navegar dentro de su segmento: lo oculto llegaría igual (`scripts/guardas/live-en-las-paginas.test.ts`).
- **Lo que el Live muestra, área por área:** «Sólo nombres» no abre `/leads` (pediría otra lectura grande); las papeleras se ocultan siempre; la tarjeta y lo que se comparte dicen «Cliente» según los ajustes (`clienteDe()` es la única entrada); el tablero, sin «Por origen» si se ven sólo algunos orígenes; la paleta y «Últimos abiertos» buscan leads sólo con «Completo», y vehículos y cotizaciones sólo con todos los orígenes (sus RPC no filtran por origen); los tipos de cambio de la barra, sin moneda y sin lápiz: `empresa` se oculta siempre.
- **La cámara de la ventana nunca se graba ni se sube**; sus ajustes van en `preferencias_usuario` (`live.ventana`). Video siempre 16:9: cargar, fallar y mostrar miden lo mismo.
- **Invitación.** Si el correo falla se muestra el enlace; «Copiar enlace» genera uno nuevo e invalida el anterior.
- **Auth sin variables de la app.** `/auth/callback` acepta `code` (Google) y `token_hash` (correos); el botón de Google sale sólo si `/auth/v1/settings` dice que está encendido.

## Empresa

- **Monedas se ordena por par de monedas.** El par es lo que se compara (descartado agrupar por tipo). La moneda base se elige sólo en Monedas.
- **Asistente de IA: la llamada vive en el servidor de la app, no en una función edge.** El e2e alcanza el proveedor falso del host. Cambiar el origen de la dirección borra la clave: si no, quien gestiona la apuntaría a su servidor. El contador informa, no limita ni factura. El pedido lleva sólo el nombre del perfil, ningún otro dato personal. Los últimos 4 de la clave los lee toda persona activa: no sirven para usarla.
- **Íconos dibujados con Canvas en el navegador, sin `sharp`.**
- **Variantes del logo: el orden por teclado va en el asa (↑ ↓), no en el `KeyboardSensor` de dnd-kit:** el diálogo de Base UI detiene las flechas antes del documento.
- **La barra la elige la empresa.** «En la barra» va en `tipo_cambio_guardar()` (una RPC gemela daría PT409 contra el panel). Con 3 a la vista, reactivar otro marcado no se rechaza: la barra corta en 3 y el panel lo dice.
- **Compartir los tipos de cambio sale del servidor**, con la zona, el locale, el logo y la leyenda de la empresa: texto e imagen dicen lo mismo. Se piden al elegir y se guardan: copiar, descargar y compartir son síncronos con el gesto (Safari no escribe el portapapeles tras un `await`). Con el Live la vista previa va sin moneda, pero «1 USD =» queda: sin él no se sabe de qué tipo es la cifra.
- **Ajustes de cotización aparte.** La vigencia tiene su RPC con `cotizaciones.configurar` sin origen: dos permisos no se mezclan en una RPC.
- **Sitio web: cinco tarjetas en Ajustes y una por documento en Legales.** `web_ajustes_guardar` reemplaza `redes` y `seo` enteras: cada tarjeta manda todas las claves. **El estado de un legal es «Publicada» o «Sin publicar»**: guardar publica; sin borrador ni programación.
- **«Ayuda» del menú lee al abrirse, desde el navegador.** El layout no paga una lectura que casi nadie pide.
- **En Perfil, tocar una fila de la empresa abre el enlace; tocar una propia, la edita al instante.**

## Orígenes

- **«De fábrica», no «de sistema».** Un campo `es_sistema` se dice «De fábrica»; «Sistema» nombra al rol dueño.
- **Los datos clave son del origen.** Los de fábrica los pone un trigger `before insert`, no `origen_crear()`: el seed, los e2e y las pruebas insertan directo. Reactivar un campo no lo vuelve a sumar.
- **Un editor de campos para todo layout** (`<EditorDeCampos>`, orígenes y leads). Las banderas se editan en el panel, nunca con un interruptor en la lista. La `key` del formulario es el campo y la apertura, no la versión: un cambio ajeno no borra lo escrito.
- **Cada catálogo vive en el área que lo usa; Configuración no tiene Catálogos.** Colores y Vigencia, en Orígenes › «Para todos los orígenes»; Niveles de acceso y Quién crea y quién ve, en la matriz de Roles; los de logística y Tipos de documento, en la pestaña Fases; los de repuestos, en `/repuestos/configuracion`; las tablas, en el drawer «Tablas». Descartadas: una página de configuración en Logística y Catálogos como atajo (dos entradas al mismo editor).
- **Las tablas compartidas se editan desde el drawer del origen**, sin página propia; una pide `cotizaciones.configurar` de cada origen que la usa.
- **La lista de orígenes son tarjetas con lo que les falta.** Descartada una tabla compacta: no deja ver las faltas sin ruido.
- **La puesta en marcha es una página por paso, derivada de lo que hay.** La planilla y la tarjeta necesitan el ancho; «Seguir» no guarda ni exige. Descartados: modal o drawer (sin ancho) y una columna `origenes.paso_actual` (se desfasa).

## Vehículos

Qué hace cada pieza: ficha de `vehiculos` y `docs/UX.md`; aquí, el porqué.

- **Una sola situación real, guardada.** La calcula la base (texto con `check`, no enum: bajo RLS un enum no usa el índice); 10 min de desfase son aceptables; lo ambiguo queda «Sin resolver». Fuera del tramo de subasta manda la fase, también sobre el resultado.
- **El resultado vive en la fila** (lo lee el trigger); resolver no mueve la versión: el estado hace de versión.
- **«No ganada» deja de contar** en cadena, bandeja, alertas e inventario, no en el tablero (esconder pagos confirmados sería peor).
- **Los avisos del vehículo al cotizar, en un botón con modal:** una franja empujaría la hoja; el botón vive en la caja fija de la tarjeta. En una guardada, sólo los del recién elegido (no paga esas lecturas al abrir). «Subasta cerrada» sale de la situación real (un vehículo en su fase es lo normal). Refrescar confirma en su renglón (apibara gasta cuota), nunca en el «⋯»; «Reintentar» nunca con la cuota agotada.
- **El inventario filtra por «Subasta» y por «Fase», por separado:** una lista «Situación» repetiría «En subasta» y no cabrían las ventanas del cierre. «Cualquiera» y no «Todas» (se confunde con «Todas las vivas»). Descartados: «Orden» en «Vista y opciones» y botones en la barra (no caben en el celular).
- **Las ventanas del cierre empiezan ahora y sólo traen vivas**: una que cerró no «cierra hoy» aunque el job vaya atrasado. La semana, de lunes a domingo en la zona de la empresa.
- **«Cierre más próximo» y «Ordenar» van siempre por `vehiculos_inventario()`**: PostgREST no ordena por tramos, y un solo predicado parte exacto a los que cumplen del resto. Un filtro rechazado es un error con «Recarga».
- **Al ordenar, las tarjetas son dos rejillas**: en una sola, la línea mediría lo que una tarjeta. «No ganadas» pone arriba las no ganadas.
- **El alta exige el permiso de su contexto** (suelta o desde cotizar): límite de flujo, no de seguridad dura. Descartado crear el vehículo al guardar la cotización: la hoja lo necesita elegido antes.
- **El alta de vehículo es un modal en tarjetas, con su acomodo y su campo activo por origen**, como «Nuevo lead»: cada origen tiene otros campos. Van en una tabla propia con dos versiones, no en `origenes`: no chocan entre sí ni con sus datos. La edición sigue en drawer (abre sobre la lista o la ficha). La hoja de cotizar abre ese mismo modal con su panel cerrado: un alta de decenas de campos no cabe en un panel, y al crear se vuelve a la hoja con el vehículo elegido. Sólo ahí se apaga «Crear» sin red: lo creado se elige en el acto.
- **Fotos hechas en el navegador**, sin optimizador; Storage se borra por cola con ≥ 24 h. Las de subasta, sin job en segundo plano (se reabre con reportes de fotos perdidas).
- **Vitrina: una sola definición de lo público** (`interno.vitrina_vehiculos`); despublicar apaga el destacado. Desde la lista se abre el panel completo de la ficha.
- **Un solo «⋯» del vehículo, con «Cotizar vehículo» primero.** Sin poder editar ese vehículo, apagadas con el motivo; sin la clave en el origen, ocultas (un lector no ve un «⋯» lleno de apagadas).
- **«Ver ficha» abre el «⋯» de la lista, sola y antes de «Cotizar vehículo»,** en todo origen y para todo rol; en la ficha no va. Es un enlace real (abre en otra pestaña), no un `router.push`.
- **Los paneles del «⋯» de la lista se leen en el servidor al abrirse**: el bruto de la subasta no cruza, la galería se redibuja sola y ninguna fila suma hooks ni nodos.
- **Los enlaces por alta son un tope de interfaz, con versión propia en la fila del alta del origen**: la cuota de apibara se cuida por línea y
  cortando la cola (429), no en la base; la edge function no lo lee y `buscarRepetidos` sigue con su tope absoluto de 20. Van en una columna
  propia (no dentro del acomodo): un acomodo de fábrica no los pierde y no chocan con quien acomoda.
- **«Actualizar los datos» es «Refrescar» con confirmación y las fotos que faltan**; su `<Modal>` es propio porque `<Confirmar>` fija «Cancelar».
- **Los avisos llevan rutas resueltas por `src/app`** (`vehiculos` no conoce `logistica` ni `repuestos`); «Ver el proyecto de repuestos» sólo en la ficha: sin otra lectura por página.
- **La zona de una subasta sale del estado del patio** («hora del patio»); sin estado, nunca una inventada.
- **Las fechas de subasta a mano llevan zona**: sin ella se rechazan, para no depender de la hora del servidor; apibara manda sobre lo escrito.
- **Los textos dicen «subasta»**; «apibara», sólo donde se configura.
- **Limpieza automática**: una vez por día desde las 03:00 locales, aviso con 3 días; el interruptor apagado lo borra todo.
- **«Cierre subasta» es columna generada**: PostgREST no ordena por expresión; descartados RPC invocadora e índice de expresión.
- **Sin Zod para `p_filtros`**: las condiciones salen de un esquema validado y la base las valida (`inventario.test.ts` las ata).
- **«Relacionados» se lee con una `security definer` que copia el predicado de las policies**: bajo RLS cada fila paga dos `puede_*` sin tope de recorrido, y la definer cuenta lo oculto sin sus datos. Un lead en limbo cuenta como oculto (sigue frenando vincular). Descartados: pestaña, sección plegada y barra lateral.
- **La ficha del vehículo: izquierda lo que se le muestra a un cliente; derecha sólo ventas**, sin repetir. Subasta y costo van con los componentes de la lista: nada se dice de dos formas. La ficha completa es un modal cuyas fotos no abren el visor. Descartados: tira vertical (no entra al 200 %), puntos, «Ver más» en acordeón, pestañas y tres columnas.
- **Las cotizaciones de las fichas, en una fila de tarjetas**: las últimas 10 y «Ver más» al listado filtrado.
- **Aprobar desde la ficha refresca la página**: el «Costo estimado» se lee en el servidor.
- **La lista abre la ficha; no hay resumen** (`.claude/rules/ui.md` › «Listas»), sin prefetch (cien pedidos). Descartados: «stretched link» (encerrado por la celda `sticky`) y `<a>` que envuelve el `<tr>`.
- **Las tarjetas miden lo mismo sólo con CSS** y son una sola, con la foto arriba (la miniatura al costado no admite chip, casilla ni «⋯»). Descartados alto fijo en rem (falla al 200 %) y medir con JS.

## Leads

### Identidad y alta

- **Teléfono enmascarado también al dueño** fuera de su cartera; el código de país es de la empresa y no se adivina un «+». El número propio nunca se reutiliza.
- **«Extras como el principal» con candado, no índice único**: un índice no abarca dos tablas y los duplicados previos quedan. Apagada, un repetido sólo avisa y un limbo no se nombra; restaurar la mira sólo para el principal.
- **Los choques enmascaran el número**; nombre y enlace sólo de un lead que quien configura ve.
- **Alta rápida**: un `<Modal>` ancho montado que cambia de cuerpo, tarjetas en dos columnas (un drawer no las da) y un solo «Crear lead»; `Ctrl/Cmd+S` guarda y deja el alta para otro; `N` abre lo propio de la pantalla o «Nuevo lead».
- **El primer seguimiento se anota en el panel de la ficha**, no en el alta: un solo redactor. Sin `leads.editar` no se anota al crear.
- **El campo que abre activo se resuelve en el navegador** (la persona → la empresa → el teléfono) con lo de `lead_alta_contexto()`: sin otra lectura.
- **Los teléfonos extra del alta entran por `lead_telefono_guardar`** dentro de `crear_lead`: una sola puerta de validación y nada a medias.
- **«Lead creado» comparte `?panel=` con el alta** y reemplaza su entrada: no conviven y «atrás» vuelve a donde se estaba.
- **El acomodo del alta es una rejilla libre por tarjeta, con los controles en flujo dentro**: mover un campo no recalcula lugares. Nulo es el de fábrica calculado con el layout de hoy, nunca congelado. La base valida la forma, no que las claves existan: lo borrado se salta.
- **Arriba y abajo en el acomodo del alta:** las tarjetas, por grupos de filas como la hoja; los controles, en dos sub-rejillas (van en flujo, sin una fila propia) con lo que sobra en medio. La tarjeta lleva dos datos, su lado y el de sus controles (`alineacion_campos`): son dos preguntas. El esquema lee cualquier texto y rechazan `validarElAcomodo()` y la base: un lado que no se conoce se dibuja arriba y el editor lo marca, sin tumbar el alta.
- **En el editor del acomodo no se quita ningún campo** (se apaga en «Campos»); uno apagado sale al guardar y, encendido, vuelve con su grupo. En «Celular» sólo se mueven los controles (las tarjetas van apiladas).
- **El lienzo del acomodo dibuja siempre los teléfonos extra** (el alta, sólo a quien los carga) y sus controles con ids `muestra-*`: el alta abierta a la vez no pierde el foco.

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

- **El embudo de la ficha se arrastra con mouse y teclado, no con el dedo**: pelearía con el desplazamiento y «Mover a» ya existe. Descartados los conteos por columna (serían totales).
- **La ficha del lead: lo secundario en modales y en el «⋯».** El «⋯» en la fila del nombre (flotando taparía un nombre largo al 200 %); «Ver más» es modal; «Compartir acceso» copia el código (la clave no se conoce después). Descartados: pestañas, mini kanban, acordeones, tres columnas y «Vehículos» aparte de Relacionados.
- **La ficha en dos columnas: la página quieta, cada columna por dentro.** El alto lo sabe el marco compartido, no cada pantalla. Descartadas columnas `sticky`.
- **La ficha del lead lleva el trabajo a la izquierda y los datos a la derecha** (3/5 y 2/5; la del vehículo no cambia): el seguimiento pide ancho. Lo coloca la grilla sin mover el DOM (Tab recorre la derecha antes). Descartados: invertir el DOM y `order` (en el celular los bloques quedarían antes de saber de quién es la ficha).
- **«Tabla | Tarjetas» en `/leads`, igual que en `/vehiculos`**; el kanban es `?vista=embudo`. Las vistas guardadas recuerdan `?vista=` sólo si la persona lo eligió.
- **Las oportunidades de la tarjeta y el nombre del dueño vienen de `leads_de_la_pagina(ids)`, una llamada por página**, no de columnas en `leads_vista` (rehacerla mueve `leads_cartera_vista` y la medición del último contacto). El conteo tiene tope («9+») y sólo cuenta las abiertas de quien mira.
- **La tarjeta mueve su oportunidad en una pista de etapas, sin salir de la lista**: una sola (la del embudo por defecto o la más reciente, de las de quien mira), con `etapaEsperada` en vez de versión; bajo 36 rem no se arrastra («Mover a…»). «+N embudos» abre el bloque de la ficha en un modal, donde «Nueva», «Editar» y perder van a la ficha (ningún modal abre otro). Descartados: un mini kanban en la tarjeta y otra lectura por tarjeta.
- **La tarjeta no dice el país por nombre**: la tabla de países se pide con `import()` y 100 tarjetas no la pagan; el código va en el número.
- **Los datos principales de la ficha: de fábrica, tipo, origen, país y teléfono; se filtran al leer.** «Ninguno» es una elección. Un campo borrado o apagado se salta y no se rellena: así no se redefinen `lead_campo_eliminar` ni `lead_campo_guardar`. A la vista sólo el número propio («N.º 12 · Berta» si es de otra persona: sin el nombre se leería como de quien mira).
- **Los teléfonos de la ficha son de sólo lectura; se editan en el panel**: un solo lugar. «Cambiar el principal» se apaga con algo escrito (mueve la versión).
- **El kanban de `/leads` no se arrastra** («Mover a…»); la lista lleva a la ficha, como en vehículos.
- **El «⋯» del lead llega a otros módulos con `MARCADOR_DE_LEAD`**, sin un pedido por fila. Descartado navegar a la ficha para editar (pierde la lista).
- **Todo lead nuevo nace con su oportunidad base**: basta `leads.crear` (es parte del alta); un adoptado no suma; deshacer una importación ignora la base intacta. La etapa inicial no se quita con bases abiertas.
- **«Nueva oportunidad…» desde el «⋯», con aviso de las que ya tiene** (sólo las que quien mira ve): la persona prefiere no duplicar sin saber. Si no lee, deja «Crear igual».
- **Una oportunidad abierta por lead y embudo, sin índice único parcial**: las duplicadas previas harían caer la migración en la nube. Transferir y guardar etapas no pasan por la guarda (en masa, no crean).
- **El embudo filtrado por lead son lecturas aparte**: `embudo_tablero` no cambia de plan.
- **Anotar o agendar desde la lista sólo por el «⋯»**; al guardar, `router.refresh()` en vez de inventar el dato (la visibilidad la decide la vista). El embudo no relee.
- **El último contacto va en la vista**: una columna por trigger escribiría `leads` en cada seguimiento y no sabría de quien mira. **El listado no se ordena por él**: todos sus caminos van por `creado_en`; para eso están sus filtros, que también ordenan.
- **«Ordenar» son dos lecturas por keyset (los que cumplen y el resto), no un `order by cumple`**: sin índice, ordenaría la tabla entera; cada tramo camina el de hoy. El resto es lo contrario de los filtros con sus nulos (`infra/queries/complemento.ts`), siempre sobre la vista.
- **Con «Ordenar», el resto espera a que termine el recorrido** de un campo con tope (si no, un lead que cumple saldría bajo el separador). Exportar ignora el modo. «Último seguimiento» es relativo (la vista guardada no envejece).
- **«Hace 3 días» siempre con número** (no «ayer»).
- **«Míos» y búsqueda por candidatos**: «todos» por la cartera si es corta (≤ 5.000); nombre desde 3 alfanuméricos.
- **Embudos personales** (3–12 etapas, ≥ 1 ganada y ≥ 1 perdida); transferir lleva las abiertas al del destino; la baja las cancela.
- **Plantillas: null = la de fábrica**; guardar el texto de fábrica tal cual manda null, para que le llegue un cambio futuro.
- **El mensaje del portal rechaza toda `{…}` desconocida**: una errata no sale literal; decide la base, TS es su espejo.
- **Importar CSV no nombra a nadie**; deshacer: sólo lo intacto, 24 h, quien importó.
- **En «Editar lead», «Agregar teléfono» se escribe en su tarjeta y no en un modal**: sería un modal sobre otro, y no es un `<form>` porque
  vive dentro del del lead.
- **La edición no tiene «Otros datos» propio**: `completarElAcomodo()` ya coloca todo campo activo y todo control fijo que el acomodo no
  nombre, así que nada editable queda afuera.
- **Sin conexión, «Guardar cambios» de la edición se apaga**; lo que ya salió y no llegó se reintenta al volver.

## Cotizaciones

Sólo el porqué; el cómo, en `docs/COTIZADOR.md` y las fichas de `cotizaciones` y `src/shared/ui/xcell`.

### Estructura y reglas de base

- **La semilla del cotizador sale de la demo** (`pnpm semilla:cotizador`, sólo lee): sin Storage (el logo, el de fábrica), con sus ids y su publicada activa como v1. Lo que no valide se arregla en `arreglos.mjs`, nunca aflojando un `validar_*`.
- **Áreas y núcleo.** Un área no importa otra y el núcleo no importa áreas (`areas-de-cotizaciones.test.ts`): lo que cruza áreas va por huecos o se compone en `src/app`.
- **Lo que no se ve no viaja.** Grant por columna; las lecturas recortan por nivel sin ser oráculo; un detector sobre `pg_proc` exige registrar toda función que lea contenido. Niveles: sólo estrechan, ver restringido con editar abierto se rechaza, la fórmula sólo viaja con `cotizaciones.configurar`.
- **Buscar: una función aparte, invocadora, una ruta por fuente.** Bajo la RLS el `ilike` sobre `cotizaciones` no usa índice: cada fuente nombra hasta 50 ids (`acotada`) y lee por su índice; el título, por un ayudante definer que sólo nombra lo que quien busca ve. Por autor, las ajenas sólo donde se ve «todos».
- **Título automático o manual.** La base pone el automático (el del vehículo) al crear y en cada guardado: no se confía en el cliente y no sigue a un renombre del vehículo. Sin vehículo el título es manual y obligatorio. Es dato de la cotización: quien la ve lo lee aunque no vea el vehículo.
- **El título se escribe arriba del panel del vehículo;** `vehiculos` no conoce `cotizaciones`: recibe el título resuelto y un hueco.
- **Un solo «⋯» de cotización.** La lista y el orden son del núcleo (`accionesDeCotizacion()`) para el listado y la guardada. El del listado lo decide el servidor (sin permisos al navegador); el de la guardada lo suma cada área desde donde vive. Un solo «Guardar», por portal desde el cierre de la hoja; descartados dos «Guardar» y una barra pegada arriba.
- **Listado.** Página de 50 para toda vista (una tarjeta suma ≈ 40 nodos: 100 no caben en el presupuesto); la base admite 100. Nace en tarjetas y agrupada por vehículo (lo pidió la persona).
- **La agrupada pagina por la cabeza de cada grupo, no por `vehiculos.cotizado_en`:** se perderían grupos de vehículos no visibles, «propios» recorrería ajenos y la fecha no retrocede con la papelera ni sabe de filtros. Con búsqueda se agrupa la página: en la base duplicaría cada fuente.
- **Con «Ordenar», un vehículo cumple si alguna suya cumple**, no su cabeza sin filtros (dejaría abajo lo que «Filtrar» muestra); conteo y modal, de todas: las demás no salen en otro lado.
- **El grupo se abre en un modal de líneas compactas**, no desplegado (mueve y alarga la lista; lo pidió la persona); sin cliente ni «⋯» por línea.
- **El resumen: barra de acciones y cabecera fijas, pestañas con desplazamiento propio.** «De este vehículo» es pestaña, no bloque (empujaría las pestañas fuera de la vista).
- **Tarjeta de la lista.** «Vencida» una sola vez (al pie); el origen como insignia; no repite el vehículo ni dice «Preventa» (sólo marca «Final»). La miniatura sale del PNG, nunca de un WebP (doble compresión).

### La fórmula

- **`HOY()` no se admite** (lo decidió la persona; `hoy_no_soportado`). Si hace falta: un nodo `fecha_cotizacion` congelado con la cotización, con paridad.
- **El SI con condición es `elegir`; el `si` de una bandera no cambia:** ampliarlo lo volvería de dos formas con chequeos cruzados en Zod y SQL. Las dos ramas se evalúan siempre: un SI no vuelve opcional un input (para eso, `condicion` y `requerido_si`).
- **BUSCARV sin nodo propio** (compila a `tabla`/`tramo`). **Mensajes del compilador:** el ejemplo usa el nombre escrito, nunca A1; se simplifican sólo en TS: los de `validar_formula()` espejan la base.
- **Sin «Sugerido: X» junto a un valor modificado** (basta el anillo y ↺).
- **Publicar nunca pisa el borrador.** El ⚙ y revertir publican la N+1 desde la publicada. Candado por origen, compartido por todas sus fórmulas (`formulas:` y después `plantillas:`: un solo orden, el de las carreras). En las RPC del borrador, la validación (lo caro) va fuera del candado.
- **Varias fórmulas por origen, una activa** (`docs/COTIZADOR.md` › «Fórmulas del origen»):
  - La primera publicada de un origen sin activa la activa: si no, un origen nuevo no se cotizaría.
  - Una copia de otro origen queda marcada hasta que sus datos del vehículo existan en el destino; copia la publicada (lo probado) y no los colores (el catálogo es de la empresa).
  - Un trigger cuelga de la de trabajo lo insertado sin fórmula: semilla, pruebas, carreras y e2e insertan directo. Las RPC siempre pasan el id.
  - Activar pide la activa que se vio (la segunda, PT409). Una archivada no se edita ni se desarchiva (se copia); eliminar, sólo la que nunca estuvo activa.
  - Publicar una tabla publica la N+1 de cada fórmula no archivada que la use, no sólo la activa.
  - Planilla, Hoja y Tarjeta escriben en la fórmula de su URL: activar otra con el editor abierto no hace saltar lo escrito. Sus acciones no revalidan (pisaría lo que está a medio tipear).
  - Se eligen en el selector de la barra; descartadas una grilla de tarjetas y una tabla (se parte en el celular).
- **La planilla: A1 a la vista, ids guardados.** `nodo.texto` nunca lleva una celda: insertar o mover filas no reescribe texto. Un solo orden, el de `definicion.nodos`, para que «sólo filas de arriba» sea lo que se ve. Eliminar una fila se rechaza con su motivo (dejaría la tarjeta o la hoja rota). «Publicar…» espera mientras haya cambios sin guardar: publicar algo distinto de lo que se ve es un error de dinero.
- **La planilla a todo el ancho, con la información en un modal;** en el celular y al 200 % se desplaza de costado. Descartados: la columna D junto a Ejemplo (repite la cifra), el costado fijo (quita ancho), convertir en silencio una celda del asesor en valor fijo y un drawer para la información (se lee y se cierra).
- **Escribir sin saber la sintaxis:** las operaciones rápidas insertan el texto con lugares por llenar en vez de un asistente (se aprende mirándolo). La barra va en dos filas fijas: nada salta al escribir. El resultado al lado, sólo con un texto que compila y con alto reservado.
- **«+ Nuevo color» desde la banda, por un hueco** (el área `formula` no importa `diseno`) y en `?color=nuevo`: `?panel=` es el de la banda, debajo.
- **El ⚙ espera la publicada que leyó el panel**, nunca la versión que dibuja la hoja. El de la cabecera: parámetros tipados, no un `jsonb` abierto, y las tres claves juntas (sin normalización que espejar).
- **Los «Decimales» son del nodo y sólo de la vista:** el motor no los lee y lo que no los tiene es «Automático», sin migrar. Se redondea antes de `Intl` (como la base).

### La hoja

- **Las cotizaciones hermanas (la variante en par).** Qué va en par es una regla estática: la hoja no cambia de forma al tipear. La opción la pone la base: un nivel que esconde la variante cotiza igual. Las RPC en par llaman a las de siempre con un ajuste de la transacción: sus firmas las fijan las pruebas. Se guardan juntas sólo si quien mira puede guardar las dos.
- **Vehículo y lead obligatorios: dos libertades por rol y origen** (`cotizaciones.crear.sin_vehiculo`, `.sin_lead`; se suman, sin deny). «Ver como» nunca afloja. El dueño las tiene sin origen: si no, nadie podría concederlas.
- **Pisar un cálculo: lo dice la hoja, no la fórmula** (`docs/COTIZADOR.md` › «Pisar un cálculo»). `sobrescribible` sigue en el contrato y no se migra ninguna. Un pct compartido no se reescribe por la espalda. Aviso en línea, no toast (se pierde). Techo de la hoja: 525 nodos (500 + 5 %); más se recorta.
- **Revisiones:** el diff se compara después de recortar. El cambio de vehículo encabeza la línea (si no, quedaría en «y N más»).
- **La hoja con el aspecto de V1:** el de sus capturas, sin un nodo más por celda ni por sección. La XCell es una línea de alto fijo (ni el estado ni las acciones lo cambian); al editar, toda ella es el campo. Descartados: un alto en px literal (la «Letra» grande o el 200 % lo cortaría), la nota siempre en globo (en el celular no se ve), `<label htmlFor>` (no abre la edición ni elige el lado), la geometría en clases (los bytes crecen con cada celda: va en `xcell.css`) `opacity-50` en la celda apagada (el monto bajaría de AA), las acciones en otra fila (cambia el alto) y una caja en el valor (el foco y el «modificado» son de la celda).
- **La hoja sin el resumen de la derecha.** La cabecera sube a la fila de las barras: la hoja gana ancho y alto. Descartados: las barras dentro de la hoja (se vuelven a montar con cada `key` y pierden el foco), los controles de la cabecera en `src/app` (dependen del estado de la hoja), una grilla con `display: contents` (rompe `@container/hoja`) y la tarjeta flotando al costado. «Vista previa» va fuera del orden de Tab (lo pidió la persona).
- **Arriba de la hoja, dos filas:** barras y pasos en tarjetas iguales, fuera de la `key` de la hoja. La tarjeta del vehículo baja a su lugar en la hoja por un portal a un contenedor estable que se mueve. «Privada» llega por una segunda ranura porque su estado vive en la hoja. «Ver total» es un interruptor: la casilla de `shared` sumaría JS al presupuesto en frío.
- **El total y el paso «Hoja» se explican en un modal.** La ayuda del total es la `descripcion` que trae la fórmula de cada origen (la única que viaja a la hoja), sin texto fijo. «Qué suma» lista sólo lo que la hoja ya dibuja: un concepto sin celda pudo dejarse fuera a propósito (un margen) y el modal se abre también frente al cliente. Quién marcó la final sale de la actividad (`actividad.ver`): no abre una lectura nueva a quien antes no lo veía.
- **La ayuda de una celda es una lista de bloques.** El texto sólo interpreta saltos y `**negrita**`: nada de HTML ni Markdown (no abre una puerta a dibujar lo que escribe quien configura). La forma sin bloques se lee como bloques: las versiones publicadas no se migran. Descartados un botón por tipo y llevar a la Planilla (deja cambios sin guardar).
- **La ayuda en el Live se recorta en el servidor, nunca en el navegador** (`docs/COTIZADOR.md` › «La ayuda en el Live»): con CSS lo oculto viajaría igual. Una fila se reconoce por sus valores enteros: publicar la tabla reescribe sus ids; editar una oculta la vuelve visible y el inspector lo avisa. El Live es una cookie de la app, no un permiso: quien llama a la RPC sin el bloque recibe lo que su nivel ya puede leer.
- **Llenar una celda desde la ayuda es tipear** (con «Deshacer») y toda cifra de sus tablas llena la celda dueña, sin configurar nada; la columna con otra celda configurada que se tipea manda, y si ésa tiene candado cae a la dueña. «Usada» se marca sólo mientras la celda conserve ese valor. Descartados llenar sin cerrar la ayuda (tapa la celda) y elegir la fila entera (llena varias: el error se nota tarde).
- **El catálogo de tablas se revisa sólo al publicar a mano:** si no, una ayuda que nombra una columna quitada trabaría publicar la tabla. Una tabla que sólo nombra una ayuda se lee viva.
- **Editar la tabla desde la ayuda es publicarla entera, sobre la viva**, sólo en la hoja nueva; si cambió desde que se abrió la hoja, sólo se abre. Descartado guardar cada fila (una N+1 por fila).
- **El editor de la hoja da el ancho al lienzo; lo demás se abre cuando hace falta.** El inspector y «Sin lugar en la hoja» son drawers, no modales, y nunca dos a la vez. Con un drawer abierto el lienzo se reajusta al ancho que deja (en vez de desplazarse): ninguna pieza queda debajo y un clic en otra sigue valiendo.

### Diseño, plantilla y tarjeta

El qué: `docs/COTIZADOR.md` › «El diseño de la hoja» y «Plantilla de tarjeta (PDF)»; pantallas, ficha de `cotizaciones`. Aquí, el porqué.

- **La hoja en una rejilla libre.** Posición por sección y por ítem, huecos respetados y nada se corre solo; «Avanzado» es una fila propia. Descartados: posición sólo en secciones o sólo en ítems, intercambiar al soltar (con tamaños distintos habría que empujar), colapsar pieza por pieza (una a 12 columnas pisaría a la vecina), filas vacías que colapsan (se perdería el hueco a propósito) y `react-grid-layout` (dependencia y JS por lo que dnd-kit ya hace; empuja al soltar).
- **Desde 64 rem de hoja manda lo guardado,** no los 16 rem por pieza: ese corte se mide contra la sección y en una laptop ninguna llega, así que una celda de 1 o 2 columnas apilaba toda su rejilla y el ancho elegido no se veía. El costo: una celda de una columna es angosta. Debajo de 64 rem, y en el modal «Avanzado», siguen los 16 rem. El editor abre en «Laptop» desde 1.024 px: en «Celular» no se acomoda nada. Sus vistas anchas siguen la letra del navegador: una laptop con la de siempre.
- **Piezas arriba y abajo: una sola rejilla con una pista del medio,** no dos contenedores: la hoja no suma nodos, los altos, las filas vacías y los bordes del lienzo siguen siendo los de una rejilla, y con todas las piezas de un lado las clases son las de siempre. Se guarda el lado, no otra fila: mover una pieza no cambia su «Va», y quitarlo la devuelve a su lugar. El costo: sin nada que sobre, entre los dos grupos queda un espacio de separación de más.
- **La rejilla se convierte al leerla y no se migra,** tampoco la forma 1 de la tarjeta: una versión publicada es inmutable y una guardada dibuja con la de su `formula_id`. Los editores guardan sólo la forma nueva. Los ids de la conversión son deterministas porque retoques y editor se apoyan en ellos. Las semillas de USA son forma 2 (la 1 no dice el porcentaje de cada cotización); la de oficina, forma 1: la conversión sigue sembrada.
- **La plantilla lee la fórmula con lo que mira `validarPlantilla()`**, no con `esquemaDefinicion`: no se rompe con cada cambio de la fórmula.
- **La tarjeta es una cuadrícula declarativa de listas cerradas.** Colores por clave del catálogo o `auto`, nunca hex ni texto libre (uno se salta el catálogo; el otro podría nombrar cualquier nodo); `auto` nunca es clave. Tope 24 KiB: el doble, a KiB enteros, de la plantilla real más grande. Sin subtotales por grupo: serían dinero calculado fuera de la base.
- **El texto con datos se guarda en partes, no con marcas:** sin parser en dos lenguajes; una sola escritura normalizada, así el tope mide algo real y dos iguales se comparan iguales. Su campo es un `contentEditable` propio (un editor enriquecido pesa decenas de KB) y no se escribe en el lugar: el campo del lienzo es texto plano y perdería los datos.
- **Un solo modelo de dibujo para HTML, PDF e imagen**, con posiciones absolutas: lo único que entienden igual HTML, react-pdf y satori. Ninguno agranda y la página nunca se desplaza de costado. «Vencida» no va en la tarjeta: es aviso de trabajo.
- **Logo y foto pasan a PNG al dibujar, no al subir:** se sirven los ya subidos sin migrar. Un SVG que nombra otro archivo no se dibuja. Sin foto, iniciales: dicen más que una silueta.
- **El asesor de la tarjeta es quien la mira o comparte:** el cliente escribe a quien se la mandó. El teléfono va tal cual (E.164): es lo que abre WhatsApp.
- **El título de la cotización llega por la página, no por `cotizacion_tarjeta`** (la plantilla de la fórmula); los metadatos del PDF no lo llevan: puede nombrar el vehículo.
- **`cotizaciones.moneda_mostrar` y `cotizaciones.plantilla_id` no se usan** y se quitan juntas (`docs/PENDIENTES.md`): no volver a darles uso.
- **El color de una sección no pinta su fondo:** la base sólo garantiza el AA de la tinta sobre el fondo derivado, no del texto de la interfaz.
- **Condiciones y lista de respaldo son datos cerrados, no expresiones:** la tarjeta no tiene motor. El «si no» es obligatorio para que una celda nunca quede indefinida.
- **PDF e imagen sólo en servidor**, por `import()` desde la composición. Geist de `vercel/geist-font` v1.9.2 (OFL 1.1), una copia en `public/fuentes/geist/`. sha256: zip `15f066d58dcb99fb10014a49913009fdaf41e464cfb8851a44b44e593c95d3d8`; Regular `2c460a7a71063e53491f343d44b382267bc0cf496e31db64865f962af3152e68`; SemiBold `01923aa148e5202ae70a2e11b2ab4dc41b80bcc374aedccc913d47bb2f591c06`; Italic `14b65c2dce6eb81a68bee916fed0e63f6d8526400b364cabf166f58e49c71b14`; SemiBoldItalic `5434c3634179082d63c80a4748df2d4ef2632d69c445cf47f2ef2ac101a582b3`; Medium (artes) `e9099e006d4934cae4a8c7d14a1ca2ea724ee2f69f9bdd5b2ffe715baf5524fc`; Bold (artes) `1c24df313b8ddc9550e060cfe5321c6374997f2892880af303b5ded45fed2582`.
- **La imagen de la tarjeta no se guarda:** sería una por persona y cotización, sin tope, invalidada con cada cambio de perfil o permiso; la caché del navegador (ETag, 304) evita redibujar. Una incompleta va `no-store`: nunca se fija una a medias. Se pide a la vista con turno y `eager` (una `lazy` dejaría el turno tomado).
- **En la lista de cotizaciones la imagen comparte; en las fichas abre su visor** (`imagen-de-la-ficha-<id>`) y conservan su botón. La imagen sigue a la oferta «Compartir» del «⋯» (también en Modo Live, que sólo quita la moneda); sin ella no es botón. El «⋯» de la tarjeta lo repite: es el camino sin la imagen.
- **La revisión de un retoque guarda cantidades, no textos** (una página llegaría a ≈ 1 MB). «Retocar» se apaga con la hoja sin guardar (PT409 contra uno mismo). «Volver a la plantilla» pregunta en el pie (no modal sobre modal).
- **El editor de la hoja edita sobre su vista** (los componentes de cotizar, `inert`): se ve como lo verá quien cotiza. El servidor no limita la `definicion` a rótulo y formato: mismo permiso y RPC que la Planilla.
- **Mover una pieza a otra sección avisa el cambio de nivel en vez de prohibirlo.**
- **El lienzo se escala con CSS `zoom`, no `transform: scale`:** puntero y `getBoundingClientRect` coinciden, que es lo que mide dnd-kit.
- **El total y el vehículo son piezas (`total`, `vehiculo`), no un `lugar` aparte:** se mueven como las demás sin otro editor ni índice.
- **El editor de la tarjeta: una barra y un panel en cajón con URL** (dos barras y un panel fijo achican el lienzo). El canal del desplazamiento se reserva por CSS, sólo en esa pantalla.
- **La muestra del panel es el mismo dibujo, recortado.** «Foto del asesor» es una opción más de «Contenido». Sus dos columnas al 200 % salen del tamaño de letra: el cajón crece con ella y una consulta de contenedor no lo nota.
- **El tope real de la cuadrícula son los 24 KiB, no las 1.000 celdas;** una operación se rechaza sólo si pasa un tope **y crece**. Atajos con Alt y por `code`: Ctrl+letra choca con el navegador y Cmd+letra con el sistema.
- **Compartir: las cifras salen del servidor**, de la geometría de la tarjeta de lo guardado, nunca de `valores` sueltos; sin clave propia. `cotizaciones` depende de `artes`, nunca al revés.
- **Compartir en el navegador:** la imagen copiada está lista en PNG antes del toque (Safari pierde el gesto si espera) y se pide al abrir, a la par de los datos (su armado es lo más largo). Tres vistas en una caja de alto fijo (descartadas pestañas y seis botones), fuera de la URL. Vista previa del PDF con el motor de artes (`<iframe>` no existe en el celular; pdf.js pesa cientos de KB). Avisos de a uno en un hueco fijo, nunca un toast (tapa el pie y se va).
- **La vista por defecto de compartir la resuelve el servidor y se fija una vez por apertura.** Viaja con los datos de `…/compartir`: sin otra lectura ni un salto. La de la empresa se escribe por RPC con versión (es de todos); la de la persona es una preferencia más.
- **«Actualizar datos del vehículo» es un ícono al pie, con el toque en un popover y lo que trajo en un aviso.** Consultar gasta cuota: el toque se queda. Toda consulta que escribe vuelve a leer, y hasta entonces la siguiente espera la versión que dejó la anterior: si no, «Reintentar» chocaría con un `PT409` propio.
- **La variante del logo de una celda no se valida al publicar:** quitarla en Empresa rompería la publicada; va el Principal con aviso.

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
- **«Compartir…» del vehículo es otro panel (`compartir-vehiculo`), no el `compartir` con otro `para`:** `para=<id>` sería una cotización o un vehículo según quien lo lea. Abre el mismo modal: con una cotización visible, la aprobada o la más reciente; sin ninguna, en las fotos y con el PDF apagado.
- **El modo del «Costo estimado» va por una RPC invocadora:** PostgREST no llama `_nombre_del_modo()` en un `select`.
- **Comparar vive en el área `aprobada`** (necesita «Aprobar esta») y alinea por sección del diseño: la etiqueta de un grupo de la fórmula no viaja a quien no configura. La aprobada es la referencia de lo distinto.

### Cotizaciones privadas

El qué: `docs/COTIZADOR.md` › «Cotizaciones privadas».

- **Quien aprueba o marca final la hace pública aunque no la haya creado;** sólo cambiar la marca por sí sola es de quien la creó. La pantalla pregunta antes.
- **Donde una privada ajena frena algo, se sabe que existe y nada más:** el 42501 de siempre, sin número ni monto; en la cadena de versiones, «oculta». El tablero la cuenta (sin ids ni montos).
- **El interruptor vive en la URL** (`?privada=si`): la hoja nueva se remonta al elegir cliente o vehículo. Un pendiente sin el campo se guarda pública. En la guardada, cambiar la marca o aprobar una privada esperan a que se guarde lo tipeado.
- **Los niveles de acceso y «Quién crea y quién ve» viven en la matriz de Roles:** otra pantalla partiría una misma decisión. «Quién crea y quién ve» es un modal por URL con un cuadro sobre la matriz, no otro permiso ni una grilla rol × origen (no cabe en el celular).
- **El interruptor y la línea del «⋯» viajan con la hoja:** diferirlos haría parpadear la fila y el menú.

### Papelera

- **Papelera con permiso propio** (`cotizaciones.papelera.purgar`, global); la policy de lotes tiene una rama por tipo sin `else`: un tipo nuevo no hereda claves.
- **Enviar mira ver antes de tomar la fila y después:** quien no la ve recibe lo de una inexistente y nunca espera el candado.
- **Una cotización de la papelera frena la purga de lo que nombra** (su lead, su vehículo en otro lote): el `set null` cambiaría algo que aún se restaura. A una viva, purgar su lead la deja sin cliente.
- **Quién restaura:** quien envió el lote, entero aunque ya no vea alguna; los demás, con `purgar`. Restaurar es todo o nada; purgar no.

## Artes

Lo demás, en las fichas de `artes` y de su editor.

- **Los formatos viven en código, y el PDF en puntos.** Sin catálogo por empresa: otra medida es otro arte.
- **Una ruta por hash no mira de quién es el objeto.** Las RPC validan la forma de la ruta, no el dueño (rompería la segunda subida del mismo archivo); nombrar el de otro exige su sha256.
- **Usos de una imagen en una tabla puente.** Contar leyendo documentos recorrería la tabla; quitar cuenta también las plantillas que no ves.
- **Sin auditoría.** Las artes son material de trabajo, no dato del negocio.
- **Una plantilla nace privada.** Hacerla de la empresa es aparte, con «Deshacer»; hacer privada la de otra persona confirma: dejas de verla.
- **«Ver más» por una Server Action.** Son de configuración: sin conteo ni medición; «Mías» sale de la sesión.
- **Caja fija y acciones en el «⋯».** Nada salta; botones a la vista no caben al 200 %.

### El editor de artes

- **Konva, no un lienzo a mano.** Transformar, capas y PNG son un motor 2D; va diferido.
- **El documento es propio (versión 3), no `stage.toJSON()`.** Konva no serializa imágenes y guardaría sus clases. Uno más nuevo que la app no se abre: «Recarga».
- **Duplicar en otro formato ancla cada capa a su centro y no toca el tamaño del texto.** Escalarlo lo achica en cada ida y vuelta. Sólo entre formatos del mismo tipo; la copia es otra plantilla.
- **A pantalla completa, en su grupo de rutas.** Al cambiar de layout la lista no se conserva: volver la repone desde `sessionStorage`.
- **Tres paneles fijos, a lo Figma.** Nada cambia el tamaño del lienzo. Descartados: paneles flotantes (saltan) e inspector en barra contextual (no cabe al 200 %).
- **Se guarda con «Guardar» o Ctrl+S, no solo.** Un guardado automático pisaría a otra persona sin que nadie lo decida; el borrador sí se anota solo. El nombre no entra al deshacer.
- **El borrador al abrir:** sobre una versión vieja se ofrece con «Recuperarlos» y «Descartar»: dos salidas, no un toast.

### El editor de artes con datos

- **Los datos reales los arma `src/app`, no un import.** Compartir es `cotizaciones → artes`: lo inverso sería un ciclo. Rutas GET: son lecturas, una Server Action revalidaría.
- **Sin nada elegido, todo es de ejemplo; con un vehículo, todo es real, sin mezclar.** Mezclar mostraría un arte que nunca va a salir. La miniatura sólo con ejemplo: la lista no muestra clientes ni precios; lo elegido es de quien mira, no del arte.
- **Los montos del lienzo van con `formatearMonto`, no con `<Monto>`**: el lienzo es la imagen que se entrega; en el Modo Live, sin moneda.
- **La cotización no tiene «Ninguna»; el lead sí («Ninguno»).** Entra la aprobada o la primera de «De este vehículo». Selects nativos: un menú en el popover sería un segundo nivel.
- **«Vehículo de ejemplo» es un disparador en la barra con su popover**, de medidas fijas: a 1024 px entran «Guardar» y el «⋯». Descartado: tres controles en la barra.
- **Una subasta pasada igual llena su valor**: avisar es de compartir.
- **Dejar la plantilla desde el «⋯» no apila diálogos.** «Reemplazar» confirma y recién después abre «Nueva plantilla»; la vieja se elimina al crear la nueva, así cancelar no borra nada (si falla, se avisa y la nueva se abre igual). «Descartar» olvida lo no guardado al abrir la nueva, no antes. «Deshacer» de «Vaciar» sólo deshace si lo último fue vaciar.

### Las plantillas de arte en PDF

- **El PDF se ve como su lienzo.** Una regla de texto y los mismos TTF (ficha y `docs/LECCIONES.md`); lo mide `e2e/artes-pdf-contra-el-lienzo.spec.ts`, cuyo umbral nunca sube de 3 %.
- **react-pdf nunca baja una URL**: no tendría tope y quedaría en la caché del proceso.
- **«Descargar PDF» del editor es un `POST` de lo que se ve**: como el PNG, también sin guardar. Va con moneda también en el Live: un PDF se manda.
- **El PDF de la cotización usa la plantilla de PDF por defecto**; sin una válida, la tarjeta de siempre. **La hermana no va** (el arte nombra una cotización). Un arte que falla da 500, nunca la tarjeta en silencio.
- **La tira de páginas va abajo en el panel izquierdo, alto fijo, sólo en Carta y A4.** Descartadas: bajo el lienzo y una pestaña.
- **Una página de un PDF lleva hasta 500 líneas de texto**: un documento válido puede pedir cientos de miles de `<Text>`. La que pasa da 422; el lienzo no tiene tope.
- **Los datos de un texto se eligen en un buscador, no en una lista de botones:** hay cientos de campos. Dibuja de a 50 (cmdk dibujaría 500 nodos); a la vista, seis atajos fijos (lo que «más usa la empresa» no se mide). «Texto con datos» agrega la capa al elegir el dato, así cancelar no deja un texto vacío.
- **«Textos» es un selector y dos secciones montadas.** El que no se ve se esconde con `hidden`: desmontarlo perdería su versión y su borrador (`PT409` contra uno mismo).

## Flujos

Firmas, órdenes de validación y pantallas: ficha de `flujos`.

- **Un solo motor de flujos.** Por origen, uno de logística y uno de repuestos, más «Sin vehículo»; tablas hijas con dos FK nullable y CHECK, y una sola `cambiar_fase`.
- **El flujo de repuestos de un origen va en `origen_repuestos_id`:** en `origen_id`, todo lo que une por él sin mirar el ámbito duplicaría filas.
- **Las fases de repuestos de un origen piden `flujos.configurar` ahí, como las de logística;** «Usa repuestos», `origenes.gestionar`; `repuestos.configurar`, sólo «Sin vehículo», los catálogos y el cotizador.
- **Una espera nueva mira el otro flujo de su mismo origen;** «Sin vehículo» no las admite. Las guardadas no se revalidan.
- **Versión por flujo, no por fila.** Dos personas en el mismo flujo chocan con PT409: aceptable.
- **Inexistente = PT409 «Recarga», no 42501**; el permiso antes del candado: quien no puede no espera ni hace esperar.
- **Mostrar de más es reversible; esconder, no:** cuentan la papelera y las fases jubiladas.
- **Mover sin cambio también mueve la versión**: una regla sola.
- **Requisitos.** `formatos: []` se rechaza (nunca se cumpliría), nulo = todos; al editar se revalida sólo el grupo que cambió.
- **`flujo_fuera_de_regla` es muestra, sólo para quien configura** (≤ 1.000 por fase); no se ensancha a `logistica.ver`.
- **Reglas.** Los nombres humanos viven en TS; la base da mensajes genéricos.
- **«Revisar» avisa y nunca frena**; una invitación sin aceptar cuenta como persona activa.
- **Copiar las fases**, dentro de un ámbito: `bloqueante` va tal cual (el destino no tiene unidades); la oferta de transporte no se copia y una espera se salta con su motivo.
- **Transiciones.** Cambiar el destino es eliminar y crear; vacía, hereda la lista de la fase destino.
- **Un ítem «Perdido» no frena al vehículo** (`_repuesto_ante_espera`).
- **Tipos de documento.** `proposito` no se edita; un vencimiento inválido se rechaza, no se limpia; apagar `visible_portal_permitido` no oculta lo marcado.
- **La posición de una fase es una sola, del flujo, en rem.** Descartados: por persona (cada uno vería otro flujo), en px (cambia con la letra), dagre o elk. La atribución de React Flow se oculta (la licencia lo permite).
- **El panel del flujo no es modal desde 1024 px**: el diagrama sigue a la vista.
- **El panel de una fase va en tres pestañas, con «Reglas» primero** (lo que más se edita). Identidad y Ajustes **son un solo formulario**.
- **Arrastrar mueve, no ordena**: acomodar el dibujo no cambia por dónde pasan los vehículos. **Crear una salida arrastrando el asa, sí:** lo que se espera de un diagrama.
- **Posiciones en lote con la versión del flujo, todo o nada**: la excepción al lote parcial (`.claude/rules/datos.md`); a medias, el dibujo queda partido.

## Logística

Qué se ve: `docs/UX.md` › «Logística: estados propios»; piezas y RPC: ficha de `logistica`; topes: `docs/RENDIMIENTO.md`. Aquí, el porqué.

### La cadena y la unidad

- **Logística siempre en un origen, el último que usaste.** Sin «Todos» ni redirigir; entrar a un vehículo no lo guarda. **La barra la dibuja cada página, no el layout** (no recibe `searchParams`). Descartados: selector compacto (un clic más) y ruta paralela `@barra`. Además:
  - la fila de orígenes va también con uno solo (dice cuál; el esqueleto no cambia de alto);
  - un flujo ilegible deja el origen con reglas nulas: mostrar de más se revierte y la base exige regla y permiso;
  - ninguna lista mezcla orígenes, salvo «Buscar en todos los orígenes» de «Dónde está»: buscar una patente sin saber su origen es una tarea real;
  - el transporte de repuestos (sin origen) no sale en Embarques.
- **En laptop las tarjetas miden su contenido** (`unidad-en-laptop`, tres columnas desde 60 rem **de la unidad**: su columna sola no llega a 60 y en dos no entran a 1366×768). No saltan porque cada esqueleto reserva las líneas que dirá su resumen.
- **Tarjetas de alto fijo, no pestañas:** todo de un vistazo a 1440×900 (una pestaña escondería cuatro de cinco). La forma es CSS de contenedor y el alto lo pone `src/app`, que sabe cuánto ocupa el marco. Descartados: `useAlMenos` (salta al hidratar) y resúmenes leídos en el navegador (siete viajes).
- **`TARJETA_DEL_HUECO` es un mapa del núcleo**, no de cada área: el `Record` exige tarjeta a toda clave nueva.
- **Resúmenes en el servidor, «Qué falta» en el navegador:** llevarlo al servidor alarga el TTFB sin acortar la tarea de oro.
- **`?hueco=`, `?fase_vista=` e `?historial_*` con `shallow`** (excepción a `ui.md`): un repintado releería los siete resúmenes. En un drawer, `?seccion=` y `?subir=`: `?panel=` cerraría el de afuera.
- **«Qué falta»: renglones fijos y un solo modal** que se aparta ante otra capa: nada salta ni se apila.
- **El botón del renglón dice el destino, no la acción de la salida** (que queda en el modal): «a dónde pasa» se entiende sin conocer el flujo. Una fase final **con** salidas las sigue ofreciendo: esconderlas dejaría sin cómo moverla.
- **El historial se filtra por `a_fase_id` y `usuario_id`:** la fase de destino distingue cada cambio; un `tipo` sería migrar datos.
- **«La ganamos» es el mover de siempre:** `vehiculo_subasta_ganada` envuelve `cambiar_fase` en una transacción; `cambiar_fase` no se toca.
- **La cadena es una gráfica y no un kanban:** con cientos de miles, una columna con «Ver más» no da un número útil.
- **El número de cada fase es un conteo con tope por índice, no una tabla resumen:** siempre fresco (la demora depende del reloj) y con el alcance de quien mira; la tabla pondría una fila caliente en cada mover (deadlock) y daría totales exactos.
- **«Propios» parte de la cartera:** `_logistica_lo_propio` va `materialized` antes de unirse; unido a la vez, el planificador recorre `vehiculos` entera.
- **Los jobs de alertas no toman candado:** hacer esperar a quien mueve es peor.
- **Bandeja conservadora** (mostrar de más se revierte). «Salen hoy» = `zarpe_el` de hoy (un solo zarpe: no se detecta uno atrasado).
- **Las lecturas de la cadena son `security definer`:** las policies preguntan por fila; la definer resuelve el alcance una vez por origen.
- **Inexistente, en papelera o sin acceso: un texto y 42501 hint `acceso`**, nunca cadena vacía; quién movió (PT409) sólo tras el acceso.
- **Mover sin actualización optimista;** `cambiar_fase` toma la unidad `for no key update`.
- **«Estado» del ítem separa el paso de la cotización:** la fase «Por cotizar» y la cotización al cliente comparten palabras. La cotización sale de sus líneas (aceptada, o el último borrador), no del precio; toda fase final se trata igual, porque nada en la base distingue «Perdido».
- **Acciones de «Qué falta» resueltas en la action de la lectura.** Descartados: `mis_permisos` en el navegador (JS y permisos expuestos) y un contexto desde la página.
- **«Revisar» antes que «Subir»:** `por_revisar` cuenta lo subido que cumpliría al aprobarse; sin eso, quien sube vería «Subir» otra vez.
- **Los teléfonos del cliente, por una RPC y no por la RLS de `leads`:** logística llama al cliente sin ver leads. `logistica_cliente_telefonos()` es una de las dos salidas del teléfono completo fuera de la cartera (la otra, la ficha por trabajo): la clave en el origen, la unidad visible y el vehículo en logística («Sin fase» no cuenta); si no, `null`, sin decir por qué. En el Live el nombre no se dibuja.
- **La ficha del cliente por trabajo, derivada y por RPC:** `lead_ficha_por_trabajo()` calcula la razón en cada lectura (un vehículo del lead en logística o un proyecto de repuestos abierto, con la clave): no se escribe la cartera y el acceso se va solo. Descartada una policy de lectura en `leads`: abriría el lead en listados, búsqueda y toda RPC invocadora, y la RLS no esconde columnas. Ninguna escritura acepta este acceso (F7 de `areas/leads/ficha-por-trabajo.sql`).
- **«Pedirlo»:** una tarea, sin tipo de aviso nuevo. La base acota las claves que se buscan (`agenda_quienes_reciben`, `CLAVES_QUE_SE_PIDEN`): si no, se averiguaría quién tiene cualquier permiso. Al responsable se le exige recibir tareas, no la clave.

### Documentos

- **Un objeto y N filas** (≤ 100), ids `md5(p_id || ':' || unidad)::uuid` (reintento idempotente); eliminar es suave y no se deshace; mime y bytes de `storage.objects.metadata`, no del cliente. Quien aprueba puede aprobar lo propio (sin cuatro ojos).
- **Subir: el tipo antes que los archivos;** uno por vez, cortando ante un fallo que se repetiría.
- **El PDF, en `<iframe>` y como icono:** descartado `pdfjs-dist` en la app por su peso.
- **La vista previa mide siempre lo mismo (`altoFijo` del `<Modal>`) y el visor absorbe lo que sobra:** el pie existe sólo si hay que revisar y nada reserva alto vacío. Descartado un pie de alto reservado.

### Gastos y pagos

- **El tipo de cambio lo elige quien carga;** la base guarda valor e id; moneda→base multiplica, base→moneda divide; en moneda base, 22023.
- **Un pago confirmado no se deshace: se anula** (motivo 1–500); ni `service_role` lo edita (triggers). La «venta» del margen = pagos confirmados.
- **Más de dos decimales es error, mirado antes de asignar:** `numeric(18,2)` redondea en silencio. Gasto ≥ 0, pago > 0; prorrateo en partes iguales, 1–200.
- **Un comprobante se lee por la fila que lo nombra:** por la carpeta, quien ve pagos bajaría comprobantes de gastos.
- **Un pago va sin lead:** `trg_lead_visible` rechazaría al asesor sin acceso.
- **Gestionar la aduana y confirmar pagos son globales:** por origen cambiaría el catálogo y la matriz de Roles.

### Transporte, catálogos y aduana

- **Catálogos propios o compartidos.** Un propio **activo** tapa al compartido de su clave (`_catalogo_clave()`; no `_tabla_referencia_clave()`, que confunde «Puerto-Arica» con «Puerto Arica»). Tapar se calcula, no reescribe: lo guardado se rotula, nunca se vacía. Un propio sí toma la clave de un compartido activo. Un compartido pide la clave en cada origen que lo usa (también inactivos, salvo los que lo tapan antes y después del cambio), con el candado de la tabla antes que la fila. La base rechaza lo «de otro origen» (22023) en transporte, oferta, gasto, prorrateo y documento; un compartido tapado sí se acepta. Prorratear entre orígenes sólo ofrece compartidos que nadie tapa.
- **Catálogos sin eliminar, salvo el tipo de documento sin uso;** orden por número, no flechas (dos escrituras sin transacción).
- **Embarque y contenedor son entidades.** Candados embarque → contenedor → unidad → fila. Entrar a uno existente rechaza lo tipeado distinto de lo suyo (no se pisa un ajeno); renombrar a una clave existente se rechaza (no se funden). Por uuid en todas partes. Sin dígito de control ISO 6346.
- **«Mover el contenedor» a la vista:** en el «⋯» le sumaría un toque a la tarea de oro.
- **El estado del embarque se filtra con tope de recorrido:** es calculado, sin índice.
- **«Dónde viaja» se elige o se crea en un modal:** tipear crearía uno con errata. Con embarque, lo suyo es texto: un campo cambiaría de paso a todos sus vehículos.
- **Mover a otro contenedor se confirma en el mismo modal** («Moverlo»): un `<Confirmar>` encima abriría un modal sobre otro.
- **Aduana:** el canal congela la composición; agregar pide la regla `aduana`, quitar no; `pagada` es de todos los vivos, `faltan` de los vistos.
- **`flujos/pantallas/catalogos-del-flujo.ts` es de cliente:** `pantallas/documentos.ts` trae un Server Component async.

## Repuestos

Qué se ve, en `docs/UX.md`; la base, en la ficha de `repuestos`.

- **Sin INSERT directo de proyectos:** crearía uno de un vehículo que no se ve.
- **El proyecto guarda su flujo al crearse (`flujo_id`):** si su vehículo cambia de origen, va a la papelera o se purga, los ítems siguen en su fase; vale aun sin ver el vehículo.
- **«Usa repuestos» apagado sólo frena crear:** lo abierto sigue entero hasta cerrarse.
- **Un origen por vez (`?origen=`):** con fases distintas no hay tablero común. «Stock» suma el apagado con stock (no se vería); reasignar busca en todos.
- **Nada se copia del lead al proyecto:** el teléfono quedaría sin enmascarar y el nombre a la vista de quien no ve el lead.
- **«Nuevo lead» es el alta del shell:** una propia duplicaría la verificación y el borrador.
- **El alta lee `vehiculos_inventario` por origen y une en el navegador:** una RPC propia repetiría RLS e índices.
- **«Vender suelto» no registra precio.** Un total que no cabe en `numeric(18,2)` es error de la línea, no un recorte.
- **`pago_registrar_proyecto` es gemela:** no toca la firma de `pago_registrar`.
- **La cotización se numera con `identity`, con huecos:** no es comprobante.
- **La hoja de una cotización no se mueve:** el aviso, bajo «Guardar» en alto reservado. Descartados: pie fijo con total (tapa en el celular) y tabla.
- **Los pasos salen del flujo, no de nombres;** el hito va antes de su fase (lo pide para entrar). Descartados: kanban de ítems (arrastrar prohibido) y un asistente por ítem.
- **La hoja nunca se desmonta** (`hidden`): sus filas vivas dan el progreso y lo escrito no se pierde. Se pega sólo la barra de pestañas.
- **Panel del ítem en dos columnas:** apilado, habría que bajar siete secciones.
- **Ítems en tarjetas, la fila en un drawer de abajo.** Descartados: tabla y drawer a la derecha (la fila necesita el ancho).
- **Filtrar ítems con `shallow` y `replace`** (excepción a `ui.md`): en el navegador sobre ≤ 200 filas; si otra navegación pisa una letra, se acepta.
- **La ayuda de columna va en `title`:** un `Popover` arrastra Base UI en frío y el `popover` nativo falla en Safari.
- **«Abiertos» ordena aun siendo el valor por defecto:** si no, «Ordenar» no haría nada.
- **Sin la fase del vehículo, sin insignia:** «Sin fase» mentiría.
- **Tras un pago se repide la página:** las actions de pagos no revalidan.
- **Un archivo por pago y compra:** varios pedirían una tabla.
- **«Agregar ítem» es un formulario corto, no una hoja:** «Agregar y seguir» conserva sólo lo común de la tanda. Sin aviso (taparía un campo en el celular; lo dice el contador) ni precio.
- **«Publicar cambios» de la fórmula de repuestos no usa la barra de cambios sin guardar**: publicar suma una versión.

## Agenda

Lo de cada módulo, en su ficha (`src/modules/<módulo>/CLAUDE.md`); aquí, el porqué.

- **`p_datos`: clave presente = cambio, ausente = no toca, nulo = quita**; desconocida, 22023. Orden: `assert_activo()` → fila `for update` → permiso (42501) → `sin_cambios` → versión (PT409) → cambio.
- **La agenda es una libreta: abre en la hoja del día.** Jornada fija con huecos; descartadas la grilla por duración (frágil al 200 %) y la lista continua. Un evento puede empezar en el pasado. En el celular los pendientes van debajo de la hoja, sin pestaña.
- **Pendientes en plpgsql con `estado = 'pendiente'` literal**: como parámetro de PostgREST, el plan no usa el índice parcial.
- **«Nuevo» de la agenda es el modal de la barra**: uno propio duplicaría el catálogo y el paso de elegir lead.

## Chat

- **`chat_leer` recibe hasta dónde se leyó**: con `clock_timestamp()` marcaría leído un mensaje ajeno de otra transacción con hora anterior.
- **El widget guarda su estado en local, no en la URL**: abrirlo no cambia la pantalla de atrás. En el celular la burbuja es un enlace a `/chat`.
- **«Ya no existe» sólo a quien lo vería vivo** (`chat_menciones_eliminadas`): a los demás, «no puedes ver»; si no, la mención filtraría que algo ajeno existió.
- **Una mención de la agenda abre su panel en `/chat`** (`?evento|tarea|recordatorio=`), no un drawer propio: un solo panel con sus permisos y su `PT409`.
- **Recargar y copiar el enlace, sin librería.** Recargar es `location.reload()`; si copiar falla, un modal con el enlace seleccionado, no un error.

## Notificaciones

- **Repetir un aviso borra el abierto anterior y deja uno nuevo**: si no, el antispam se lo traga.
- **«Ya avisado» de la limpieza es tabla propia**: una columna en `vehiculos` movería `actualizado_en`; un `exists` sobre `notificaciones` se pierde al purgar.
- **El cuerpo no lleva fechas formateadas en SQL**; un mes en texto sale de un arreglo fijo, no de `lc_time`.
- **Web Crypto propio, no `web-push`**: no admite `fetch` inyectado. La privada VAPID vive sólo en la función `push`; Next no firma nada.
- **Correo sin reintentos ni idempotencia**, tope 10 s; el error nunca lleva la clave ni el texto del proveedor. El adaptador es `resend-rest.ts`: `NINGUN_SDK_DE_CORREO` rechaza una ruta `resend`.

## Actividad

- **Cada cambio se lee como frase con su antes → después, y los valores salen de la base ya recortados** (`primer_cambio` de `actividad_listar`). Descartado `actividad_diff` por fila (N+1).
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

- **Inicio es la bandeja.** Sólo los bloques: el saludo va en la barra y a `/tablero` se llega por el menú del perfil. Widgets sólo en `/tablero`; fuera: widgets en Inicio, exportar una gráfica, comparar períodos.
- **La disposición de Inicio se aplica en el navegador y guarda por una action que revalida `/`**: se ve sin red, y un `router.refresh()` lo descartaría el cierre del modal (cambia la URL). Lo de un bloque que el rol ya no deja ver se conserva: «Ver como» no borra nada.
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
- **`verificar.sh` pasa shellcheck a todo `.sh` que la rama toca**, también fuera de los dos globs que mira el CI: si no, un guion fuera de ellos no lo revisa nadie.
