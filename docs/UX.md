# Experiencia de uso — importadora

Reemplaza planillas de Excel por asesor, WhatsApp entre áreas y el prototipo `ip`. Regla: ninguna tarea de oro puede ser más lenta que la
planilla que reemplaza.

## Roles

Roles libres (los crea el dueño); la interfaz se arma por **permisos**, nunca por nombre de rol. Perfiles de referencia → su inicio:

- **Asesor** (escritorio y celular): leads, cotizaciones, turnos web → recordatorios de hoy, turnos sin confirmar, leads sin seguimiento.
- **Logística** (celular en puerto o aduana): flujo, documentos, embarques, aduana → trabados, documentos por aprobar, demoras.
- **Repuestos:** proyectos, ítems, compras, stock → ítems por mover, esperas que destraban vehículos.
- **Dueño / admin:** configura, métricas, conflictos → tablero operativo. **RRHH / equipo:** alta, roles, bloqueo y baja → Equipo.

## Tareas de oro

Cada meta la hace cumplir su e2e, en escritorio y celular.

- **1. Registrar lead y anotar un seguimiento** (asesor, ~30/día): ≤ 25 s desde `N` hasta el lead y su primer seguimiento guardados, sólo
  con el teclado; duplicado detectado al terminar de tipear el teléfono. `e2e/leads-alta.spec.ts`. Nunca: un lead con teléfono ajeno;
  perder lo tipeado.
- **2. Cotizar un vehículo para un lead** (asesor, ~15/día): ≤ 90 s con link de subasta o vehículo del inventario; toda celda editable
  con teclado; PDF en 1 clic. `e2e/cotizar-tarea-de-oro.spec.ts` (la hoja), `…-enlace` (subasta), `…-cliente` (elegido o creado con «+»),
  `…-recorrido` (del listado al PDF, dos cuentas). Nunca: guardar con una constante vencida sin saberlo; un total que no cuadre.
- **3. Mover vehículos de fase con documentos** (logística, ~40/día): mover 1 en ≤ 15 s; llegada de un contenedor de 8 en ≤ 60 s; ver
  _antes_ de confirmar qué falta en cada uno. `e2e/logistica-tarea-de-oro.spec.ts` (1 desde la cadena, KLM 13,9 s; el contenedor desde
  `/logistica/embarques`). Nunca: mover sin el documento bloqueante; perder un archivo subido; pisar el cambio de otro.
- **4. Atender un turno de la web y dar acceso al portal** (asesor, ~5/día): «Contacté» en 2 toques en el celular (1 desde Inicio,
  `e2e/web-turno.spec.ts`); portal desde la ficha en ≤ 30 s sólo con teclado (`e2e/leads-portal-acceso.spec.ts`). Nunca: un turno que
  vence sin aviso (queda «Vencido» en Inicio y avisa en `/notificaciones`); un código que no se pueda dictar.

### Flujo 1 — Registrar lead y seguimiento

1. `N` (si la pantalla no tiene «nuevo» propio), o «Nuevo» / `Shift+N` → «Lead» → modal ancho `?panel=nuevo-lead`, al instante (lee del
   navegador); **un solo modal**, los estados cambian dentro (`e2e/leads-alta-un-modal.spec.ts`). Foco en el **campo que abre activo**.
2. Teléfono completo (400 ms) → `verificar_telefono`: mío, de otro (sólo quién) o sin dueño («Tomar lead»: se adopta al guardar). Existente
   o ajeno no deja seguir. Debajo, cómo se guardará y el país, sin servidor; «País» se llena solo si está vacío.
3. Tarjetas según el **acomodo del alta** (el de fábrica: dos columnas desde 64 rem con Contacto, Notas, una por grupo de campos y
   Clasificación; tipo en segmentos, origen en chips: el último de la persona). Cada requerido suma un paso: Configuración avisa desde el cuarto.
4. «Crear lead» (o Enter) guarda lead y teléfonos extra en una transacción y abre **«Lead creado · <nombre>»** (`?panel=lead-creado&para=<id>`):
   «Anotar el primer seguimiento», «Ver la ficha» y «Crear otro lead». `Ctrl/Cmd+S` guarda y deja el alta vacía (aviso con «Abrir ficha»);
   `Ctrl/Cmd+Enter`, directo al primer seguimiento. Desde el «+» del cliente de cotizar: cierra y la hoja elige al creado.

Estados propios: sin permiso, ni botón ni atajo ni URL; sin red, guarda al volver (el intento lleva id: no duplica); cerrar con algo escrito
pregunta en el pie; recargar con datos, borrador con «Descartar»; sin orígenes activos, lo dice.

### Flujo 2 — Cotizar

La hoja es **configurable por origen** (`docs/COTIZADOR.md` › «El diseño de la hoja»); la base, la guardada, las hermanas y la final, en
`docs/COTIZADOR.md`; cada pieza, en las secciones «Cotización: …».

1. **Entrada:** la ficha del lead («Cotizar lead», «Cotizar» del bloque: ese lead, en el primer origen donde cotiza), «Cotizar vehículo»
   del inventario, el listado o `Ctrl/Cmd+K`. **Fila 1 (barras):** los orígenes como control segmentado y, con dos o más, los **modos**
   de tipo de cambio, también segmentados (la elegida, con el acento suave): nace con el **modo por defecto** y dibuja los **modos
   visibles** más el elegido; en la misma fila, «Ver total en moneda local» y el ⚙ al final (glosario: «Ranura de la cabecera»).
   - **El ⚙ de la cabecera** (quien configura el origen): `?ajuste=cabecera`, los valores por defecto de las nuevas del origen (el modo
     por defecto queda visible) y «Aplicar también a esta cotización» (apagada con motivo si su versión no tiene el modo o sólo la ve).
     Sin cifras; un conflicto ofrece «Volver a leer» sin perder lo elegido.
2. **Pasos:** **fila 2**, tarjetas del mismo ancho y alto (4 columnas desde 42 rem de ancho, 2 desde 20 rem y 1 debajo: al 200 % en el celular se apilan), cada una con su punto de estado
   (de acento = hecho o activo, gris = falta): «Hoja · Preventa» (o «· Final»), «Cliente» (con lead, su nombre; `?panel=cliente`),
   «Vista previa» (`?panel=vista-previa`) y, sólo en la nueva y a quien puede, «Privada»; no hay «Oficina». **Pasos de la hoja**: la
   «Vista previa» va fuera del orden de Tab. **El vehículo** (`?panel=vehiculo`) es la tarjeta grande de debajo de los pasos, antes de
   la hoja: «Selecciona o crea un vehículo» y ›; con vehículo, su foto, su título y el lote o VIN; sin ver los vehículos, sólo el título.
   - **Vehículo:** **«Título de la cotización»** (≤ 120; automático hasta que se escribe; vaciarlo lo vuelve automático). Busca por nombre,
     VIN o lote (desde 3) o trae un enlace de subasta (`apibara`); «+» a mano; los dos abren el alta en el panel y «Crear y elegir» no
     guarda la cotización. Pestañas «Últ. cotización» y «Cierre subasta»; del elegido, «Historial de cotizaciones» (`?ver=historial`) y
     el tipo de vehículo entre las filas de la tabla (se guarda en el vehículo). Sin `vehiculos.ver` del origen, sólo el título. ↗ abre
     el vehículo en otra pestaña sin elegir.
   - **Subasta cerrada** (glosario): aviso bajo la barra con «Refrescar la subasta» (confirma: gasta cuota), «La ganamos» / «No la
     ganamos», «Elegir otro vehículo» y «Cotizar igual». No bloquea guardar.
   - **Cliente:** desde 3 letras o `#n`, entre los leads que quien cotiza ve; sin buscar, «míos» por `reciente_en`; «+» abre «Nuevo lead»
     y elige al creado. Los dos paneles van por cursor.
   - **Lead y vehículo son obligatorios salvo con las claves del rol en ese origen** (`cotizaciones.crear.sin_lead`, `.sin_vehiculo`; la
     final los exige): «Guardar» apagado con su motivo (el cliente primero), «Elegir el …» (sin `leads.ver` / `vehiculos.ver`, a quién
     pedirlo) e insignia «Obligatorio». Se recalcula al cambiar de origen y con «Ver como».
   - **Sin vehículo, el título es obligatorio** (todo rol; sólo espacios es vacío): el motivo de «Guardar» lo dice y la tarjeta del vehículo
     invita a «Selecciona un vehículo o escribe el título» (abre `?panel=vehiculo`); no hay un botón «Escribir el título».
   - **Con una variante en par** (glosario): lo que cambia según la opción va en dos celdas lado a lado, lo común una vez y dos totales;
     «Guardar» crea las dos **cotizaciones hermanas**.
3. **La hoja:** piezas en su lugar de la rejilla; DOM, `Tab` y vista apilada en orden de lectura. Cada monto es una **XCell**
   (`src/shared/ui/xcell/CLAUDE.md`) de alto fijo, con acciones candado · ⚙ · ? · ↺; una apagada dice su motivo al tocarla. **Una celda que
   quien mira no puede ver no se dibuja ni llega**; la que no puede editar lleva candado. «Avanzado» abre un modal. **Recalcula en la base**
   150 ms después de la última tecla.
   - **El ⚙** (`?ajuste=celda&nodo=`): el valor por defecto de las nuevas (publica la versión siguiente; la hoja sigue en la suya);
     «Aplicar también a esta cotización». El de una celda de tipo de cambio lo cambia para toda la empresa (las guardadas conservan el
     suyo; la hoja se reabre con lo tipeado); en una guardada, sólo dice dónde se cambia.
   - **La ayuda** (`?ayuda=bloques&nodo=`): sus bloques (título, texto, enlaces, tablas de hasta 1.000 filas; con Live, sin moneda, sin lo que el
     bloque esconde y con su título del Live, sin editar la tabla).
     **Llenar una celda:** toda cifra de una tabla (columna numérica) es un botón que la escribe en la celda dueña de la ayuda como tipear
     («Usar 2.400 en «Transporte Chile»»: cursor de mano, `Tab` y `Enter`/`Espacio`) y avisa con «Deshacer»; una columna que el bloque
     configura para llenar otra celda visible y editable manda su configuración. Al abrir la ayuda otra vez, la fila usada lleva «Usada»
     mientras la celda siga con ese valor. Con la celda con candado (o la hoja guardando) las cifras no se tocan y su `title` dice por qué.
     **«Tu vehículo»** marca la fila del elegido.
   - **Editar la tabla desde la ayuda** (hoja nueva, quien configura el origen): una fila a la vez, quitar y «+ Añadir fila»; > 2.000 filas,
     en la configuración; si cambió desde que se abrió la hoja, lo avisa. «Guardar» la publica y la hoja vuelve con la versión nueva y lo
     tipeado; si otra persona publicó, quién y cuándo con «Recargar», y lo editado sigue. En una guardada, «Editar en la configuración».
4. **El total y «Guardar», sin resumen al costado:** el total en la **tarjeta del total** (sin la pieza, arriba de «Avanzado»); debajo, en
   una línea de alto fijo, sus avisos, el total guardado, lo pisado y el total en moneda local. «Guardar» bajo «Avanzado» con su motivo
   (en una guardada, en la cabecera); `Ctrl/Cmd+S`. «Vista previa» abre la tarjeta escalada al modal con «Copiar texto» y, guardada,
   «Descargar PDF» y «Retocar»; los avisos de trabajo van fuera de la tarjeta.

Estados propios:

- **Fórmula del origen sin publicar:** pantalla bloqueada, con enlace a configuración si hay permiso. **Link de subasta inválido o sin
  datos:** se sigue a mano.
- **Desactualizada** (cambió la fórmula o un tipo de cambio): «Usar la versión nueva» o «Guardar con la versión N». **Vencida:** lo dicen
  el listado y la vista previa, nunca la tarjeta ni el PDF; se recotiza encima.
- **Un cálculo pisado** (`docs/COTIZADOR.md` › «Pisar un cálculo»): toda celda calculada que se ve se escribe encima si el nivel lo deja
  (el total no): «Editado a mano», «Calculado: …» y ↺; la primera pisada avisa en línea, sin robar el foco; bajo el total, lo pisado.
  Tarjeta, PDF e imagen no lo marcan.
- **Guardar:** pasa a «Cotización n.º N guardada» con «Cotizar otra»; apagado sin lead, sin total o recalculando. El borrador vuelve.
- **El recálculo falla o no hay red:** lo tipeado queda, «Reintentar», nunca un total viejo; fórmula cambiada, «Recargar». **El mensaje
  de la base nunca se muestra.**
- **Una guardada** (`/cotizaciones/[id]`; ver «Cotización guardada»):
  - «Enviar a la papelera» no pregunta, ni con cambios (vuelve con «Deshacer»; lo tipeado, no). «Guardar» apagado sin cambios (salvo un
    guardado pendiente o «Lo de hoy»); no cambia la URL. **Conflicto:** quién y cuándo (el único texto de la base que se muestra) y
    «Recargar». **Sólo lectura:** sin «Guardar», modos y «Ver total» apagados.
  - **Lo de hoy no es lo guardado** (cambió una tabla o el vehículo): recalcula, avisa y muestra «Total guardado»; con otro vehículo
    elegido, sólo «Total guardado» si difiere. **Otro vehículo** (preventa, `?vehiculo=`): «Recargar» lo suelta; uno perdido al guardar,
    «Elegir otro vehículo»; sin red, queda en la URL.
  - **Revisiones** (`?panel=revisiones`): autor, qué cambió (lo oculto no) y el total antes → después; de a 20 hasta 500, con «Ir a una
    fecha». **La cadena** bajo el título (o que hay una versión nueva que no puedes ver). **Aviso de versión** (otra versión o vencida):
    «Cotizar encima» la crea y la abre (apagado con cambios sin guardar).
  - **Marcar final:** apagado sin vehículo o cliente, con su motivo; el `<Confirmar>` dice que el vehículo queda con su lead, el lead pasa a
    cliente y las demás van a tu papelera; un rechazo deja el diálogo con su motivo y «Recargar». Vencida o de otra versión, se puede.
- **Puede cotizar pero no ve la hoja** (`cotizaciones.crear` sin `cotizaciones.ver`): «No puedes ver esta hoja». **Par con monto
  calculado:** bloqueado; su porcentaje se edita.

### Flujo 3 — Mover de fase

1. `/logistica` abre la **Cadena** del último origen: cada fase con cuántos tiene, demorados y trabados; clic → su lista. Lo de hoy, por
   grupos con su acción: **Bandeja del día** (`/logistica/bandeja`).
2. Un vehículo → `/logistica/vehiculo/<id>` con «Qué falta» en vivo; cada falta trae su salida: hacerlo ahí, ir a donde se hace o «Pedirlo».
3. Documento (arrastrar o cámara): se sube al confirmar; queda «subido» hasta que alguien con permiso lo aprueba.
4. «Mover a <fase>» pide nota (obligatoria si la fase lo exige) → RPC con `fase_esperada`; conflicto: quién la movió, «No se movió nada.»
   y «Recargar», que conserva la nota.
5. Lote (casillas de la lista o «Mover el contenedor» en `/logistica/embarques`) → destino → vista previa por unidad → «Mover los N que
   pueden» → resultado parcial («Se movieron 7 de 8.») con «Reintentar».

### Flujo 4 — Turno de la web

1. Push o campana del turno → tarjeta con **Contacté** y **Vincular a lead** (con «crear lead»); cuenta regresiva; al vencer, aviso y
   reasignación.
2. Ficha › «Acceso al portal» (`?seccion=portal`; lead en la cartera y `leads.portal.gestionar`): «Dar acceso» → `?panel=otorgar-portal`,
   clave opcional (8 a 64) y **un solo botón principal** que dice lo que hará → el código para dictar, la clave **una sola vez** y el
   texto para WhatsApp. Mientras otorga no se cierra; al cerrar, la clave se olvida.
3. Con acceso: estado, código, quién y último ingreso; «Compartir acceso» o «Desbloquear»; en el «⋯», «Cambiar la clave» (invalida código
   y sesión) y «Quitar el acceso» (`?panel=revocar-portal`). Estados en «Leads: ficha (estados propios)».

## Pantallas

Navegación (`src/app/(app)/_shell/navegacion.ts`, por permisos): Inicio · Leads · Vehículos · Cotizaciones · Artes · Logística · Agenda ·
Chat; Repuestos con permiso. Menú del usuario y `Ctrl/Cmd+K`: Configuración, Actividad, Datos, «Mi perfil», «Instalar la app» (si se
puede), «Ayuda» (sin ícono), «Modo Live» (sin ícono, casilla con su estado; sólo quien puede encenderlo), «Ver como» (quien gestiona roles; no con Live), tema, densidad y «Cerrar sesión». Con Live, sólo lo que sus ajustes
muestran.

**Ayuda (menú del usuario):** modal `?panel=ayuda` con los enlaces de ayuda de quien mira, leídos al abrirlo; «Elegir mis enlaces»
(`/perfil?panel=enlaces-de-ayuda`). Vacío: «Agregar en Configuración» (`empresa.ajustes.gestionar`,
`/configuracion/empresa?panel=enlaces-de-ayuda`) o «Agregar uno propio» (`/perfil?panel=nuevo-enlace-propio`).

**Menú lateral** (desde 768 px): desplegado mide 180 px (en px: con el texto al 200 % no crece; los nombres largos se cortan con elipsis y
llevan su `title`). «Plegar menú» / `Ctrl/Cmd+B` (no mientras se escribe) lo deja en íconos, con el nombre en `title`. Se
recuerda por persona (`menu.plegado`; por defecto, desplegado) y llega dibujado del servidor; sin red, se guarda al volver. Plegado, el
contador de Chat es un punto (el número sigue para el lector). El ancho no se anima.

**Acción rápida** (glosario): sobre «Inicio», un botón con el ícono y el verbo de una de las acciones de «Nuevo» («Nuevo lead»), con lo mismo
que esa opción; plegado, sólo el ícono con `title`. Por defecto, la primera que la persona puede hacer, en el orden de «Nuevo»; sin ninguna,
no hay botón ni tarjeta. Sus nombres accesibles («Acción rápida: Nuevo lead», «Opciones de la acción rápida») no cuentan como un «Nuevo …», un «Cambiar …» ni un «Más acciones de …» de la pantalla. Su «⋯» («Cambiar la acción rápida…») y la tarjeta «Acción rápida» de `/perfil` abren `?panel=accion-rapida`, una lista
de opciones (radio) que guarda al elegir (`menu.accion_rapida`; llega dibujada del servidor; sin red, se guarda al volver y avisa). Una
elegida que ya no puede hacer se ignora (no se borra) y el modal la muestra apagada con su motivo. Con Live, no se dibuja si Live esconde
esa acción.

- **Acceso** — `/ingreso`, `/registro`, `/recuperar` (sin sesión): `?returnTo=`, `?aviso=`; `/registro` sólo con registro abierto o sin
  equipo; `/auth/nueva-contrasena` tras el enlace del correo.
- **Inicio** — `/` (todos): bloques por permiso; cada contador lleva a la lista filtrada; «Ver todos» sólo en el tope (5) y si puede abrir
  el destino (`/leads?sin_seguimiento=si`, `/configuracion/equipo?estado=sin_rol`; turnos: drawer `?panel=turnos`, hasta 200). Bloques:
  «Turnos de la web sin confirmar» (`leads.crear` o `web.cola.gestionar`), «Documentos por aprobar» (`logistica.documentos.aprobar`, de
  vehículos), «Repuestos por mover» (`repuestos.mover`), «Esperas que destraban vehículos» (`repuestos.ver`). Cada uno con su `<Suspense>` y
  su error: uno caído no tumba a los demás. Sin bloques o sin rol, a quién pedirlo.
- **Leads** — `/leads` (`leads.ver`): «Míos» por defecto (`?alcance=`); filtros del layout (`a.<campo>`), `?sin_seguimiento=`, tipo,
  origen, `?q=`, `?cursor=`, vistas guardadas; marcas `?tachados=`, `?favoritos=`, `?etiqueta=`. «Lista | Embudo»:
  `?vista=embudo&embudo=<id>` es el kanban de las oportunidades (`?etapa=` en el celular; `?panel=etapas`, `?panel=nuevo-embudo`);
  `&lead=<id>` lo filtra a ese lead (chip «De <nombre>»); un `lead=` inválido o ajeno se quita de la URL. La lista es **tabla o tarjetas**
  (`?vista=tabla|tarjetas`; sin ella, lo que eligió la última vez en «Vista y opciones» › «Tabla o tarjetas», `leads.vista`; en el celular, tarjetas).
- **Lead** — `/leads/[id]` (`leads.ver` y acceso): **dos columnas a la vista, sin pestañas** (desde 56 rem; si no, una: cabecera y «Datos»
  primero, después los bloques); cada columna se desplaza por dentro. **Izquierda, la ancha (3/5):** «Índice de la ficha» (en el celular,
  pegajoso) y los bloques por permiso: «Seguimiento» (`?panel=anotar-seguimiento|editar-seguimiento|agendar-recordatorio|editar-recordatorio`;
  `?todos=seguimientos|recordatorios`), «Cotizaciones» (`cotizaciones.ver` en algún origen), «Vehículos» (`vehiculos.ver`;
  `?panel=agregar-vehiculo|desvincular`) y «Oportunidades» (la cartera; `?panel=nueva-oportunidad|editar-oportunidad`).
  `?seccion=seguimientos|vehiculos|oportunidades|cotizaciones|portal` (y `#relacionados`) lleva al bloque con el foco en su título. Un
  bloque sin permiso no está, tampoco en el índice. **Derecha, la angosta (2/5):** cabecera con su «⋯» («Cotizar lead», «Editar lead»; sin botones sueltos), «Datos» (`?ver=datos`), «Quién lo tiene» («Compartir», «Transferir») y «Acceso al portal».
- **Vehículos** — `/vehiculos` (`vehiculos.*`): pestaña por origen (`?origen=`); filtros en URL (`q`, `subasta`, `orden`, `fase`,
  `categoria`, `anio.min`, `a.<campo>`…), `?cursor=`, vistas guardadas; fila y tarjeta enlazan a `/vehiculos/<id>`. Alta `?panel=nuevo`
  (un modal en tarjetas; con sólo el alta de cotizar, «Cotizar un vehículo nuevo») y «Vehículo creado» (`?panel=vehiculo-creado&para=<id>`); `?editar=` (drawer), `?vitrina=si|no`, `?limpieza=si|no`; el «⋯» de la ficha, con sus
  paneles sobre la lista (`?panel=imagenes|vitrina|actualizar-datos&para=<id>`); «Sacar de la web» de un toque con «Deshacer». «Tabla |
  Tarjetas» en escritorio (`vehiculos.vista`); `/vehiculos/papelera`.
  - **Tarjetas de la lista:** del mismo alto; foto con carrusel y, en subasta, «Lote N»; **filas de datos fijas** («—» si falta). En subasta,
    la jerarquía es **nombre, cuenta regresiva del cierre** (glosario; justo bajo el nombre, en un tamaño entre el del nombre y el de las filas,
    con texto además del color) **y «Costo estimado»** (primera fila de datos, destacada); sin cuenta (cerrada o sin subasta) las filas suben y la
    tarjeta mide lo mismo.
  - **Columnas:** Nombre, Fase, Año, «Lote», «Precio» o «Puja actual», **«Compra directa»** (`pricing.buy_now_usd`), **«Costo estimado»**
    (`cotizaciones.ver`; sin ella ni se consulta; abre `?panel=compartir&para=<id>`) y los campos «en tarjeta». En subasta, pegadas al nombre:
    **«Cierre»** (la cuenta regresiva; «—» sin ella) y el «Costo estimado», destacado.
  - **«⋯» de la fila y la tarjeta:** **«Ver ficha»** primera y sola, en todos los orígenes y para todo rol (un enlace a `/vehiculos/<id>`: Ctrl o
    el botón del medio, otra pestaña); en la ficha misma no va.
- **Vehículo** — `/vehiculos/[id]` (según origen): **ficha en dos columnas** (como la del lead). **Izquierda**, lo clave: la foto con su
  tira (abre el visor), la vitrina y el «⋯» encima; título, situación (la única vez), «Ver en logística» (`logistica.ver`), «Repuestos ·
  Proyecto #N» (`repuestos.ver`); la cuenta regresiva y las filas de la tarjeta (con **«Costo estimado»**, o «Cotizar» sin aprobada); «Datos
  principales» con «Ver más» (`?ver=ficha`, sólo lectura). «Editar fechas de subasta» va en el «⋯». **Derecha:** «Índice de la ficha» y, en
  orden, «Cotizaciones de este vehículo», **«Relacionados»** (`leads.ver`) y «Actividad reciente» (`actividad.ver`, 5 cambios).
  `?seccion=cotizaciones|relacionados|actividad`;
  `?panel=desvincular|vincular-lead|marcar-interesado|vitrina|imagenes|actualizar-datos|fechas-de-subasta`, `?relacionados=`, `?editar=`,
  `?ver=ficha`, `?visor=`; un `?seccion=` que no conoce o no ve se ignora. Un bloque caído no tumba a los demás.
  - **Cotizaciones del lead y del vehículo** (bloque): **fila de tarjetas** (glosario) de las **últimas 10** que se ven (en el vehículo, la
    aprobada primero) y «Ver más» (`/cotizaciones?lead=` o `?vehiculo=`); un clic abre el resumen (`?cotizacion=`). En el vehículo,
    **«Aprobar esta»** (`cotizaciones.aprobar`) y casillas para **«Comparar»** 2 o 3.
  - **De este vehículo** (bloque de la guardada y pestaña del resumen): las del mismo vehículo que se ven, la aprobada primero; de a 10
    hasta 100 («Ver todas en Cotizaciones»). Insignias «Aprobada», «Final», «Vencida», «Esta»; «Aprobar esta» en las demás (una inválida
    no, una vencida sí; «Deshacer» 10 s) y «Abrir» menos en «Esta». Sin otras, no se dibuja. **«Comparar»** se apaga hasta 2, tope 3; abre
    con `returnTo`; tras aprobar o releer, las elegidas que ya no están se sueltan.
  - **Comparar cotizaciones** — `/cotizaciones/comparar?ids=a,b[,c]&returnTo=` (`cotizaciones.ver` de cada origen): 2 o 3 del mismo
    vehículo, **lo guardado** de cada una (sin recálculo, al nivel de quien mira), en el orden de `ids` (la primera, la referencia).
    «Volver» a `returnTo` si es interno (si no, `/cotizaciones`). Etiquetas fijas a la izquierda; una fila por sección y por nodo visible;
    lo que una versión no tiene o no se ve, «—». **Lo distinto de la primera**: fondo y ↑ ↓ ≠ con texto para el lector, sin cifras en
    `aria-label`. «Aprobar esta» al pie. `ids` inválidos: un mensaje con «Volver», sin decir cuál. Una columna que falla no tumba a las
    demás. Al 200 %, la tabla se desplaza dentro de su caja.
- **Cotizaciones** — `/cotizaciones` (`cotizaciones.*`):
  - «Vista y opciones»: **«Tabla | Tarjetas»** (en el celular, tarjetas; por defecto tarjetas; `?vista=` manda, elegir guarda
    `cotizaciones.vista`) y **«Agrupar por vehículo»** (encendido por defecto; `?agrupar=si|no` manda, relee desde la primera página y
    guarda `cotizaciones.agrupar`). Las vistas guardadas recuerdan las dos.
  - **Agrupada:** una fila por vehículo (su cabeza: la aprobada si se ve y coincide; si no, la más reciente que coincide) y las sin
    vehículo sueltas; búsqueda y filtros valen por cotización. Con `?vehiculo=` no se agrupa; con `?q=`, por página.
  - «N cotizaciones de este vehículo» (tope «100+»; con una, no está) abre `?panel=cotizaciones-del-vehiculo&vehiculo=<id>` (abierto,
    `?vehiculo=` no filtra): la aprobada primero, de a 10 hasta 100; 2 o 3 casillas, «Comparar». Si
    la cabeza deja de valer, la página se relee; un `vehiculo` que no es un id avisa y limpia.
  - Si la base recorre su tope sin llenar la página: «Seguir buscando» (también en lugar del vacío).
  - En la tarjeta, **«Compartir»** es la acción principal (y no va en su «⋯»); su imagen abre `?visor=imagen-de-la-lista-<id>`. Se nombra
    por su **título** (el suyo o el de su vehículo), que enlaza a la ficha del vehículo con su permiso; el resto de la fila abre el resumen.
  - **Resumen** `?cotizacion=` (también sobre la ficha del lead y la del vehículo; «Abrir cotización» vuelve con `returnTo`; «Compartir
    cotización» sólo si el «⋯» lo ofrece y nunca en Modo Live; luego el «⋯» sin «Compartir»): la miniatura
    abre `?visor=imagen-<id>` (cerrar el resumen lo borra); título y vehículo enlazan con `vehiculos.ver`. Pestañas `?pestana=`: «Todo»,
    «Adjuntos», «Revisiones», «Comentarios» y, con un vehículo que se ve, «De este vehículo» (`?pestana=vehiculo`; ver «Cotizaciones del
    lead y del vehículo»); cada una se lee al elegirla, por cursor y con tope, y una que falla no tumba a las otras.
  - **Búsqueda** `?q=`: número («#12»), título, cliente, vehículo (título, VIN, lote) y autor; quien no ve un lead o un vehículo no
    encuentra por él. Filtros: mías, clase, origen. `?vehiculo=` y `?lead=`, fuera del esquema: sin chip y «Limpiar» no los borra.
  - **«⋯»** (`accionesDeCotizacion()`): «Compartir cotización…» (`?panel=compartir&para=<id>`), «Aprobar» (`cotizaciones.aprobar`;
    apagada sin vehículo o inválida), «Marcar final…» (`cotizaciones.final.gestionar`, preventa; apagada sin vehículo o cliente),
    «Favorita», «Reportar…», moderar (`cotizaciones.moderar`) y, separada, «Enviar a la papelera». Diálogos en `?panel=…&para=<id>`.
  - **Papelera** `/cotizaciones/papelera` («Vista y opciones» › «Más»): «Restaurar» y «Purgar» (`cotizaciones.papelera.purgar`,
    `?panel=purgar&lote=<id>[&cotizacion=<id>]`; un lote de varios pide tipear «purgar N»; una final con comprobante queda). Las que se
    fueron con su vehículo, en la papelera de vehículos.
- **Cotizar** — `/cotizaciones/nuevo` (`cotizaciones.crear`): `?origen=&lead=&vehiculo=&returnTo=` se validan y se llevan; sin entrada
  en la navegación. Ver «Flujo 2 — Cotizar».
- **Cotización guardada de una hermana** — «Ver la de <etiqueta>»; con la hermana disponible y el mismo permiso, la hoja en par y
  «Guardar» guarda las dos (un `PT409` de cualquiera no guarda ninguna); si lo común difería, gana el de ésta. Si no, se abre sola con su
  aviso. El vehículo no se cambia. Vista previa, PDF, «Compartir» y la papelera llevan las dos.
- **Cotización guardada** — `/cotizaciones/[id]` (`cotizaciones.ver`; edita quien `puede_guardar`; si no, sólo lectura): la hoja de SU
  versión; estados en «Flujo 2 — Cotizar» y «Cotización: compartir (estados propios)».
  - **La tarjeta del vehículo** (y los pasos, con «Hoja · Final» o «· Preventa» y el «Cliente» sólo de lectura): quien guarda abre el panel con «Título de la cotización». En preventa elige otro (`?vehiculo=`, recalcula
    sin guardar; deja «Cambió el vehículo: A → B»); uno que no se puede usar ofrece «Elegir otro vehículo». En una final, sólo lectura.
  - A la vista: «Aprobar» (sin confirmar, «Deshacer» 10 s) o «Aprobada», **«Guardar»** y **«Compartir»** (`?panel=compartir`, también con
    el Modo Live). El «⋯» es el del listado más «Vista previa» (`?panel=vista-previa`; su pie lleva **«Retocar»**: «Cotización: retocar
    la tarjeta (estados propios)»), «Descargar PDF» (con un arte por defecto para PDF en el origen, baja ese arte), «Revisiones»,
    «Emitir comprobante…» (final sin comprobante vigente, `cotizaciones.comprobantes.emitir`, `?panel=emitir-comprobante`) y «Cotizar
    encima» (apagado con cambios sin guardar); `?panel=marcar-final`. La papelera: quien la guarda o, en preventa, `cotizaciones.moderar`.
  - Con otras del vehículo, «Hay N cotizaciones más de este vehículo · Ver» (`#de-este-vehiculo`). Bajo la hoja, «De este vehículo»
    (aprobar ahí no refresca la hoja) y «Comprobantes» (hasta 20; «Anular» pide motivo en `?panel=anular-comprobante`).
- **Artes** — `/artes` (`cotizaciones.ver` en algún origen): «Plantillas» e «Imágenes» (`?pestana=imagenes`); cambiar de pestaña borra
  filtros y paneles. Estados en «Artes (estados propios)», también los del editor.
  - **Plantillas:** tocar abre `/artes/<id>`; el «⋯» suma «Duplicar en otro formato» (`?panel=otro-formato&plantilla=`), por defecto
    para imagen o PDF en el origen y de la empresa o privada. Filtros `?origen=`, `?formato=`, `?de=mias|empresa`. «Nueva plantilla»
    (`?panel=nueva`) nace privada.
  - **Imágenes:** `?panel=subir`, `?panel=renombrar&imagen=`, `?panel=quitar&imagen=` (cuenta antes las plantillas que la usan). Las dos,
    de a `TAMANO_DE_VER_MAS` hasta `TOPE_DE_LO_CARGADO`.
- **Editor de artes** — `/artes/[id]` (quien ve la plantilla), a pantalla completa fuera del marco, sólo desde 1024 px.
  - En Carta y A4, «Descargar PDF» (lo que se ve, sin guardar) y la **tira de páginas**
    (se reordena arrastrando o con Espacio, ← →, Espacio; Esc cancela). El «⋯»: «Exportar PNG», «Duplicar en otro formato»
    (`?panel=otro-formato`); separadas, **«Nueva plantilla…»** (`?panel=nueva`: la actual queda; con lo no guardado, antes
    `?panel=guardar-antes` con «Cancelar», «Descartar» y «Guardar y seguir»), **«Reemplazar por una nueva…»** (`?panel=reemplazar`
    confirma nombrándola y abre `?panel=nueva&reemplaza=<id>`: al crear la nueva elimina la actual), **«Vaciar la plantilla»** (una
    página en blanco, con «Deshacer» o Ctrl+Z; queda sin guardar) y **«Eliminar la plantilla…»** (`?panel=eliminar`, vuelve a la lista);
    al final, «Atajos de teclado». Las dos de eliminar dicen si es tu por defecto o de la empresa.
  - **Vehículo de ejemplo:** de los del origen que quien mira ve, con su «Cotización» y su «Lead»; se recuerda en el navegador por
    plantilla, no en ella. Lo que falta se esconde; en un texto, se quita la línea cuya variable queda vacía.
  - Atajos (ninguno mientras se escribe; lista en «?»): V, H, T, R, E, L, P; Ctrl+Z, Ctrl+Shift+Z o Ctrl+Y, Ctrl+C, Ctrl+V,
    Ctrl+D, Supr, Ctrl+A, Ctrl+G, Ctrl+Shift+G, flechas (Shift: de a 10), Ctrl+] y Ctrl+[, Ctrl+0 ajustar, Ctrl+1 al 100 %, Ctrl+S, Esc,
    F2 renombra la capa; Ctrl+rueda acerca, espacio y arrastrar es la mano; en Carta y A4, RePág y AvPág.
  - En Carta y A4 el texto sólo en Geist, sin sombra ni borde: lo que el PDF no dibuja igual no se ofrece.
  - **«Agregar» › Texto:** «Texto» y un solo «Texto con datos», que abre el **buscador de datos** (combobox: busca sin mayúsculas ni
    tildes, agrupa por Vehículo, ficha del origen, Cotización, Cliente, Quien comparte y Empresa, de a 50 con «Ver más», flechas y Enter); elegir un
    dato agrega un texto con su `{clave}`. A la vista, sólo seis atajos (Vehículo, Año, Total, Cliente, Asesor, WhatsApp): la sección mide lo mismo
    con 10 datos que con 500. «De la cotización»: la tarjeta y las **fotos 1 a 5** del vehículo (portada primero).
  - **«Textos»** (panel derecho): arriba el selector «Texto base de <origen> | Mensaje del portal» (control segmentado) y debajo, del elegido,
    la vista previa (alto fijo) y el editor (alto fijo) con el mismo buscador de datos y, a la vista, sólo los atajos (en el mensaje, las dos
    obligatorias); «Guardar» y su línea. Cada caja se desplaza por dentro y la pestaña no: a 1440 × 900 entra sin desplazar.
- **Logística** — `/logistica` (`logistica.ver` en algún origen): siempre en un origen con la logística encendida (`?origen=` en toda
  página; sin «Todos»; sin él, el último usado), con su barra («Logística: estados propios»).
  - `/logistica`: la **Cadena** y «dónde está» (`q`, `en=todos`, `?panel=lote` con `contenedor` o `embarque`).
  - `/logistica/bandeja` (Bandeja del día) y `/bandeja/[grupo]` (`demorados`, `trabados`, `por-aprobar`, `por-vencer`, `llegadas`,
    `salidas`, `sin-resolver`).
  - `/logistica/fase/[fase]` (id o `sin_fase`; `q`, `demoradas`, `por_aprobar`, `contenedor`, `embarque`, `naviera`, `cursor`).
  - `/logistica/vehiculo/[id]` (a ella lleva todo vehículo y la notificación de demora): `?hueco=<tarjeta>`, `?fase_vista=`,
    `?historial_fase=`, `?historial_quien=`, `?ver=ficha`. **Meta:** a 1440×900 y 1280×800 entra sin desplazar, y mover, subir y anotar
    se hacen sin salir. Hueco «Repuestos» (con `repuestos.ver`): lo que espera.
  - `/logistica/embarques`, `/logistica/aduana`, `/logistica/gastos` (`?ver=gastos|pagos`).
  - El ⚙ (con `flujos.configurar` o `logistica.catalogos.gestionar` en algún origen) lleva a `/configuracion/origenes/<id>/fases` del
    origen elegido o, si no lo configura, del primero que sí.
- **Repuestos** — `/repuestos` (`repuestos.ver`): proyectos por cursor `numero` (`?q=`, `?estado=abiertos|cerrados|todos`, `?por=`,
  `?cursor=`). «Nuevo proyecto» (`repuestos.editar`, `N`, `?panel=nuevo-proyecto`, `&vehiculo=` o `&lead=`; `?nuevo=proyecto` lo conserva
  debajo de «Nuevo lead»). Con `repuestos.configurar`, el ⚙. Estados en «Repuestos: listado…» y «Repuestos:
  proyecto (estados propios)».
  - `/repuestos/[id]`: sin ítems, «Eliminar proyecto» (con «Deshacer»). La barra de progreso suma
    los hitos «Precio al cliente» y «Pago del cliente» antes de la primera fase que los pide. Pestañas
    `?pestana=items|cotizaciones|pagos|compras` (Cotizaciones pide `repuestos.cotizar`; Pagos y Compras, `repuestos.costos.ver`: sin la
    clave no está ni lee nada).
  - **Ítems:** tarjetas por fase y «Sin fase» al final; cada una con **el botón de su siguiente** (`?item=<id>&destino=<fase>`, o «Nueva
    cotización» o «Registrar pago» si el destino pide ese hito). Nunca arrastrar. Un panel de compra o de pagos lleva su pestaña
    (`?pestana=compras&panel=compra&compra=`); `?panel=stock|imagenes&item=` e `?item=` no.
  - Vistas `?vista=stock` y `?vista=cadena` (una columna por fase, de a 50; `?q=`, `?proyecto=`, `?fase=`). **Panel del ítem**
    (`?item=<id>`): dos columnas; en la Cadena, la izquierda sin editar.
  - **Cotizaciones del proyecto** (tope 50): «Aceptar» (borrador; con `repuestos.editar`, total y el proyecto abierto) y «Anular»
    (borrador o aceptada, proyecto abierto) en `?panel=aceptar-cotizacion|anular-cotizacion&cotizacion=<id>`. **La hoja**
    (`/repuestos/[id]/cotizaciones/[cotizacion]`): total en vivo en la borrador; con el proyecto cerrado o no borrador, sólo lectura.
- **Agenda** — `/agenda` (todos): sin `?vista=`, la **hoja del día** (08:00 a 19:00 siempre; antes y después, sólo con algo) y los
  **pendientes** de quien mira. «Nuevo» (`N`, `?panel=nuevo-en-la-agenda`). «Qué agenda ver», con `agenda.ver_todo`.
- **Chat** — `/chat` (`chat.participar`; `?c=`, `?panel=nueva|grupo|salir|borrar-mensaje&mensaje=<id>`, `?mencion=`,
  `?evento|tarea|recordatorio=`): maestro-detalle; menciones `#`, `/tarea`, `/evento`; widget flotante fuera de `/chat`.
- **Notificaciones** — `/notificaciones` (todos): la campana trae las que piden acción; enlace a `/perfil#notificaciones`.
- **Perfil** — `/perfil` (todos): tarjetas de ajustes; entra sin desplazar a 1440×900.
  - **Tú** (`?panel=tu`): el correo no se cambia aquí. **Preferencias** (`?panel=preferencias`, también «Compartir abre en» y, con
    `leads.crear`, «Nuevo lead abre en»): guardan al elegir. «Nuevo vehículo abre en» (quien da de alta vehículos): su «⋯» abre
    `?panel=nuevo-vehiculo-abre-en`, un select por origen («Lo que pone el origen (<campo>)» o un campo) con «Guardar».
  - **Acción rápida** (`?panel=accion-rapida`): el botón del menú; sólo si puede hacer alguna acción de «Nuevo».
  - **Turnos de la web:** «Disponible para recibir turnos», interruptor sin «⋯» (apagado, la ruleta no le reparte; el pegajoso sí);
    deshabilitado si su rol no recibe turnos. **Tu ficha en la web** (`?panel=ficha`): la usa lo que comparte.
  - **Notificaciones** (`?panel=notificaciones`; `#notificaciones` lo abre): el push de este navegador y uno por tipo (apaga el push, no la
    campana). Deshabilitado, dice por qué.
  - **Ayuda** (`?panel=enlaces-de-ayuda`): los de la empresa («Mostrar») y los propios (`?panel=nuevo-enlace-propio`,
    `editar-enlace-propio&enlace=`; tope 20; sólo los ve su dueño); guarda al instante.
- **Actividad** — `/actividad` (`actividad.ver`): cada cambio, una frase, por día; uno que quien mira no ve, «…
  un lead que no puedes ver». `?cambio=<id>` (fuera de lo cargado abre igual; inválido o sin acceso, lo dice). Filtros `?persona=`,
  `?entidad=`, `?registro=` y la fecha. Retención `actividad_dias` (14 si no se lee). **Actividad reciente** (ficha del vehículo; sola en
  `/actividad/reciente?entidad=&registro=`): los últimos 5; sin `actividad.ver` no se dibuja.
- **Configuración** — `/configuracion/*` (permiso de cada sección): inicio en `/configuracion/inicio` (`/configuracion` da 308). Grupos y
  secciones: `secciones.ts`.
  - **Menú de Configuración** desde 1024 px (al 200 %, el selector): sólo la sección abierta despliega sus sub-secciones. Sin menú, el
    **selector de sección** (con cambios sin guardar, pregunta). **Buscar en Configuración** (`/` enfoca, Esc vacía, Enter abre el
    primero): por nombre y `palabras` del registro, sin tildes, sólo lo que se puede abrir, hasta 12.
  - URL inexistente: «Esta página no existe». Un grupo sin nada que abrir no se dibuja; sin nada, «No tienes permiso». La
    sub-sección que no se abre va apagada con su motivo y su URL abre la primera que sí. Orígenes: un sub-ítem por origen (hasta 20).
  - **El inicio:** por sección, **lo que falta** donde se resuelve (orígenes activos, lo que la persona puede hacer; hasta 3).
- **Leads (config)** — `/configuracion/leads` (`leads.configurar`; «Campos», su sub-sección, con `leads.campos.gestionar`): tarjetas con
  modal `?panel=tipos|origenes|seguimientos|embudo|portal|telefonos|datos-principales|alta-de-lead` (`restablecer-embudo`, `restablecer-portal`,
  `numeros-repetidos` —sólo con la regla encendida—…). Sin `leads.configurar`, sólo «Campos»; sin ninguno, ni en el menú. **Formulario de
  alta** (`/alta`, `leads.configurar`; sin él no está ni en el menú): el editor del acomodo (`?pieza=`, `?vista=`, `?panel=restablecer-acomodo`).
- **Empresa** — `/configuracion/empresa` (`empresa.*`): «Datos de la empresa», «Monedas y tipos de
  cambio» (`/monedas`: `?panel=moneda-base|monedas|leyenda`, `?tc=`, `?moneda=`, `?par=`; «En la barra», hasta 3), «Integraciones» y
  «Comprobantes» (`empresa.ajustes.gestionar`).
- **Repuestos (config)** — `/repuestos/configuracion` (`repuestos.configurar`; la raíz da 308 a `/flujo`), por el ⚙ de `/repuestos`:
  **Flujo**, **Cotizador** (`/cotizador`: «Publicar cambios» crea una versión; `?panel=tramo|caja`) y **Catálogos** (`/catalogos`: tope
  200; `?panel=nuevo-valor&catalogo=`, `editar-valor&valor=`, `eliminar-valor&valor=`).
- **Orígenes** — `/configuracion/origenes` (`origenes.gestionar`, `flujos.configurar` o `cotizaciones.configurar`, en ese origen): los
  orígenes que la persona abre (tope 100); crear, activar, desactivar y eliminar, con `origenes.gestionar`.
  - **«Para todos los orígenes»** (con `cotizaciones.configurar` en alguno): **Colores** y **Vigencia** (`?panel=colores|vigencia`; la
    vigencia pide el permiso en todos); cada tarjeta falla sola. Ver «Cotización: colores (estados propios)» y «Cotización: vigencia
    (estados propios)».
- **La página del origen** — `/configuracion/origenes/<id>/<pestaña>`, sin el menú de Configuración.
  - El **selector de origen** (migas) lleva a la misma pestaña o a la primera que se abre. «Seguir la puesta en marcha» mientras no
    termina; **«Datos»** (`?panel=datos`; sin `origenes.gestionar`, en lectura); `?panel=eliminar-origen`.
  - **Pestañas** Fases · Planilla · Hoja · Tarjeta · Campos · Alta · Categorías: la que no se abre, apagada con su motivo; la que falta para
    cotizar, con ⚠ y su frase.
  - **Fases** (`flujos.configurar` o `logistica.catalogos.gestionar`; sólo con este, en lectura): el editor del flujo y los catálogos
    («Catálogos de logística (drawer)»); `?vista=diagrama|lista` (diagrama desde 768 px), `?fase=<id>`, `?seccion=reglas`. Ver «Flujos:
    configuración (estados propios)» y siguientes.
  - **Planilla · Hoja · Tarjeta** (`cotizaciones.configurar`): la barra de la fórmula («Barra de la fórmula (estados propios)»);
    `?formula=<id>` (sin él, la activa o la más nueva) se conserva entre las tres; `?panel=versiones`, `?panel=tablas` (`&tabla=`,
    `&accion=`). Planilla: `?panel=publicar-formula|revertir-formula&version=|descartar-borrador`. Hoja: `?vista=412|1280|1920|200`,
    `?pieza=`. Tarjeta: `?panel=publicar-tarjeta|descartar-plantilla`, `?referencia=ejemplo`. Estados en las «Cotización: … (estados
    propios)» de cada editor.
  - **Campos** (`shared/ui/campos`): `?q=` (sin asas mientras filtra), `?campo=nuevo|<id>` (`&eliminar=1`), `?panel=grupos`,
    `?panel=datos-nuevos-de-apibara` (origen de subasta). «Datos clave», hasta 4 (sin ninguno, los de fábrica). Guarda al instante. Sin
    `origenes.gestionar`, Campos y **Categorías** (`?categoria=`) en lectura.
  - **Alta** (`origenes.gestionar`; el Live la esconde): «Campo que abre activo» (`?panel=campo-activo`) y el acomodo del alta de vehículo de
    ese origen. Ver «Vehículos: alta por origen (estados propios)».
  - `/<id>` sola: 308 por persona a la última pestaña abierta ahí (si la abre) o a la primera. Pestaña que no abre: su motivo e «Ir a
    <la primera>»; origen ajeno, «No puedes abrir este origen» sin decir si existe (a quien podría abrirlo, 404).
- **Nuevo origen** — `/configuracion/origenes/nuevo` (`origenes.gestionar`): creado, a `/<id>/puesta-en-marcha/campos`.
- **Puesta en marcha** — `/configuracion/origenes/<id>/puesta-en-marcha/{datos,campos,flujo,formula,tarjeta,publicar,listo}` (los
  permisos de la página del origen): cada paso, el editor de su pestaña.
  - «Seguir» no guarda ni exige: lo hecho se deriva de lo que hay, también lo hecho fuera. `/puesta-en-marcha` sola lleva al primer paso
    que falta y la persona puede hacer; sin el permiso de un paso, «Seguir» lo salta. Sin fórmula de trabajo, Tarjeta y Publicar remiten
    a la fórmula. Salir a mitad no pierde nada.
- **Sitio web (config)** — `/configuracion/web` abre la primera sub-sección que se puede: «Ajustes» y «Legales» (`web.ajustes.gestionar`;
  `?panel=identidad|contacto|redes|seo|vitrina`, `?panel=terminos|privacidad`), «Guías», «Preguntas frecuentes» y «Testimonios»
  (`web.contenido.gestionar`). Vitrina avisa qué vehículos dejan de verse; Legales, con borrador.
  - Guía (`/configuracion/web/guias/[id]`): publicar pide `web.guias.publicar`; sin red no publica; `?panel=vista-previa`,
    `?panel=lateral` (bajo 1024 px). Preguntas: `?panel=categorias` (`&quitar=<id>`). Testimonios, con su consentimiento.
- **Cola web (config)** — `/configuracion/cola-web` (`web.cola.gestionar`): «Sin asignar» (sin acciones), «En la rueda»
  (`?panel=editar-en-la-rueda|quitar-de-la-rueda&para=`, `?panel=agregar-a-la-rueda&q=`), quienes no reciben turnos y «Política de la
  cola» (`?panel=politica`). Cada sección falla sola.
- **Equipo** — `/configuracion/equipo` (`equipo.usuarios.*`): `?q=&estado=` en el servidor, sin tildes; las 100 primeras por nombre;
  tocar la fila abre su acción principal, sin resumen. `?panel=invitar`, `?persona=`, `?baja=`.
- **Roles** — `/configuracion/roles` (`equipo.roles.*`): matriz roles × permisos; cada celda guarda sola; en el celular, `?rol=`. Ningún
  aviso en línea: `?panel=avisos&rol=`, `?panel=avisos-de-la-pagina`. «Eliminar el rol…» (`?eliminar=`) es su única acción: tocar la
  cabecera no hace nada. `?panel=nuevo-rol`; `?bloque=<módulo>`. **El bloque «Cotizaciones»** suma los niveles de acceso («Cotización:
  niveles de acceso y quién crea y quién ve (estados propios)»).
- **Modo Live** — `/configuracion/modo-live` (`live.configurar`): «Por rol» (`?panel=rol&rol=`, `rol-por-defecto&rol=`) y «Ajustes por
  persona» (`?q=`; `?panel=persona&persona=`, `persona-a-su-rol&persona=`).
- **Datos** — `/datos` (todos: «Mis leads»; todo: `datos.exportar.todo`): `?seccion=exportar|importar`. Sin `leads.crear`,
  `datos.importar.todo` ni `vehiculos.crear`, «Importar» apagada y pedirla abre «Exportar».
  - **Exportar:** «Mis leads» (`leads.exportar`: `/leads?panel=exportar`); todo, por entidad y rango; hasta 250.000 filas y 3 por hora.
  - **Importar** (`?entidad=`; «Destino» de los leads con `datos.importar.todo`; `?origen=`, activos donde crea): CSV ≤ 20.000 filas y
    10 MB → Columnas → Vista previa (500) → Importando («Reintentar» manda el mismo intento). Avance cada 5 s; sin avance en 2 min la
    retoma el sistema. En las rechazadas, un «ya existe» no nombra a nadie; el detalle dura 30 días.
- **Buscador** — `Ctrl/Cmd+K` o «Buscar» (todos): paleta sin URL. Sin texto, «Últimos abiertos» (8) y las acciones que `puede()`. Con
  texto (3 o más, 250 ms, cancela la anterior): hasta 5 por tipo y «Ver todos en Leads» (`/leads?q=`). Un teléfono no se busca.

## Permisos (matriz de referencia; el catálogo real vive en `permisos.ts` y se siembra en SQL)

- **Asesor:** crear lead y ver los suyos; cotizar; crear y ver vehículos (por origen); chat y tareas; importar leads (`leads.crear`) y
  deshacer su importación (24 h).
- **Logística:** crear y ver vehículos; mover de fase y aprobar documentos (por origen); chat y tareas. Los teléfonos del cliente en la
  unidad, sólo si se le da `logistica.cliente_telefonos.ver` (ningún rol de ejemplo la trae).
- **Repuestos:** proyectos, costos y cotizador de repuestos; chat y tareas.
- **Dueño:** todo lo anterior, más leads de otros (teléfono enmascarado), fórmulas, costos y margen, vitrina web y guías,
  equipo/roles/bloqueo/registro, exportar e importar todo, exportar su cartera (`leads.exportar`).

## Reglas transversales

Valen para toda pantalla, junto con `.claude/rules/ui.md` (no se repite aquí); cada pantalla dice sólo su excepción. Archivos, `?panel=` y
RPC de cada módulo: su `CLAUDE.md`.

- **El «⋯» en Configuración y Perfil** (`.claude/rules/ui.md`): con teclado, la tarjeta es un botón con nombre y el «⋯» va aparte; sin
  permiso, la acción apagada con su motivo; sin acciones, ni «⋯» ni clic. A la vista sólo los interruptores que guardan al instante, los
  enlaces del texto y las acciones de la página («Nuevo …», «Invitar»).
- **Ancho en Configuración y Perfil:** sin tope (tampoco el esqueleto); tarjetas en columnas de ≈ 20 rem; ancho legible sólo el texto
  corrido y los formularios.
- **Secciones**, **Sin saltos de interfaz**, **Estados obligatorios** y **Avisos con acciones**: `.claude/rules/ui.md`. **Cargando**: cada
  página de `(app)` con su `loading.tsx` de la forma de lo que dibuja (`scripts/guardas/estados-de-ruta.test.ts`).
- **Atrás, adelante, recargar y copiar el enlace** (toda pantalla con sesión): «Ir atrás» y «Ir adelante» (el historial del navegador: `router.back()` / `router.forward()`) y luego «Recargar la página», a la izquierda de la barra (bajo 28 rem, al
  pie del menú, los tres). «Ir atrás» sin página anterior en la pestaña va apagado con `title` «No hay página anterior»; «Ir adelante» se apaga si el navegador deja saber que no hay a dónde ir (Navigation API) y, si no, queda encendido y sin efecto. «Copiar el enlace de esta página»: flotante a la izquierda del chat (si el portapapeles falla, un modal con el enlace).
  Lo flotante publica su lugar (`--reserva-flotante-derecha`, `-abajo`) y el marco el alto de la barra (`--alto-de-la-barra`): lo pegado
  abajo lo deja libre (`deja-libre-lo-flotante`) y lo pegajoso de arriba va a `top-(--alto-de-la-barra)` (guarda `flotantes-sin-tapar`).
- **Destructivas:** papelera (vehículos, cotizaciones, leads) con «Deshacer» 10 s; purga y baja de usuario, diálogo que nombra el objeto;
  masivas irreversibles, confirmación tipeada.
- **Fotos:** toda foto abre el visor (`?visor=`: ← →, Esc, «3 de 12», miniaturas) en la tocada.
- **Vistos** (`/perfil` › «Vistos»): en las listas de vehículos, leads, cotizaciones, repuestos, logística y los chips de la agenda, lo no
  abierto en **negrita** y lo último visto con borde de acento y un ojo; nunca sólo el peso (texto para el lector). Sin saber qué se abrió,
  sin negritas. Aduana y notificaciones no marcan.
- **Barra de cambios sin guardar** (formulario de página): `sticky` abajo con «Descartar» y «Guardar», sin tapar el chat ni «Copiar el enlace»
  (se achica por la derecha; bajo 640 px sube sobre ellos); salir con cambios pregunta; «atrás» no.
- **Fechas de subasta:** en la zona de quien mira (`/perfil` › «Zona horaria»; si no, la de la empresa) con abreviatura; el tooltip suma la
  del patio y la de la empresa. Lo demás, en la zona de la empresa.
- **Formatos:** `Intl` con locale y moneda de la empresa (`es-BO`). **Modo Live** oculta monedas y lo que sus ajustes apagan (el servidor no
  lo manda); lo compartido sale completo. Densidad por usuario: filas de 36–40 px en escritorio, 48 en táctil.
- **Atajos:** `Ctrl/Cmd+K` buscar · `N` nuevo de la pantalla (si no hay, un lead) · `Shift+N` «Nuevo» · `Ctrl/Cmd+S` guardar (alta de
  vehículo: y cerrar; «Nuevo lead»: y otro) · `Ctrl/Cmd+Enter` guardar y seguir · `Ctrl/Cmd+B` plegar el menú · `Esc` cerrar o volver · `?`
  «Atajos de teclado». `Shift+N` y `?` no se disparan mientras se escribe.
- **Filtros:** el **botón de filtros** (sólo el ícono, a la izquierda del buscador; se llama «Filtros», «Filtros, 1 activo» o «Filtros, N activos» y
  cuenta los puestos en una insignia); panel lateral si el listado mide 40 rem o más (si no, hoja inferior), chips activos y «limpiar»;
  esquema declarativo por listado; vistas guardadas por usuario. Un formulario vuelve con `returnTo`.
- **Caja de la lista** (`<CajaDeLaLista>`): un listado con filtros, desde 768 px de ancho, 600 de alto y 40 rem de listado, entra en la
  pantalla y la página no se desplaza: la barra, los chips y la lista en una caja que llena el alto que queda y se desplaza por dentro, con
  la cabecera de la tabla pegada, el pie fijo (paginación, «Seguir buscando», la barra de lo elegido) y el panel de filtros del mismo alto,
  también por dentro. Un estado (vacío, por filtro, error) va centrado en la caja; el esqueleto mide lo mismo; al volver, la caja recupera
  su posición. En el celular, con el texto al 200 % o en una ventana baja, la página se desplaza como siempre.
- **Patrón de lista** (`.claude/rules/ui.md`): nombre pegado, entero hasta 16 rem; la tabla se desplaza dentro de su tarjeta; una parada de
  Tab por fila, y el foco vuelve ahí al cerrar el resumen. El «⋯» siempre a la vista y de 44 px. Lo que no se puede no aparece; lo visible
  pero imposible dice por qué.
- **Texto al 200 %** (WCAG 1.4.10): `.claude/rules/ui.md`; una tarjeta de menos de 16 rem apila sus piezas.
- **Paneles y modales con formulario:** cerrar con algo escrito (Esc, ✕, afuera, «Cancelar») pregunta **en el mismo modal o panel** («Seguir
  editando» o «Descartar»), igual que la acción de un aviso que deja la pantalla; «atrás» cierra sin preguntar y el borrador vuelve al
  reabrir. Guardando, no se cierra. El rechazo va **junto a su campo**, con el foco. Sin conexión, lo escrito queda y se guarda al volver.
- **Un modal nunca abre otro modal.** Celular al 200 %: título y pie fijos y la descripción se desplaza con el cuerpo
  (`e2e/modales-celular-200.spec.ts`: pie ≤ 26 % de la pantalla, cuerpo ≥ 45 % del modal).
- **Confirmaciones con URL** (`?panel=mover-oportunidad`, `salir-lead`, `purgar`, `deshacer-importacion`, `desvincular`,
  `etapas&eliminar=embudo`, `eliminar-origen`): «atrás» cierra, recargar reabre, no se cierran mientras actúan; si lo nombrado ya no existe,
  avisa y limpia la URL.
- **Barra de un listado (`<FilterShell>`):** el botón de filtros, la búsqueda (el ancho libre; marcador corto), «Vista y opciones» y
  «Nuevo».
  - **«Vista y opciones»** (`<VistaYOpciones>`): agrupa vista (`?vista=`), alcance (`?alcance=`), «Ítems por página» (`?por=`), vistas
    guardadas y «Más» (exportar, importar, papelera), cada uno con su permiso; sin nada, no hay botón. Popover desde 768 px, hoja inferior
    debajo, sin URL; el botón dice lo activo. Lo que lleva a otra lista o pantalla lo cierra; lo demás, no. Sin red, lo que navega queda
    `inert`.
- **Mínimo para buscar por nombre:** 3 letras o dígitos seguidos; un número (`5`, `#5`), desde un dígito. Bajo el mínimo lo dice y **no
  escribe `?q=`, no pide nada ni deja chip**; un `?q=ab` por URL igual (`e2e/leads-listado-busqueda-minima.spec.ts`).
- **Ítems por página** (leads, vehículos): 10, 25, 50 o 100, guardado en la cuenta (`listas.por_pagina`); `?por=` lo fija para esa página.
  Cambiarlo vuelve a la primera página y conserva filtros y búsqueda. Ni el kanban ni las papeleras (`docs/RENDIMIENTO.md`).
- **Barra superior:**
  - **«Nuevo»** (`?panel=crear`) ofrece, con `puede()` y en este orden: **Lead** (`leads.crear`, `?panel=nuevo-lead` donde se está) ·
    **Vehículo** (`vehiculos.crear`) · **Cotización** (`cotizaciones.crear`) · **Proyecto de repuestos** (`repuestos.editar`) ·
    **Seguimiento** y **Recordatorio** (`leads.editar`: se busca un lead **de tu cartera**, nunca por teléfono, y abre su ficha) ·
    **Evento** y **Tarea** (sin permiso). En la agenda, sólo Evento, Tarea y Recordatorio (`?panel=nuevo-en-la-agenda`). Con una sola opción
    abre directo; sin nada, no hay botón. El layout recibe claves, no permisos.
  - **Tipos de cambio:** los elegidos «En la barra» (hasta 3; sin ninguno, el por defecto), según el ancho. Al abrirlo, los vigentes con
    quién y cuándo cambió (nunca el correo) y el lápiz para quien los gestiona (en Live, sin moneda ni lápiz). «Compartir» (toda persona)
    arma imagen y texto de los tipos elegidos para copiar, descargar o compartir.
  - **«Buscar»** es sólo su ícono (nombre accesible «Buscar», `title` con `Ctrl/Cmd+K`), a la derecha, junto a lo demás de la derecha.
  - El Modo Live no está en la barra: es el ítem «Modo Live» del menú del usuario, sólo para quien puede encenderlo; con Live, sin campana ni chat.
- **Permisos en UI**: ocultar lo que nunca va a usar; deshabilitar con motivo lo que espera poder hacer (**dominancia**: lo que no puede dar
  nunca se esconde). RLS es la seguridad. **«Ver como»:** banner fijo «Viendo como <rol> · Salir»; cambia lo que se ve, no lo que se puede.
- **Conflictos:** todo formulario de edición manda `actualizado_en` esperado; `PT409` dice quién cambió y cuándo, con «Recargar». Barras que
  se desplazan: degradado donde siguen. **Movimiento**: View Transitions (fundido corto) y `prefers-reduced-motion`.

### Agenda (estados propios)

- La hoja no espera a los pendientes; un error de pendientes queda en su columna.
- **Topes:** 200 por clase con `<AvisoDeTope>` («Ver el día» o quitar clases); pendientes, los 500 más antiguos.
- **Permisos:** «Nuevo» siempre (Recordatorio con `leads.editar`); sin `leads.ver`, el evento no ofrece lead. Sin `agenda.ver_todo` no hay
  «Qué agenda ver» y `?de=todos` se ignora; los pendientes son siempre los propios.
- Cambiar de responsable, en el panel de la tarea, sólo para quien puede reasignarla.
- Al 200 %, la columna de pendientes pasa debajo.

### Chat (estados propios)

- **Entrar:** `chat.participar`. Una conversación que ya no es tuya (saliste, la borraron, perdiste `chat.global`) lo dice, nunca un 404. En
  el celular, lista e hilo son dos pantallas.
- **Hilo:** «Ver anteriores» por cursor y, en el tope, «Ir a una fecha».
- **Enviar:** Enter envía, Mayús+Enter salta de línea. Sin red o rechazado: «No enviado · Reintentar», con el mismo `id` (nunca duplica).
- **Editar:** lo propio, hasta 15 minutos (manda la base); queda «editado». **Borrar:** el autor o `chat.moderar` (`?panel=borrar-mensaje`);
  no se deshace: queda «Mensaje eliminado».

### Empresa (estados propios)

Detalle: `src/modules/empresa/CLAUDE.md`; Comprobantes, `src/modules/cotizaciones/areas/comprobantes/CLAUDE.md`.

- **Entrar:** `empresa.ajustes.gestionar` o `empresa.tipos_cambio.gestionar`; cada sub-sección con su permiso (sin él, todo a la vista y
  apagado con su motivo).
- **Datos de la empresa:** tarjetas Identidad, Región, Enlaces de ayuda, Datos legales y de contacto, Políticas, Logos, Íconos de la app
  (sin logo, apagada) y Compartir (`?panel=compartir`: la vista por defecto de la empresa).
- **Logos** (glosario «Variante del logo»): «Principal» y «Para fondo oscuro» fijas; hasta 12 propias; quitar una dice cuántas ventanas de
  cámara la usan.
- **Enlaces de ayuda:** hasta 30, sólo `https://`.
- **Monedas y tipos de cambio:** la **moneda base** no cambia con datos cargados. Un grupo por **par de monedas**; «En la barra», hasta 3.
  El por defecto no se desactiva; nada se borra.
- **Integraciones** (apibara, Web pública, Avisos push, Asistente de IA): la clave nunca se muestra y se carga aparte de la configuración;
  sin clave, apibara y el asistente no se encienden.

### Vehículos (estados propios)

Detalle de paneles y archivos: `src/modules/vehiculos/CLAUDE.md`.

- **Entrar:** `vehiculos.ver` en algún origen; pestañas = esos orígenes, también los desactivados («Inactivo»: se edita lo que hay, pero no
  se crea).
- **Lista:** filtros = los «filtrables» del origen más subasta, fase, categoría y año; lo inválido en la URL se ignora; cambiar de pestaña
  los suelta.
  - **Subasta** (`?subasta=`, sólo en un origen de subasta): «Cierra hoy», «Cierra en 48 h», «Cierra esta semana» (lunes a domingo, zona de
    la empresa), «Todas las vivas», «Sin resolver», «No ganadas»; sin elegir, no trae las no ganadas. Atajo «Sin resolver N».
  - **Orden** (`?orden=`, sólo subasta): «Más recientes» o «Cierre más próximo» (el de siempre con «Subasta» elegida).
  - **Fase** (`?fase=`, varias, y «Sin fase»).
- **Alta** (`?panel=nuevo`, «Nuevo» o `N`): un modal con las tarjetas del acomodo de su origen; mientras lo lee, el esqueleto del mismo
  tamaño. Foco en el campo que abre activo (persona → origen → fábrica). «Crear vehículo» (o Enter) abre **«Vehículo creado · <título>»**:
  «Ver la ficha», «Cotizar este vehículo» (`cotizaciones.crear`) y «Crear otro vehículo». `Ctrl/Cmd+S` crea y cierra («… #N creado» con
  «Abrir ficha»); `Ctrl/Cmd+Enter` y un pegado de varias líneas lo dejan abierto. Cerrar con algo escrito pregunta dentro del modal; el
  borrador y las verificaciones, como siempre. La edición sigue en drawer; desde la hoja de cotizar, el alta va en su panel.
- **Fotos:** sólo en «Editar imágenes» (`?panel=imagenes`): lo que no entra (no es foto, > 25 MB, repetida, pasa de 24) se dice antes de
  subir; reordenar con `Alt+←/→`; eliminar con «Deshacer».
- **«⋯» del vehículo** (igual en fila, tarjeta y ficha; `accionesDeVehiculo()`): **«Cotizar vehículo»** (principal, sin lead, `returnTo` =
  de donde salió) · «Compartir…» (`?panel=compartir-vehiculo&para=<id>`: el modal de «Cotizar»; ver «Cotización: compartir (estados propios)») ·
  «Editar» · «Editar imágenes» · «Publicar en la web…» · «Actualizar los datos» · «Ver actividad» · aparte, «Enviar a la papelera». Con el permiso y un vehículo que no edita, apagadas con motivo; sin el permiso, no están. «Actualizar los datos» sólo en
  subasta con apibara encendida.
- **Actualizar los datos:** avisa que gasta cuota; sin clave o cuota, «Ir a Integraciones» a quien configura y a quién pedírselo al resto.
  Conserva lo editado a mano.
- **Vitrina:** precio público vacío = «Consultar». Fase que no publica o web apagada: «Publicado, no visible».
- **Papelera:** enviar no pregunta («Deshacer» 10 s) y despublica; vinculado a un lead o fuera de su fase inicial, no puede ir. Restaurar
  vuelve sin publicar; purgar (`vehiculos.papelera.purgar`) nombra lo que borra y un lote pide tipear «purgar N».
- **Limpieza automática** (importados de subasta): a 3 días, banner con «Conservar»; filtro «Se limpiará pronto».
- **Situación** (`<BadgeDeSituacion>`): la fase, o «En subasta», «Sin resolver» o «No ganada». **Aviso de la ficha** (sólo «Sin resolver» y
  «No ganada»): «La ganamos» (mover de logística) y «No la ganamos» (con «Deshacer»); sin permiso de mover, a quién pedirlo. La no ganada ya
  no cuenta en logística ni en Inicio.
- **Ficha (`/vehiculos/[id]`):** cada bloque con su permiso: «Ver en logística» (`logistica.ver`), cotizaciones y «Costo estimado»
  (`cotizaciones.ver`), «Cotizar» (`cotizaciones.crear`), «Aprobar esta» (`cotizaciones.aprobar`, si no apagado), «Relacionados»
  (`leads.ver`), «Actividad reciente» (`actividad.ver`), «Repuestos · Proyecto #N» (`repuestos.ver`); sin ninguno, sin índice. La vitrina
  sin `vehiculos.vitrina`, apagada con motivo. Sin aprobada, «Costo estimado» «—» con «Cotizar». Origen manual: sin cuenta regresiva ni
  «Compra directa».

### Relacionados (estados propios)

Arriba de cada detalle: **en una línea** en logística (chips que abren un popover) y **compacta** en las fichas (`/vehiculos/[id]` con
`leads.ver`; `/leads/[id]` con `vehiculos.ver`). Grupos **Vinculado**, **Interesado** y **Cotizado** (con `cotizaciones.ver`). **Un grupo
sin nada no se dibuja** y sus acciones van al «⋯» del bloque.

- La leyenda va en el `title` y para el lector, no a la vista; sin botones sueltos.
- El lead nunca muestra el teléfono («Fuera de tu cartera» si se ve enmascarado).
- **Acciones** (cada una con su permiso; la base vuelve a exigirlas): «Cotizar», «Quitar interés» (con «Deshacer»), «Desvincular», «Vincular
  a un lead», «Marcar un interesado» y «Ver todos» (`?relacionados=`: de a 20 hasta 500).
- **Vacío total:** **una** acción a la vista (vincular). Lo que quien mira no ve se cuenta sin datos (un vínculo oculto no ofrece vincular).
  Tope «100+».

### Leads: configuración (estados propios)

- **Campos** (`leads.campos.gestionar`): el editor de campos de un origen, sin casillas ni «Comunes». Fijos: teléfono, nombre, tipo y que
  tenga origen.
- **El grupo de un campo se elige** (glosario «Grupo de campos») entre los activos; otra escritura de uno que existe no lo crea. Quitar un
  grupo con campos pide moverlos antes.
- **Impacto, con números y dentro del panel:** volver requerido, cambiar el tipo o eliminar con datos, sacar una opción en uso, dejar de ser
  «solo la cartera».
- **Orígenes del lead, tipos de lead y tipos de seguimiento:** nombre de hasta 40, sin repetidos; eliminar, apagado si algo lo usa (la
  papelera cuenta); tope 100.
- **Origen por defecto:** a lo sumo uno, activo. **Tipo de lead:** su clase («Prospecto»/«Cliente») no cambia y el último activo de una
  clase no se desactiva. **Tipo de seguimiento:** cualquiera se apaga.
- El alta ofrece los activos; la ficha muestra uno apagado «(inactivo)»; el CSV acepta nombre o clave de un activo y nunca crea.

### Leads: formulario de alta (estados propios)

Configuración › Leads › Formulario de alta (`/configuracion/leads/alta`; también «Acomodar el formulario» en el «⋯» de la tarjeta «Alta de
lead», que dice si el acomodo es de fábrica, propio o no se pudo leer): «Nuevo lead» en un lienzo, como la hoja de cotizar.

- **El lienzo:** el alta con datos de prueba (también los teléfonos extra), `inert`; cada tarjeta y cada control tiene «Elegir «X»». **La
  barra** (`flex-wrap`): «Vista» (Escritorio, el ancho del modal; Celular, 412 px apilado; `?vista=`), «Agregar tarjeta» (apagado con «Hasta
  20 tarjetas.»), «Restablecer» (apagado si ya es el de fábrica) y «Guardar» con su línea de estado. Una tarjeta vacía dice «Sin campos».
- **Elegir:** `?pieza=tarjeta-<id>|campo-<clave>`; una que no está no elige nada. La tarjeta elegida lleva bordes de ancho y alto y su «⋯»
  («Quitar», sólo vacía: en el acto, con «Deshacer»).
- **Mover:** la tarjeta, arrastrándola a un lugar libre (nada se corre; la marca dice si entra) o con Alt+flechas; Alt+Shift+flechas, su
  ancho y alto (hasta 6 filas). El control, a otro lugar de su tarjeta o a otra; Alt+flechas lo corre un lugar y Alt+Shift+←/→ cambia su
  ancho (un tercio, la mitad, entero). Cada movida se anuncia y la que no se hace dice por qué. En «Celular» las tarjetas no se mueven (el
  anuncio lo dice); los controles, sí.
- **Inspector:** un drawer al costado, no modal; cada cambio se aplica en el acto. Tarjeta: «Título» y «Descripción corta» (vacíos o «Usar el
  automático»), columna, fila, ancho y alto (lo que pisa, apagado con su motivo) y el ancho de cada control. Control: su tarjeta, su ancho y,
  en teléfono y nombre, «Obligatorio: se mueve, no se quita.». Ningún campo se quita aquí: se apaga en «Campos».
- **Guardar:** con la versión; `PT409` dice quién lo cambió y que recargar pierde lo no guardado; la validación, su motivo. Lo no guardado
  avisa con la barra de cambios sin guardar y vuelve al volver a la pestaña.
- **Restablecer** (`?panel=restablecer-acomodo`): vuelve el de fábrica para todos; un conflicto se dice dentro del diálogo.
- **Ilegible:** «No se pudo leer el acomodo guardado. Se usa el de fábrica.» con «Restablecer el acomodo»; el lienzo arranca del de fábrica.
- **Celular (< 1.024 px):** sin editor; el formulario a 412 px en sólo lectura, con «El acomodo se edita desde una pantalla de 1.024 px o más.».
- **En el alta:** uno ilegible dibuja el de fábrica sin aviso; un campo nuevo cae al final de la última tarjeta con otro de su grupo.

### Vehículos: alta por origen (estados propios)

La pestaña «Alta» de un origen (`/configuracion/origenes/<id>/alta`, `origenes.gestionar`): el editor de «Leads: formulario de alta» con el
alta de vehículo de ese origen (datos de muestra; «Traer de la subasta» apagado o su aviso) y la tarjeta «Campo que abre activo».

- **Campo que abre activo** (`?panel=campo-activo`, en todo ancho): «De fábrica (<campo>)» o un control del alta. `PT409`: «Ana cambió el
  campo que abre activo hace 3 min.» con «Recargar».
- **Acomodo:** `PT409`: «Ana cambió el acomodo del alta hace 3 min.», «Recargar» y «Si recargas, se pierde lo que no guardaste.». Ilegible y
  celular, como en leads. Guardado, el próximo alta de esa pestaña del navegador lo lee.

### Flujos: configuración (estados propios)

Componentes, URL y RPC: `src/modules/flujos/CLAUDE.md`.

- **Entrada:** la pestaña Fases de un origen con `flujos.configurar` o `logistica.catalogos.gestionar`; Repuestos › Configuración › Flujo
  con `repuestos.configurar`.
- **Lectura** (sólo `logistica.catalogos.gestionar`): se ve y se abren fases, sin crear, mover, vincular, ordenar ni «Revisar»; los
  catálogos sí se cambian.
- **Sin selector:** cada página abre un flujo fijo.
- **Empezar el flujo** (sin fases): «Empezar con las fases de…» otro origen (lo que no se copió se lista) o «Empezar en blanco».
- **Barra del flujo:** sin título ni frase de ayuda (la región la nombra su pestaña): «Reglas del flujo», el grupo «Catálogos»
  («Catálogos de logística (drawer)»), «Ver como lista» / «Ver como diagrama», «Nueva fase» y, al final, el botón de avisos de «Revisar»
  («Flujos: revisar (estados propios)»). La pestaña arranca directo con el diagrama o la lista.
- **Diagrama** (`diferido()`, por defecto desde 768 px): cada fase **donde se la dejó** (una posición por flujo, para todos; sin mover, el
  acomodo automático).
  - **Mover:** arrastrar **no cambia el orden** (va por el «⋯»); con teclado, flechas (Shift, de a 10). Sin red, reintenta solo.
    **Ctrl/Cmd+Z** deshace (hasta 50). «Ordenar solo» vuelve al acomodo automático.
  - **Crear:** doble clic en el vacío. **Vincular:** arrastrar el **asa de la fase** a otra caja crea la salida. **Flechas:** su etiqueta
    abre la salida; Supr la quita.
  - «Ver como lista» es la versión para lector. **Celular:** sin asa ni arrastre.
- **Lista de fases:** orden de la base. Tope 200.
- **Panel del flujo** (`?fase=<id>` o `?seccion=reglas`): desde 1024 px, al costado y no modal.
  - **Tres pestañas** (`&pestana=`): **Reglas** («Requisitos para entrar», «Salidas y quién mueve», «Reglas que la afectan»), **Identidad**
    y **Ajustes** (un solo formulario). Guardar con un error en otra pestaña la abre.
  - `?seccion=` gana a `?fase=`; un id ajeno se ignora.
- **Conflicto:** «Otra persona cambió este flujo · Recargar».

### Flujos: revisar (estados propios)

- **Botón de avisos** (`<BotonDeAvisos>`, el de la hoja) al final de la barra del flujo: ícono de alerta y el número de errores y avisos
  (`200+` con más del tope); abre un modal `?panel=avisos-del-flujo` con la lista. Sin avisos o mientras se lee, no se dibuja (nada dice
  «sin avisos»); si la lectura falla, el botón lo dice y el modal ofrece «Reintentar». La misma lectura marca cajas (el ⚠), lista y panel.
- Cada aviso con la **palabra** de su nivel (error › aviso › información); la información no cuenta en el número (sólo ella: ícono sin
  número). Tope 200. «Ir a la fase» (de un aviso de fase) cierra el modal y abre `?fase=<id>`.
- Se relee tras guardar. **No frena:** nunca impide guardar ni arregla solo.

### Catálogos de logística (drawer)

Sobre el diagrama, «Catálogos»: Puertos · Navieras · Categorías de gasto · Tipos de documento (en repuestos, sólo Tipos de documento), en un
solo `<Drawer>` por `?panel=`. Lo cambia `logistica.catalogos.gestionar` en el origen (los tipos propios, también quien configura el flujo).

- **Grupos:** «De <origen>» y «Compartidos». El compartido que tapa un propio de su clave dice «Tapado por el de <origen>».
- **Nuevo:** «Para»: «Sólo de <origen>» (por defecto) o «Compartido con todos los orígenes». Editar un compartido avisa que cambia para
  todos.
- **Nada se elimina** (se desactiva), salvo un tipo de documento sin uso. Sin permiso, en lectura.
- Estados: «Logística: estados propios» y «Flujos: tipos de documento (estados propios)».

### Flujos: tipos de documento (estados propios)

- **Grupos:** «De <origen>» (`flujos.configurar`, `repuestos.configurar` o `logistica.catalogos.gestionar`) y «Compartidos»
  (`logistica.catalogos.gestionar` en cada origen que los usa); tope 100.
- **Tapado:** misma clave sin contar mayúsculas, tildes ni espacios; lo que ya lo pide no cambia y un requisito nuevo no lo ofrece.
- **Con uso, «Eliminar» está apagado.** Si llega uso entre tanto, la base lo desactiva.
- **Vencimiento:** «No vence», «Quien lo sube escribe la fecha» o «Vence tantos días después de subido». Formatos: al menos uno.
- «Crear tipo de documento» desde un requisito lo deja elegido.

### Flujos: fases (estados propios)

- **Nueva fase:** nombre, color de una paleta cerrada y tipo (Intermedia, Inicial, Final); va al final. Tope 200.
- **Ordenar:** con más de 200 fases, apagado.
- **Jubilar o eliminar:** sin unidades ni historial se elimina; con ellas se jubila (deja de ser destino; se reactiva). Bloqueada si otras
  fases la esperan o es la única inicial activa.
- **Ajustes:** **En el flujo** («Es la subasta» sólo en un origen de subasta), **Alerta por demora** (vacío = la de la empresa, 0 la apaga;
  repetir cada 1 a 720 horas), **Transporte y aduana**, **Web y portal**.
  - Inicial y final a la vez, o portal sin nombre para el cliente: error. Marcar «Es inicial» no desmarca a la otra.
  - Una regla del flujo apagada apaga su interruptor con motivo; uno encendido siempre se puede apagar.

### Flujos: requisitos para entrar (estados propios)

- **Agregar:** **Dato** («Pagos confirmados» pide 1–100 %; con su regla apagada, avisa que nadie podrá cumplirlo), **Documento** (mínimo y
  máximo de archivos ≥ 1) o **Espera** (una fase del otro flujo; con la regla «Esperas» encendida). Nace informativo.
- **Editar:** no cambia clave, tipo ni «Bloqueante».
- **Bloqueante:** encender cuenta antes las unidades que quedarían fuera de regla y confirma: no se mueven, quedan marcadas.
- **Fuera de regla** (`?panel=fuera-de-regla`): por fase, cuántos requisitos faltan. Tope 50.
- Tope de 500 requisitos.

### Flujos: salidas y quién mueve (estados propios)

«Salida»: transición que sale de la fase; «entrada», la que llega.

- **Quién puede mover a esta fase:** roles elegidos (vacío = cualquiera con el permiso de mover); quien mueve a cualquier fase siempre
  puede.
- **Salida:** destino activo y distinto, que no cambia (quitar y crear); acción hasta 40 (vacía, «Mover»); quién mueve por ella (vacío = la
  lista del destino).
- Quitar no mueve a nadie. Tope de 500; el reintento repite el id y «ya existe» cuenta como hecho.

### Flujos: reglas y oferta de transporte (estados propios)

- **Reglas** (`?seccion=reglas`): un interruptor por regla (repuestos no tiene «Vitrina web», «Portal del cliente» ni «Aduana»). Apagar una
  con uso no escribe: dice quién la usa; sin uso, con «Deshacer».
- **Oferta de transporte** (con «Transporte»): puertos y navieras activos del origen; sin marcar ninguno, se ofrece todo. Uno desactivado se
  ve «(inactivo)». Tope 200.

### Logística: estados propios

**La barra y el origen.** Toda página de Logística lleva una barra de alto fijo en dos filas: los **orígenes** con `logistica.ver` cuyo
flujo usa la regla `logistica` y las **pestañas del origen** (Cadena y Bandeja del día siempre; Embarques si el flujo usa `transporte` o
`contenedor`; Aduana, `aduana`; Gastos, `gastos` o `pagos`; las de un área, con su permiso en el origen) y ⚙ «Configurar». Todas llevan
`?origen=`.

- Otro origen conserva la pestaña si la tiene; si no, va a su Cadena limpia. Sin `?origen=`, el **último origen** elegido sin redirigir (si
  ya no vale, el primero que ves, sin avisar); elegirlo lo guarda sin esperar. La página de un vehículo marca su origen y no lo guarda.
- Ningún origen con logística: sin barra, con «Configurar orígenes» si configuras alguno. `?origen=` sin permiso, inactivo, apagado o
  desconocido: lo dice con «Ir a <primer origen>». Flujo ilegible: Cadena, Bandeja del día y qué pestañas faltan. Una pestaña que el flujo
  no usa: «<Origen> no usa X.» con «Ver la cadena».

La unidad vive en `/logistica/vehiculo/<id>` (cabecera, cadena, tarjetas y «Qué falta» al costado) y en dos drawers:
`/logistica/gastos?vehiculo=<id>` (una columna, sin cadena) y el del ítem de repuesto (`?item=`, compuesto por `repuestos`). En un drawer
cada tarjeta abre la suya en `?seccion=<tarjeta>`. El atajo de una falta abre la tarjeta de su hueco.

- **Entrada:** RLS de `vehiculos` y `logistica.ver` en su origen. Inexistente, en la papelera, invisible o con id inválido: «Este vehículo
  ya no está disponible», nunca «sin permiso» (confirmaría que existe).
- **Cabecera** (alto fijo): portada, título (el primer `h2`), VIN y lote, origen, situación (fase, «Sin fase», «En subasta», «Sin
  resolver»), días en la fase con «Demorada» (demora de la fase o de la empresa) y «Relacionados» **en una línea** (`leads.ver`).
  Con `logistica.cliente_telefonos.ver` en el origen y la unidad en logística, el bloque «Cliente» (glosario: «Teléfonos del cliente»):
  el principal con copiar, WhatsApp y llamar, y «+N» abre todos; si no, «Sin cliente vinculado», «El cliente no está disponible» o «No se
  pudieron leer los teléfonos» con «Reintentar», del mismo tamaño. En el Live, no.
  **Tocarla abre la ficha completa** (`?ver=ficha`, con «Abrir en Vehículos» si lo ves); un relacionado se toca aparte.
- **Cadena** (alto fijo): las pasadas (la última a la derecha; «Cambios anteriores» si el tope cortó), la actual centrada y las que faltan
  por el camino principal, punteadas; sin fase, las iniciales. Un solo Tab, ← → Inicio Fin; Enter **elige** (`?fase_vista=`, `replace`, sin
  servidor) y «Qué falta» la muestra con «Volver a la actual»: una pasada, cuándo, quién («Sistema») y su nota; un destino, sus requisitos
  con mover; otra, por qué no se llega, sin «Mover». Una `?fase_vista=` ajena o que ya es la actual se quita.
- **Tarjetas** (Documentos · Transporte · Repuestos · Aduana · **Dinero** · Notas · Historial; cada una con su permiso y su regla):
  **alto fijo**, hasta tres líneas de resumen acotadas leídas en el servidor (nunca en el navegador; Dinero, sin sumar montos), un renglón
  de aviso y su «⋯». Lo que traba mover marca la tarjeta que lo resuelve. Tocarla abre su hueco (`?hueco=<tarjeta>`); Dinero, en
  **pestañas** (`?dinero=gastos|pagos|margen`, sin sumar al historial). `?subir=documentos` y `?panel=pago&pago=<id>` abren su tarjeta
  solos. Cerrar un hueco con cambios relee los resúmenes.
- **Subir documentos** (`?subir=documentos`, sobre Documentos): sin fallos se cierra solo; con fallos, «Reintentar los N que faltan». En la
  bandeja, cada archivo abre la vista previa sólo para ver.
- **Documentos (la lista del drawer)**: **miniatura** (mismo tamaño antes y después), nombre, estado y vencimiento en texto y su «⋯». La
  fila abre la **vista previa** (`?documento=<id>`, tamaño fijo): imagen con zoom, PDF en el visor del navegador (sin él, abrir o
  descargar), ← → (no al escribir el motivo), «2 de 7» y el pie fijo con Aprobar, Rechazar con motivo y «Visible en el portal». Sin archivo
  no abre.
- **«Qué falta» al costado** (desde 56 rem): la página no se desplaza a 1440×900 ni a 1280×800; al 200 %, una columna.
- **Celular y tableta vertical:** una columna y la barra «Mover» abajo (con `flujos.mover`) que lleva el foco a «Qué falta»; el mismo DOM
  (`@container`). La ficha del vehículo enlaza «Ver en logística» y no dibuja «Qué falta».
- **«Qué falta» y mover**: una tarjeta por destino (salidas de la actual; sin fase, las iniciales); cada requisito **dicho con texto**
  (cumplido o falta, obligatorio o informativo, su detalle) y, en cada falta, **lo que la destraba**: un botón con verbo y objeto («Subir
  «BL»», Revisar, Completar, Registrar, Ir a…, Pedirlo) y hasta dos más en su «⋯». «Subir» abre Subir documentos con el tipo; «Revisar», el
  grupo del tipo (no se aprueba sin mirar el archivo); «Completar», su campo; «Registrar», un pago nuevo. Sin permiso: «Pedirlo»
  (`agenda.tareas.asignar`) o a quién pedírselo. Regla apagada: nada. **En un drawer**, lo que sale de la pantalla dice «Abrir la unidad».
  **Sin red**, todo apagado.
- **«Pedírselo a alguien»** (`?pedir=requisito&falta=<id>`): crea una tarea que nombra la falta; quién puede, en radios (más de 20, buscar
  desde 3 letras); nadie, a quién pedírselo. Si ya no falta o esa persona ya no recibe tareas, lo dice.
- «Elegir» abre la nota (obligatoria si la fase o la salida la piden) y el botón de la salida, apagado con su motivo; `Ctrl/Cmd+Enter`
  envía; al lograrlo, el foco al título del panel.
- **«La ganamos»** (`?ganada=si`, desde la ficha o la línea de la subasta sin resolver): sólo destinos fuera de la subasta; mover la anota
  ganada en la misma operación.
- **Conflicto:** quién y cuándo, «No se movió nada.», «Ver cómo quedó» y «Recargar» (conserva la nota). Una unidad **fuera de regla** lo
  dice arriba. Tope de 12 destinos; relee al volver el foco (5 s entre lecturas).
- **Hueco «Transporte»:** **«Dónde viaja»** primero; con embarque, sus datos no son campos: **«Editar el embarque»** (sin
  `logistica.transporte.editar`, «Ver el embarque»). **«Elegir o crear»** (`?transporte=donde-viaja`): contenedor (si el flujo los usa) o
  embarque, nunca de otro origen; los primeros 10 o buscar desde 3, o «Nuevo»; si ya va en otro, «Moverlo». Una línea de alto fijo dice a
  cuántos vehículos alcanza lo del embarque.
- **Sin embarque**, ruta y fechas son del vehículo; «Guardar» manda sólo lo cambiado. El selector ofrece la oferta del flujo (vacía = lo
  activo del origen) y siempre lo guardado, rotulado «(de otro origen)», «(tapado)», «(inactiva)» o «(fuera de la oferta)»: nunca se vacía.
  «Completar» de un contenedor o booking lleva a «Elegir o crear»; el de lo del embarque, a «Editar el embarque». Unidad de repuesto:
  `TEXTO_DE_REPUESTO`.
- **Notas e historial**: notas ≤ 2.000; la de un cambio de fase no se edita; «Editar», sólo la propia. **No hay «Borrar»** (el borrado suave
  pide una RPC). De a 20 hasta 500 con «Ir a una fecha». En la página el Historial filtra por fase y quién en la base (`?historial_fase=`,
  `?historial_quien=`); en un drawer, sin filtros.
- **Lote** — con `flujos.mover`, casillas en la lista de una fase (una sola fase, hasta 200; «Sin fase» no). «Mover a…» abre `?panel=lote`
  (`destino`, `contenedor`, `embarque`; la selección no sobrevive a recargar): cuántas pueden, «Mover los N que pueden» y el resultado
  entero con «Reintentar los N». `?contenedor=` o `?embarque=` cargan sus unidades de una misma fase y dicen cuántas quedan fuera.
- **`/logistica/bandeja` (la bandeja del día):** Demorados, Trabados, Documentos por aprobar, Documentos por vencer, Llegadas esperadas,
  Salen hoy y Subastas sin resolver, cada uno con su número acotado, 5 filas y «Ver todos». Cada fila, su acción con su permiso («Mover»,
  «Ver qué falta», «Revisar», «Renovar», «La ganamos» / «No la ganamos» con «Deshacer»; si otra persona la resolvió, lo dice). **Vacía**,
  «Nada pendiente hoy»; el error de **un** grupo no tumba los demás; un grupo vacío o sin su permiso no se dibuja.
- **`/logistica` (la cadena):** una línea por fase (color, cifra acotada, barra con demorados y trabados dichos en texto); «Sin fase» (con
  vehículos) primero y las jubiladas con vehículos al final. Origen sin fases: «Configurar los flujos» (con `flujos.configurar`).
  **Dónde está** (`?q=`): hasta 10 del origen; con dos orígenes o más, `?en=todos`.
- **`/logistica/fase/[fase]` (la lista de una fase):** la selección sobrevive a «Siguiente»; una fase que ya no es de la cadena del origen
  lo dice.
- **`/logistica/bandeja/[grupo]`:** de a 20; sin `?origen=` (desde Inicio), el último origen. Si la base paró de recorrer, «Seguir
  buscando».
- **Listas de `/logistica/*`** (y la de una fase, de a 50): por cursor, sin total ni «Anterior» («Siguiente» y «Volver al principio»).
- **`/logistica/gastos`** (`logistica.ver` y `logistica.gastos.ver` o `logistica.pagos.ver`): `?ver=gastos|pagos` (con las dos claves;
  cambiar conserva el origen, no los filtros); filtros categoría, «Sin confirmar» y fecha; **ninguna suma**. La fila abre la unidad
  (`?vehiculo=`) sin perder filtros y la lista se relee al cerrar.
- **`/logistica/embarques`** (`logistica.ver`): `?grupo=embarques|contenedores` (según el flujo), también los vacíos; tarjetas o tabla
  (`embarques.vista`). Si la base revisó 500 sin llenar, «Seguir buscando».
- **La página de un embarque** (`/logistica/embarques/<id>`): una sección por contenedor y «Sueltos»; `?falta=1`; sus acciones, cada una en
  su `?panel=`.
- **El drawer de un contenedor** (`?contenedor=<id>`): «Mover el contenedor» abre el lote; lo del embarque cambia para todos sus vehículos.
  Id inválido, inexistente o invisible: la misma respuesta.
- **`/logistica/aduana`** (`logistica.ver` lee, `logistica.aduana.gestionar` escribe): declaraciones del origen y las «Sin vehículos»;
  filtros `canal`, `pagada`, `q`; tributos pagados o de cuántos faltan («y de unidades que no ves»); vencimiento en texto (vencida, hoy,
  mañana, en N días hasta 7; una pagada no alarma); resumen en `?declaracion=<id>`, sin montos. El hueco «Aduana»: la vigente, canal,
  vencimiento y tributos con «Ir a Gastos».
- **Escribir:** `?panel=nueva-declaracion` (número único) y `?panel=editar-declaracion&declaracion=<id>`. «Guardar vehículos» manda todo
  junto (hasta 200). «Asignar canal» (`?panel=canal`) pide un vehículo, fija la composición y no se quita.
- **Catálogos de logística: estados:** el patrón, en «Catálogos de logística (drawer)». 23505, junto al nombre; 42501, arriba, nombrando el
  origen. Desactivar uno en uso dice cuántos lo usan.
- **Categorías de gasto:** se desactivan, no se eliminan; la de propósito «Tributos» no cambia de propósito.
- **Prorratear** (`?panel=prorratear`): categorías comunes a todas las unidades; lo de cada una y la suma antes de confirmar; más de 200 no
  se reparte.
- **Estados de la página de la unidad:** `EsqueletoDeLaUnidad` (`loading.tsx`); un hueco sin permiso no aparece; uno que falla al dibujar,
  `LimiteDelHueco`. Topes: documentos 50, notas e historial 500, gastos y pagos 50 con «Ver todos en Gastos».
  - Un resumen ilegible lo dice y la tarjeta abre igual; sin red al pedir el código de un hueco, el aviso de `diferido()`.
  - **Dinero:** un **modal corto** (`?panel=gasto&gasto=<id|nuevo>`, `?panel=pago&pago=<id|nuevo>`): lo esencial arriba, «Más datos» a la
    vista. El tipo de cambio reserva su renglón (en la moneda base, «No aplica»). Sin categorías activas, «Cargar categorías»
    (`logistica.catalogos.gestionar`) o a quién pedírselo. Un pago confirmado, sólo lectura con «Anular pago»; el anulado sale de la lista
    (su motivo, en la actividad). Filas con **sólo su «⋯»**.
  - **Margen:** la cifra de la base (nula, «Sin venta registrada», nunca 0) y `?panel=desglose-del-margen`.
  - Límite: con «Ver como», la franja hace desplazar la página.

### Tablero: estados propios

- **`/tablero`** (`tablero.metricas.ver`; sin él, tampoco en el menú): `?periodo=mes|mes-anterior|90d` (desconocido, «Este mes»). Cada
  widget con su `<Suspense>` y su error; uno sin permiso no se muestra ni se ofrece.
- **Cifras:** cada una un grupo «Título: valor»; una tasa nula es «Sin datos», nunca «0 %».
- **Gráficas:** leyenda en texto, «Ver como tabla» (`?panel=tabla&grafica=<widget>`), topes dichos (10 orígenes, 20 personas).
- **«Margen del mes»** (con `logistica.margen.ver`; suma sólo esos orígenes): `<Monto>`, nulo «Sin venta registrada»; dice cuántos vehículos
  entran y cuántos no tienen venta.
- **«Cola de la web»** (con `web.cola.gestionar`): turnos, tasa de contacto (sin los directos), mediana hasta «Contacté», cuenta por estado
  y por persona.
- **«Personalizar»** (`?panel=personalizar`, conserva el período): mostrar y ordenar cada widget; guarda al cambiar; «Restablecer» (apagado
  si ya está de fábrica).

### Cotización: niveles de acceso y quién crea y quién ve (estados propios)

`/configuracion/roles?bloque=cotizaciones` desplaza hasta el bloque «Cotizaciones» de la matriz. **Un nivel retirado se deshace** y
**el motivo de por qué no se elimina viene de la base**.

- **Quién entra:** quien ve la matriz (`equipo.roles.ver` o `gestionar`). Con sólo `ver`, lectura: sin «+ Nuevo nivel» ni «⋯»; el motivo va
  en «Avisos de Roles y permisos», no en línea.
- **Niveles de acceso:** «Todos» (fijo, sin celdas ni «⋯») y dos filas por nivel (`Ver el nivel «X»`, `Editar el nivel «X»`, celdas por
  origen); el «⋯» (Renombrar · Retirar/Restaurar, que guardan solos con «Deshacer» · Eliminar) en la primera. Retirado: apagado, con
  «Retirado». «Costos» se renombra y retira, no se elimina. Tope de 10 (con «Todos» y los retirados).
- **Eliminar con uso:** apagado con lo que dice la base; sin uso, `?panel=eliminar-nivel&nivel=<id>`. Nuevo y renombrar:
  `?panel=nuevo-nivel`, `renombrar-nivel&nivel=<id>` (vacío, > 40 o repetido, junto al campo). Si los niveles no cargan, el error va en el
  renglón de «Todos» y la matriz sigue.
- **Dónde se nota:** cada nivel son **dos permisos por origen**; el dueño los recibe al nacer.

#### Quién crea y quién ve

Un modal (`?panel=quien-crea-y-quien-ve`, con `?origen=<id>`) desde «Ver quién crea y quién ve», bajo el título del bloque: por rol, si crea
y cuáles ve (`cotizaciones.crear`, `cotizaciones.ver`, `cotizaciones.privadas.ver`). Cada cambio guarda solo, por las mismas RPC y versiones
de rol que la matriz. Se pide al abrirlo; al cerrar se va el `?origen=`.

- **Lugar:** «Todos los orígenes» y cada origen, sólo con dos orígenes o más o si algún rol tiene uno de los tres permisos en un origen
  suelto. En un origen, lo que ya da «Todos los orígenes» queda apagado con su motivo.
- **El cuadro:** desde 768 px, Rol | Crea | Ve. «Crea», un interruptor (`Crea: <rol>`); «Ve», un `<select>` nativo (`Ve: <rol>`): «No ve» ·
  «Sólo las suyas» · «Todas menos las privadas» · «Todas, también las privadas». No se da lo que quien mira no tiene; un rol con permisos
  que no tiene se lee, con su motivo.
- **Guardar:** una elección puede ser dos RPC en orden (dar «ver» y después las privadas; al bajar, al revés), cada una con la versión que
  devolvió la anterior. Si falla tras guardar una parte, lo dice con «Recargar».
- **Estados:** carga con la matriz; sin roles, invita a «Nuevo rol».

### Cotización: privada (estados propios)

La que sólo ven quien la creó y quien puede ver las privadas de su origen (`docs/GLOSARIO.md`). Quién la ve lo decide la base; la marca se
ofrece sólo a quien la creó.

- **Al guardar una nueva:** el interruptor «Privada» en la fila de los pasos de la hoja (`?privada=si`); sale de la URL al guardar y
  «Cotizar otra» nace pública.
- **En una guardada:** el «⋯» de la guardada y el del listado ofrecen «Hacer privada» / «Hacer pública» (con «Ver como», decide la persona
  real); apagada con su motivo en una final, en la aprobada de su vehículo o con algo sin guardar.
- **La insignia:** «Privada» con un candado, en la tabla, la tarjeta, la línea de un grupo, el resumen y la cabecera.
- **Aprobar una privada:** «Aprobar…» avisa antes que deja de ser privada (`?panel=aprobar-privada&para=<id>&desde=…`); su «Deshacer» no la
  vuelve privada.
- **Marcarla final:** la pregunta de siempre suma que deja de ser privada.
- **Sin permiso:** la privada ajena no existe: ni en el listado, la búsqueda, el buscador, «De este vehículo» ni los relacionados; su URL,
  «ya no está disponible».

### Cotización: comentarios (estados propios)

La sección «Comentarios» bajo la hoja de una guardada: un nivel de respuestas, los adjuntos arriba; favorita, reportar y moderar en la
cabecera.

- **Cuándo se lee:** la primera vez que está a la vista (o enseguida con `?panel=borrar-comentario` o `quitar-adjunto`). Sin acceso, sin
  campo.
- **Comentar y responder:** lo más nuevo primero, `Ctrl/Cmd+Enter`. «Responder» sólo en una raíz (también eliminada). Vacío o > 4.000, el
  motivo sin pedir nada.
- **Editar y borrar:** «Editar» lo propio y vivo (`Esc` cancela sin preguntar). «Borrar» lo propio o, con `cotizaciones.moderar`, lo ajeno
  (`?panel=borrar-comentario&comentario=<id>`); en una raíz, sus respuestas quedan bajo «Comentario eliminado.», que se va con la última.
- **Cuántos:** de a 20 raíces con sus primeras 20 respuestas, hasta 500 con «Ir a una fecha». Sin tiempo real: lo ajeno aparece al recargar.
- **Adjuntos:** para quien puede guardar la cotización (PDF, imágenes o Word, ≤ 25 MB, hasta 20); de a uno, y un fallo deja su fila con
  «Reintentar» y «Descartar». «Descargar» pide una URL firmada al tocarlo (60 s); «Quitar» (quien lo subió y aún puede adjuntar, o quien
  modera) en `?panel=quitar-adjunto&adjunto=<id>`. Sin miniaturas.
- **Favorita, reportar y moderar** (el «⋯» de la cabecera): «Favorita» (privada y optimista); «Reportar…» (`?panel=reportar`, motivo ≤ 500;
  el propio se cambia o se retira); quien modera (`cotizaciones.moderar` y, en una final, `cotizaciones.final.gestionar` del origen)
  invalida, descarta los reportes o reactiva en `?panel=moderar&accion=invalidar|descartar|reactivar` (`<Confirmar>` con los motivos, hasta
  20). «Inválida» la ven todos; «Reportada», sólo quien modera. Una inválida no ancla al vehículo; invalidar y reactivar descartan lo no
  guardado de la hoja.

### Barra de la fórmula (estados propios)

Planilla, Hoja y Tarjeta de la página del origen comparten una barra arriba (`docs/GLOSARIO.md`); el editor va debajo, a todo el ancho.

- **A la izquierda:** el selector «Fórmula: <nombre> (activa) ▾» y el estado (**Cambios sin guardar**, **Borrador**, **Publicada vN**; lo no
  guardado manda); en la Planilla, ⓘ «Información de la fórmula». **A la derecha:** «Versiones», «Tablas» y las del editor
  (`<AccionesEnLaBarra>`).
- **Versiones** (`?panel=versiones`, en la Planilla, con revertir; desde Hoja y Tarjeta lleva ahí). **Tablas** (`?panel=tablas`:
  «Cotización: tablas (estados propios)»).
- **Estados propios:** sin fórmulas, «Empezar la fórmula» (en blanco o copiando la de otro origen); una archivada, sin editor, con «Copiar»
  e «Ir a la fórmula de trabajo»; una `?formula=` ajena o que ya no existe, lo avisa y muestra la de trabajo.
- **Fuera de la página del origen** (la puesta en marcha): los botones del editor, sin barra.
- **Mientras carga:** el selector pide su lista (diferida) al tocarlo.

### Cotización: fórmulas del origen (estados propios)

Configuración › Orígenes › un origen › Planilla, Hoja o Tarjeta (`cotizaciones.configurar` en el origen); la activa es la que se cotiza.

- **La lista** (el popover del selector): la activa primero («Activa · vN»), las demás por nombre con su estado; el nombre enlaza a
  `?formula=<id>` en la misma pestaña. Hasta 50: en el tope, «Nueva fórmula» apagada.
- **El «⋯»:** Renombrar · Copiar · Activar… · Eliminar (nunca estuvo activa) o Archivar (lo estuvo). La activa no ofrece «Activar…» y dice
  por qué no se archiva; sin planilla guardada o sin tarjeta, «Activar…» apagada. Una archivada sólo se renombra o se copia.
- **«Archivadas»**, plegada debajo: al abrirla lee de a 20 hasta 500; «Reintentar» no pierde lo cargado.
- **Nueva fórmula** (`?panel=nueva-formula`; Copiar, con `&copia=<fórmula>`): en blanco, copia de este origen o de otro (si la persona
  configura otro); de otro origen se copia su publicada o, si no tiene, su borrador; una copia propone «<nombre> (copia)». Sin tipo de
  cambio, «Abrir Monedas». Abre su planilla.
- **Los avisos de la copia** (de otro origen): la planilla abre `?panel=info-formula` con lo que cambió al copiar (tablas creadas o usadas y
  datos del vehículo que el origen no tiene, también marcados en su fila) hasta «Ocultar».
- **Renombrar** (`?panel=renombrar-formula&cual=<id>`), **Archivar** y **Eliminar** (`<Confirmar>`; eliminar una ya usada ofrece
  «Archivar»).
- **Activar…** (`?panel=activar-formula&cual=<id>`): qué se publica, cuál deja de cotizarse y la nota obligatoria. Un rechazo que nombra una
  fila (`?fila=<nodo>`), un lugar de la tarjeta (`?lugar=`) o una pestaña ofrece ir ahí sin perder la nota. Por URL, una ya activa,
  archivada o inexistente: avisa y limpia.
- **Archivar o eliminar la elegida** lleva a la pestaña sin `?formula=` (la de trabajo).
- **Modo Live:** los montos, sin su moneda.

### Cotización: fórmula (estados propios)

Configuración › Orígenes › un origen › Planilla (`/configuracion/origenes/<id>/planilla?formula=<fórmula>`): ver, publicar, revertir,
descartar y editar una fórmula del origen; `?fila=<nodo>` elige esa fila al abrir y se borra. Qué toma cada columna, referencias A1, filas,
bandas, decimales y unidad de ejemplo: `docs/COTIZADOR.md`.

- **Quién entra:** `cotizaciones.configurar` en ese origen, aunque no tenga los niveles (la policy `formulas: leer` lo vuelve a decidir),
  también inactivo. Sin la clave, la pestaña apagada con su motivo; uno ajeno, «No puedes abrir este origen».
- **Información de la fórmula** (`?panel=info-formula`, el ⓘ junto al estado; en la puesta en marcha, arriba de la planilla): sobre la
  planilla no hay tarjetas. Secciones Publicada (o que sin ella no se cotiza), Borrador (autor, nota, versión de partida, si quedó atrasado;
  «Descartar el borrador…») y Lo que cambió al copiar la fórmula; nada se edita ahí. El ⓘ lleva marca sin publicada, con el borrador
  atrasado o con avisos de la copia.
- **Versiones** (drawer de la barra; en la puesta en marcha, bajo la publicada): de la más nueva, de a 20 hasta 500, con «Ir a la versión»
  (fuera de la URL).
- **Publicar** (`?panel=publicar-formula`; «Publicar…» sólo con el borrador al día y guardado): nota obligatoria (≤ 2.000). Conflicto: el
  texto de la base con «Recargar» (la nota queda); si el borrador ya no está o quedó atrasado, no deja publicar.
- **Revertir** (`?panel=revertir-formula&version=<id>`, en cada archivada si hay publicada): publica una copia de la N con su diseño; el
  borrador queda atrasado.
- **Descartar** (`?panel=descartar-borrador`, `<Confirmar>` desde Información, «atrás» vuelve a ella): al día o atrasado, sin deshacer; sin
  respuesta, «No sabemos si se descartó» (no reintenta solo). Por URL sin lo que piden, los tres avisan y limpian; cambiar de pestaña limpia
  `panel` y `version`.
- **Planilla** (la vista por defecto y la única forma de editar; sobre el borrador o la publicada): la lee el navegador al abrir la pestaña.
  En la barra de la página, «Guardar el borrador» con su estado y el «⋯» de la planilla («Nueva banda…», «Total y tipos de cambio…», «Unidad
  de ejemplo: volver a ceros»); «Sobre…» sólo en la puesta en marcha.
- **Barra de fórmula** (fija bajo la cabecera, en dos filas): arriba, la celda, `fx ▾`, «Operaciones» («Sumar», «Porcentaje de», «Si…
  entonces…»), «¿Cómo se escribe?» (`?panel=como-se-escribe`), «Totales», «Tarjeta» y «?»; abajo, el texto, el **resultado al lado**
  (`aria-live`, con la unidad de ejemplo, nunca una cifra vieja), «Aplicar» y «Descartar». Debajo, un renglón reservado: «De dónde sale: …»
  o, escribiendo, la firma de la función, con «Siguiente» y, en el celular, «Elegir celda».
- **Cuadrícula** (`role="grid"`, en el orden de cálculo): «#» (arrastrarlo mueve), «A · concepto», «B · %», «C · valor» y «Ejemplo»; cada
  tramo de banda con su cabecera y su «⋯». Hasta 500 filas, con «Buscar fila». En el celular y al 200 % se desplaza en su marco con «#» y A
  pegadas.
- **Al costado** (`?costado=totales|tarjeta`, uno a la vez; desde 1024 px no modal y la página se corre su ancho; más angosto, drawer):
  «Totales» (en dólares y en moneda local, base imponible y lo aparte) y «Tarjeta de la cotización» con la unidad de ejemplo.
- **Teclado, como en Excel:** flechas, Tab, Enter, F2, doble clic o una tecla; Enter o Tab aplican, `Ctrl/Cmd+Enter` desde la barra, Esc
  descarta, Alt+↑/↓ mueven la fila. Con «=», clic en otra celda inserta su referencia (Shift+clic, un rango), con su color y leyenda; Tab o
  «Siguiente» van al próximo lugar por llenar. «Elegir celda» cierra el teclado y espera un toque en B o C.
- **Errores al escribir:** bajo la barra (`role="alert"`, la edición abierta); una fila de abajo ofrece «Mover esta fila debajo de la N» y
  pisar un ⚙ pide «Pisar el valor». Con texto sin aplicar todo espera: «Aplica o descarta lo que escribes en la planilla.». En Live, C y
  Ejemplo pasan por `<Monto>`.
- **Filas** (el «⋯» de la fila activa o el clic derecho): «Insertar arriba/abajo», «Duplicar», «Mover arriba/abajo», «Tipo de celda ›»,
  «Decimales…», «Banda ›» y «Eliminar» (con «Deshacer»); lo que no se puede, con su motivo. Panel `?panel=tipo-de-celda&fila=<id>` (dato del
  vehículo, tipo de cambio, tabla, variante; «Se cotiza en par» sólo con dos opciones) y `?panel=decimales&fila=<id>` (glosario «Decimales
  (de una celda)»; «Se ve así: …» de alto reservado).
- **Guardar el borrador:** espera con texto sin aplicar, si no valida o sin cambios; sin confirmación. Conflicto: «Recargar» (lo no guardado
  se pierde). Lo que el diseño de la hoja no muestra se avisa y deja guardar.
- **Bandas:** «Nueva banda…» (`?panel=nueva-banda`) y, en su cabecera, «Renombrar, color, plazo y tipo de cambio…»
  (`?panel=banda&banda=<id>`; «+ Nuevo color» abre `?color=nuevo`) y «Quitar banda». Un rechazo va a la cabecera de su banda. «Total y tipos
  de cambio» (`?panel=total-y-tipos-de-cambio`): el del total, la fila del total y el de cada bucket.

### Cotización: tarjeta (estados propios)

Configuración › Orígenes › un origen › Tarjeta (`/configuracion/origenes/<id>/tarjeta?formula=<fórmula>`; `?lugar=` elige ese lugar al abrir
y se borra): el editor del **borrador** de la tarjeta como un Excel; lo publica con nota y lo descarta. De dónde nace, la referencia, las
operaciones y sus topes: `docs/COTIZADOR.md`.

- **Quién y origen:** como la fórmula; la pestaña va tras «Hoja». Sin fórmula publicada no hay editor, sólo «Ir a la fórmula».
- **En la barra de la fórmula:** «Guardar borrador» (Ctrl/Cmd+S), «Publicar…» (apagado; su motivo y el de «Guardar borrador» escritos debajo del lienzo, para que el primer cambio no lo empuje), el «⋯» con «Descartar
  borrador…» y el ⓘ «Información de la tarjeta» (`?panel=info-tarjeta`: de qué parte y la publicada).
- **Avisos:** lo dicho al abrir (convertida a cuadrícula, recortada, versión ilegible; nada se guarda solo), «Con esto no se podría
  publicar: <motivo>» (no apaga guardar) y el logo que no se dibujó.
- **La barra del lienzo** (`role="toolbar"`, con un renglón reservado para el motivo): Historial, Insertar ▾, Estilo, Filas y columnas ▾,
  Ver ▾ (la referencia, «Ajustar | 100 %») y «Columnas» y «Celda» (o «Fila»). Lo apagado no pierde el foco y dice por qué; cada opción
  muestra su atajo.
- **El lienzo** (`role="grid"`, un solo `tabindex=0` con `aria-activedescendant`, anuncios en `role="status"`): el mismo dibujo que el PDF;
  cada celda se nombra por lo que muestra, sin montos. Se elige y se escribe como en una hoja de cálculo; Enter, F2, doble clic o una letra
  escriben en el lugar («n de 300»), salvo sobre un dato, el logo o un texto con datos, que abren su campo en el panel. Un «=» es texto.
  Atajos propios con Alt (en macOS, ⌥) y la lista en «?» › «Editor de la tarjeta» (`AYUDA_DE_LA_TARJETA`); deshacer hasta 100 pasos.
  - **Anchos y orden:** el borde de la cabecera se arrastra o ←/→; el asa de fila se arrastra o, con el teclado, Espacio la toma y la suelta
    y Esc cancela, con anuncios. Una fila de una combinación vertical no se mueve.
  - **Menú contextual** (clic derecho o Shift+F10): lo de la barra, con lo apagado y su motivo.
- **El panel** (`?panel=columnas|celda`): desde 1.024 px (`CORTE_DEL_PANEL`) al costado y no modal, sigue a lo elegido; más angosto, drawer.
  Con algo a medio armar, cerrar pregunta.
  - **«Columnas»:** anchos, «Σ ancho N / 1.600 px», «Sumar columna», «Paleta» (sólo ver) y «Tamaño: n de 24 KiB».
  - **Celda o rango:** «Contenido» (Texto | Dato | Logo | Vacío; «Insertar dato» pone una pastilla), «Cuál dato» (Uno | El primero con valor
    | Según condiciones), «Color» (avisa si no se lee, nunca frena), «Formato» y «Bordes». **Una fila:** «Alto» y «Ocultar la fila» (Nunca |
    Si no aplica | Si no aplica o vale 0 | Según condiciones).
  - **Listas y condiciones:** cada dato o rama con su «⋯» («Subir», «Bajar», «Quitar»); cada condición, una frase («Lo que mira», «Qué
    pregunta»). A medio armar, el motivo bajo su campo y «Sin terminar: la celda no cambia hasta completarla.».
- **Ocultas con esta referencia (N)** (bajo el lienzo): cada fila no dibujada con por qué y «Seleccionar la fila»; con «Cifras de ejemplo»,
  ninguna. Sin cotizaciones del origen que veas, sólo «Cifras de ejemplo».
- **Menos de 1.024 px:** el aviso y la tarjeta en sólo lectura; el código del editor no se pide.
- **Guardar borrador:** apagado sin cambios (salvo sin borrador o con uno de la forma 1), con la forma rechazada, más de 24 KiB (motivo bajo
  el botón) o un conflicto. Guardar no remonta el editor (selección e historial siguen); «Recargar», publicar o descartar sí.
- **Conflicto (PT409):** «Ver cómo quedó» (otra pestaña) y «Recargar» (descarta). Lo no guardado vuelve tras recargar, con «Descartar».
- **Publicar** (`?panel=publicar-tarjeta`): nota obligatoria (≤ 2.000); PT409, «No se publicó nada.» (la nota queda). Una regla con `donde`
  ofrece «Ir a la celda» («Ir a la fila», «Ir a la columna»).
- **Descartar** (`?panel=descartar-plantilla`): sólo con borrador, sin deshacer; parte de la publicada; sin respuesta, «No sabemos si se
  descartó».

### Cotización: compartir (estados propios)

«Compartir la cotización» (`PanelDeCompartir`): `?panel=compartir` en el detalle y `?panel=compartir&para=<id>` en la lista, sus tarjetas,
el resumen y la ficha del vehículo. Lo abre quien ve la cotización; nada de lo elegido va a la URL ni se guarda, salvo con la tuerca.

- **Forma:** el aviso va sobre el borde de arriba de la caja de la vista (sin lugar propio: sin aviso no hay hueco) y la línea del vehículo, de alto reservado; el selector y «Vista» («Ver la imagen», «Ver el texto», «Ver el PDF») y su tuerca; **el
  área**, la misma caja en las tres; al pie, **un solo botón** con su motivo debajo y, a su izquierda, «Actualizar datos del vehículo».
- **Abre en la vista por defecto** con la plantilla de arte por defecto de quien comparte en ese origen o, sin ella, «Tarjeta de la
  cotización»; sin red, un PDF abre en la imagen y el aviso lo dice. La tuerca la cambia y la guarda (si falla, «Reintentar»).
  **Actualizar datos del vehículo:** con la última en su nombre; pide el toque en un popover, gira mientras consulta y avisa lo que trajo.
- **El selector:** las plantillas de arte del origen (hasta 20, «Ver más en Artes»), «Tarjeta de la cotización», «Fotos del vehículo» y
  «Crear una nueva» (con permiso); en el PDF, las de PDF y «PDF de la cotización».
- **Imagen y PDF:** dibujados en el navegador; si fallan o pasan 10 s, «Reintentar» y «Usar la tarjeta» («Usar el PDF de la cotización»).
  **Fotos:** «Collage» con su formato y casillas numeradas en el orden marcado.
- **Texto:** el texto base del origen con la firma, editable para este envío; «Volver al texto base» y el asistente de IA («Reescribir»; un
  error deja el texto y ofrece su salida).
- **El botón:** «Compartir» (copiar, descargar y «Compartir con…» si el navegador comparte archivos), «Copiar texto» o «Descargar PDF».
- **Avisos, de a uno** y en este orden: inválida o con reportes, subasta pasada, vencida, faltan datos a la plantilla. Todos con «Compartir
  igual»: nunca apagan el botón.
- **Sin acceso** (no existe, papelera, no se ve): «No tienes acceso a esta cotización.» con «Cerrar».
- **Desde el vehículo** («Compartir…» del «⋯» de la fila, la tarjeta y la ficha: `?panel=compartir-vehiculo&para=<vehículo>`, quien ve el vehículo): el
  mismo modal. Con una cotización que la persona ve, abre con la aprobada o, si no hay, la más reciente, en «Ver la imagen» con la plantilla por
  defecto (título «Compartir cotización»). Sin ninguna, abre en **«Fotos del vehículo»** («Compartir vehículo»): el texto es el base del origen
  sin las líneas de la cotización, el selector no ofrece la tarjeta ni plantillas que la piden y el PDF queda apagado con «Sin cotización».
  Sin fotos ni cotización: «Este vehículo no tiene fotos» y «Agregar fotos» (con permiso). Papelera o sin acceso: «No tienes acceso a este
  vehículo.» con «Cerrar».
- **Fotos del vehículo:** la foto en grande con su carrusel (← →, «3 de 12») y la tira de casillas, dentro de la misma caja de alto fijo.
  «Elegir esta foto» marca la que se ve: una sola marcada se comparte sola; con dos o más, el collage. Una foto que no carga queda marcada y no entra al
  collage. «Fotos (N)» de la línea del vehículo lleva a esta vista (no abre el visor: un modal no abre otro).
- **Modo Live:** imagen y texto sin moneda y el texto no se edita; lo que sale va completo. **Sin red:** PDF, asistente y «Actualizar»
  apagados; lo que está en memoria se copia o comparte.

### Cotización: retocar la tarjeta (estados propios)

«Retocar» en «Vista previa» de una guardada (`/cotizaciones/[id]?panel=vista-previa`, por `diferido()`): textos y filas ocultas de **esta**
tarjeta, sin cifras ni colores; qué se retoca y cómo se guarda: `docs/COTIZADOR.md`.

- **Quién:** quien la puede guardar (`puede_guardar`); en la hoja nueva no hay. Apagado con su motivo con la tarjeta por omisión o con
  cambios sin guardar en la hoja.
- **El modo:** un botón sobre cada celda (el texto abre su campo; lo demás elige la fila) y un ojo por fila («Ocultar la fila «…»», «Mostrar
  la fila «…»»); la oculta, atenuada.
- **El campo** «Texto de la celda»: arranca con lo que muestra, «n de 300»; Enter lo deja, Mayús+Enter salto, Esc cancela. Encima de la
  celda si cabe; si no, bajo la tarjeta con el foco.
- **El pie:** «Listo» (apagado con un texto de más de 300), «Cancelar» (sin preguntar) y, con retoques guardados, «⋯» › «Volver a la
  plantilla», que confirma en el pie y guarda en el acto.
- **Tras «Listo»:** «Tarjeta retocada.» y el modal se redibuja con la versión nueva. Los retoques que ya no aplican se cuentan y se quitan
  al guardar.
- **Errores:** `PT409` con «Recargar»; «Ya no puedes retocar esta cotización.»; sin red, «Reintentar» (lo escrito queda); una regla de la
  base junto a su celda o fila.

### Cotización: tablas (estados propios)

Configuración › Orígenes › un origen › «Tablas» de la barra de la fórmula: drawer `?panel=tablas` sobre Planilla, Hoja o Tarjeta (paneles en
`&accion=`; una compartida se edita desde cualquier origen que la recibe). RPC `tabla_referencia_crear|columnas|desactivar|publicar()`.

- **Quién entra y origen:** como «Fórmula»; otro origen lleva a su misma pestaña, sin el drawer. Se leen al abrir el drawer.
- **Lista:** **«De <Origen>»** (con «Nueva tabla») y **«Compartidas»** (sin ninguna, no se dibuja). Fila: nombre, clave, «Tapada por la de
  <Origen>», versión; «⋯»: «Editar filas», «Columnas», «Desactivar». Tope 100.
- **Abrir una** (`&tabla=<id>`): el editor (`diferido()`) reemplaza la lista en el drawer; «Volver a las tablas» no pregunta (el borrador
  conserva). Fuera de la lista del origen o con más de 2.000 filas: su motivo. Compartida o tapada: dice a quién le cambia publicar.
- **Nueva tabla** (`?panel=nueva-tabla`): nombre (la clave se deriva y no cambia), «Sólo de <Origen>» | «Compartida con todos los orígenes»
  (la usan los orígenes sin una propia con esa clave) y hasta 20 columnas (nombre, tipo número | año | texto, clave que sigue al nombre
  hasta tocarla). Reintentar sin red devuelve la misma tabla.
- **Columnas** (`&panel=columnas-de-tabla`) y **Desactivar** (`&panel=desactivar-tabla`, `<Confirmar>`, no se deshace y la clave queda
  tomada): apagados con filas sin publicar. Clave y tipo de una columna existente no cambian; quitar una borra su valor de cada fila. Si una
  fórmula la usa, la base nombra cuál. Conflicto: lo cambiado no vuelve.
- **Editor:** la tabla en memoria, de a 100 filas («Desde la fila 101», sin total; la página no va a la URL); tope 2.000. Números y años con
  el locale de la empresa; se aplica al salir o con Enter y lo ilegible queda escrito con su motivo. «Quitar la fila» con «Deshacer». El
  primer error, arriba con «Ir a la celda».
- **Borrador** en la pestaña del navegador con la versión leída: al volver se recupera; si la tabla se publicó después, no, y lo dice.
- **Publicar** (`?panel=publicar-tabla`; ni se abre por URL sin cambios o con una celda marcada): las fórmulas publicadas que la usan pasan
  a su versión siguiente; lo guardado de cada cotización no cambia. Una compartida pide configurar cada origen que la usa.
- **Desde la hoja:** editar las filas en la ayuda de una celda publica con la misma RPC (Flujo 2 › «Editar la tabla desde la ayuda»); «Abrir
  en Tablas» del inspector abre este drawer en esa tabla.

### Cotización: vigencia (estados propios)

Configuración › Orígenes › «Para todos los orígenes» › Vigencia (`?panel=vigencia`): una fila para todas las cotizaciones, de 1 a 365 días.

- **Quién:** la ve `cotizaciones.configurar` en algún origen; la cambia quien la tiene sin origen; la base lo exige en
  `empresa_guardar_ajustes_de_cotizacion()`. Si la lectura falla, «Reintentar», nunca los de fábrica.
- **Dónde se nota:** «Vencida», «vence el», la tarjeta y el PDF de todas, también las guardadas (se calcula al leer).

### Cotización: hoja (estados propios)

Configuración › Orígenes › un origen › Hoja (`/configuracion/origenes/<id>/hoja?formula=<fórmula>`): la hoja en un lienzo donde se elige
cada pieza (sección, celda, ítem, cabecera, tarjeta del total) y se edita en el inspector, un drawer. Las filas sin lugar se suman desde
«Sin lugar en la hoja», otro.

- **Quién entra:** como «Fórmula». Abre el borrador o la publicada; sin diseño lo dice (aquí no se crea).
- **El lienzo:** cifras de prueba y el diseño en edición, visto por quien lo ve todo. Lo dibujado va `inert`; cada pieza tiene «Elegir «X»».
  Ocupa todo el ancho; con un drawer abierto se reajusta al ancho que éste deja (`zoom`). **La barra**, sobre él (`flex-wrap`): el select «Vista: Laptop ▾» (Celular, Laptop, Grande, Texto al 200 %, en `?vista=`; sin él, la de la ventana), «Sin lugar en la
  hoja (N)» (con filas sin pieza) y los avisos. Debajo, «+ Sección principal» y «+ Sección avanzada», iguales.
- **Elegir:** `?pieza=` (nodo, `seccion-<id>`, `atajos-<nodo>`, `cabecera-de-la-hoja`, `tarjeta-del-total`). La elegida lleva su «⋯» («Mover
  a la sección anterior/siguiente», «Quitar») y bordes de ancho y alto; el bloque «Avanzado» es una pieza sin «⋯».
- **Mover:** arrastrar a un lugar libre de su sección o de otra; nada se corre y la marca dice qué pasaría; soltar donde no entra no mueve a
  nadie. Una sección avanzada se intercambia con otra de su lista. Teclado: Alt+flechas (mover), Alt+Shift+flechas (ancho y alto). Cada
  movida se anuncia, la que no se hace dice por qué y pasar a una sección con otro nivel lo avisa. **El total** no va a una sección avanzada
  ni con nivel.
- **Lugar:** 12 columnas, alto hasta 4 filas; crecer o elegir en el inspector nunca empuja ni achica a otra pieza (la opción que no entra,
  apagada con su motivo). En la vista que apila no se mueve ni se arrastra un borde (el anuncio lo dice). «Avanzado» sólo tiene «Fila»; una sección avanzada va a todo el ancho.
- **Sumar:** el «+» de cada sección ofrece lo que cabe y va al primer lugar libre; tope 40 piezas. **Quitar:** en el acto, con «Deshacer».
- **Inspector:** un drawer al costado, no modal: elegir una pieza lo abre; cerrarlo (✕, Esc) la suelta y
  borra `?pieza=`; con el rótulo a medio escribir, pregunta en el mismo drawer. Bajo 40 rem va a todo el ancho; tapa la barra de
  la fórmula (queda el «Guardar» de abajo). Contiene: sección (título, Principal | Avanzado y, en una principal, «Piezas: Arriba | Abajo»; quién ve y edita), celda (rótulo y formato editan la fila de la fórmula; niveles;
  **«Ayuda»**: hasta 8 bloques Título, Texto, Enlaces o Tabla, 3 tablas, cada uno con «En el Modo Live»), atajos, interruptor, cabecera (modos de tipo de cambio y «Ver
  total en moneda local») y tarjeta del total (qué nodos y qué «aparte»; una vez, en una sección principal sin nivel). Variante y subtotal
  no se editan.
- **En el Modo Live (un bloque de la ayuda):** «Se ve en el Live» en un título, un texto o unos enlaces; en una tabla, «Columnas que se ven»
  (todas apagadas: el aviso de que en el Live no se dibuja), «Título en el Live» (vacío, el mismo) y «Filas que se ven», leídas al montar el
  bloque en un área de alto fijo (esqueleto del mismo alto; error con «Reintentar»; sin filas; sin tabla del catálogo, no se eligen). Con más
  de 50, búsqueda y páginas con «Ocultar/Mostrar las de esta página»; tope de 500 ocultas; con más de 2.000 no se eligen («Volver a mostrar
  todas»); las ocultas que ya no están, «Quitarlas de la lista».
- **Niveles:** elegir quién ve alinea quién edita; lo que no admite nivel (el total, lo aparte) lo apaga con motivo; un retirado en uso,
  «(retirado)». Con `equipo.roles.gestionar`, «+ Nuevo nivel» (`?panel=nuevo-nivel`). `editar_sin_ver`, `nivel_no_admitido` y
  `nodo_inexistente` («Quitar la pieza») marcan la pieza.
- **Aspecto:** escalas y color del catálogo («+ Nuevo color», `?color=nuevo`); el valor por defecto no se escribe. Un color fuera del
  catálogo publicar lo rechaza; sin catálogo, sin colores.
- **Sin lugar en la hoja (N):** el botón de la barra abre su drawer (`?panel=sin-lugar`); «Agregar» suma la fila y elige la pieza (nunca dos a la vez).
- **Avisos** (no frenan guardar): sin avisos no hay botón; con ellos, un botón con alerta y su número («3 avisos») abre el modal
  (`?panel=avisos-del-diseno`) con lo deducible restando sin un nivel y «Revisa el diseño: <regla de la base>», que lleva «Ir a la pieza» si
  apunta a una pieza (cierra el modal y la elige).
- **Guardar el borrador:** `PT409` pierde lo no guardado; lo demás lo conserva y vuelve al volver a la pestaña. **Publicar…**
  (`?panel=publicar-formula`) apagado con cambios sin guardar.
- **Celular (< 1.024 px):** sin editor; la hoja a 412 px en sólo lectura.

### Cotización: colores (estados propios)

Configuración › Orígenes › «Para todos los orígenes» › Colores (`?panel=colores`, paneles `tono`): el catálogo de **toda la empresa** que
nombran los grupos de una fórmula y el diseño. **Guarda al instante** (fuera del borrador del diseño).

- **Quién:** `cotizaciones.configurar` en algún origen (la base lo pide en cada escritura, 42501); leer, cualquiera con sesión. Sin él no se
  dibuja y `?panel=colores` se limpia.
- **Lista:** hasta 48 por nombre (tope de la base), sin decir cuántos; la tarjeta, 6 y «y N más». La clave no cambia (la nombran los
  grupos).
- **Nuevo, editar, eliminar:** hermanos de la lista (`?panel=nuevo-tono`, `editar-tono&tono=<id>`, `eliminar-tono&tono=<id>`). Nombre ≤ 40 y
  único; `#rrggbb`; la base garantiza AA en la hoja y la tarjeta avisa bajo 4,5:1 sin frenar. Eliminar no se deshace y la base dice qué
  fórmula lo usa (23503).

### Artes (estados propios)

- **Permisos:** sin `cotizaciones.ver` en ningún origen, Artes no abre (tampoco por URL). Una de la empresa sin `artes.empresa.gestionar`:
  «Abrir» y «Duplicar» sí; privada, eliminar, «Hacerla de la empresa» y subir «De la empresa», apagadas con motivo (la base rechaza igual).
- **Reglas:** no se hace de la empresa una que usa imágenes personales; personalizado de 320 a 4096 px; nombre ≤ 80; PNG, WebP, JPG o SVG ≤
  10 MB (reducido ≤ 5 MB). Una imagen en uso no se quita.
- **Con «Deshacer»:** hacer de la empresa o privada una propia, la por defecto. Hacer privada la ajena y eliminar confirman.
- **Lo que ya no está:** de un origen oculto, no aparece. Un `?panel=` sobre una fila fuera de lo cargado avisa y limpia la URL. «Ver más»
  hasta las 500 más recientes.
- **Editor de artes:** bajo 1024 px no abre (ni pide su código); en el Modo Live, «Oculto en Modo Live». **Sólo lectura** (de otra persona,
  o de la empresa sin la clave): capas e inspector a la vista y apagados, sin borrador, con «Duplicar para editar» (copia propia y privada);
  PDF y PNG sí; en su «⋯», «Nueva plantilla…» sí y «Vaciar», «Reemplazar» y «Eliminar» apagadas con su motivo (como eliminar en la lista).
  Sin conexión, «Reemplazar» y «Eliminar» se apagan («Vaciar» es local); eliminar con `PT409` o una que ya no está avisa y vuelve a `/artes`.
- **Guardado y borrador:** el estado en su renglón; sin red sale al volver; `PT409` encima del lienzo y lo propio queda en el borrador. Un
  borrador sobre otra versión ofrece «Recuperarlos» o «Descartar».
- **Topes:** 300 elementos por página, 20 páginas (al menos 1), 512 KB por plantilla, 500 líneas de texto por página del PDF, un PDF a la
  vez.
- **Datos:** un dato desconocido (`{x}`) no deja guardar; `{lote}` en un origen manual se quita y avisa; una imagen que no carga se marca y
  exportar dice cuántas faltaron. Un texto que no entra crece hacia abajo, en el lienzo y el PDF: nunca se achica ni se corta.
- **Vehículo de ejemplo:** sin `vehiculos.ver` en el origen, los datos de ejemplo. Con uno elegido, encima del lienzo, lo que le falta
  (hasta 5) con «Cerrar» hasta que cambie. Con el Modo Live y los clientes apagados, el lead oculto.
- **Textos:** el texto base lo cambia `cotizaciones.configurar` en el origen; el mensaje, quien configura Leads; sin permiso, el editor
  en sólo lectura con su motivo y la vista previa se ve. Una variable desconocida apaga «Guardar». Búsqueda sin coincidencias: «Sin datos que
  coincidan». Un vehículo con menos de 5 fotos: la que falta se esconde y el aviso la nombra («la foto 5»).

### Leads: listado (estados propios)

- **Entrar:** `leads.ver`. «Propios», la cartera; «todos», todo, con teléfono enmascarado y «Solo la cartera» en lo privado ajeno. Limbo y
  papelera no aparecen.
- **Columnas:** nombre y número («N.º» con `leads.numero_global.ver`; si no, «Tu n.º»), teléfono, tipo, origen, «Último seguimiento»
  (privado ajeno, sólo cuándo), «Recordatorio» (el próximo de quien mira) y los campos «en la tabla». Son texto que abre, nunca botón: crear
  es del «⋯»; guardar desde el «⋯» relee la página con filtros, cursor y foco; lo relativo se refresca cada minuto.
- **Tarjetas** (`/leads`, `?vista=tarjetas`; escritorio por elección, celular siempre): una por renglón, mismo alto, en dos partes (apiladas bajo 42 rem
  y al 200 %). **Izquierda:** punto azul si no se abrió, nombre (enlace a la ficha), tipo, chip del dueño («Yo»), N.º, «Último visto»/«Visto», etiquetas,
  teléfono con su código, y bajo una línea punteada «ÚLTIMO SEGUIMIENTO · HACE 21 DÍAS» con su tipo y título (privado ajeno: sólo cuándo); al pie «Cambiar
  tipo» (guarda al elegir, con «Deshacer»; cartera y `leads.editar`), tachar y favorito. **Derecha**, de fondo según la urgencia (14 días o más, o nunca;
  7 a 13; menos): los días sin contacto («Nunca contactado» sin número), las oportunidades abiertas (hasta «9+») y **«+ Nuevo seguimiento»** («+ Primer
  contacto» sin seguimientos; `?panel=anotar-seguimiento&para=<id>`; cartera y `leads.editar`, si no, sin botón). Los campos «en la tabla» y el
  recordatorio se ven sólo en la tabla. Un cambio de tipo con `PT409` o sin red vuelve al anterior y avisa («Recargar»).
- **Búsqueda:** nombre o número (`#124`), nunca teléfono; sobre un campo «solo la cartera», quien ve «todos» busca sólo en sus leads. Una
  vista guardada con un campo o etiqueta que ya no existe se aplica sin él y avisa.
- **Tus marcas (privadas):** «Tachados» (ocultar · mostrar · sólo tachados), «Favoritos», «Etiquetas»; no reordenan; una línea cuenta los
  ocultos. **Mientras se busca no se ocultan.**
- **«⋯» del lead** (`accionesDeLead()`, mismo orden en fila, tarjeta, kanban y ficha): **«Cotizar lead»** primero (`cotizaciones.crear`; la
  hoja con el lead en el primer origen donde cotiza, con `returnTo`) · «Agendar recordatorio…», «Anotar seguimiento…», «Nueva oportunidad…»
  (cartera y `leads.editar`, `?panel=…&para=<id>`) · «Ver oportunidades» · **«Editar lead»** (cartera y `leads.editar`,
  `?panel=editar-lead`; con sólo `leads.telefonos_extra.editar`, «Editar teléfonos») · «Ver actividad» (`actividad.ver`) · «Etiquetas…»,
  «Favorito», «Tachado» · «Enviar a la papelera» (`leads.eliminar`).
- **«Nueva oportunidad…»** muestra antes las del lead (hasta 5) con «Crear igual». **Una abierta por lead y embudo:** con una en el embudo
  por defecto, «Crear igual» apagado y «Abrir esa» principal; también si otra pestaña la creó en el medio o al reabrir o restaurar. En la
  ficha los embudos ocupados van apagados.
- **Abrir:** la tarjeta del kanban lleva a `/leads/<id>?seccion=oportunidades`.

### Leads: ficha (estados propios)

Forma: «Lead» en «Pantallas»; el porqué, `docs/DECISIONES.md`.

- **Entrar:** `leads.ver`. Inexistente, en papelera, en limbo o ajeno **se ven igual**: ni nombre ni número.
- **Cabecera:** el nombre, el número propio («N.º 12», o «N.º 12 · Berta» si lo creó otra persona; sin propio visible, ningún número) y las
  marcas. Tope 20 etiquetas por lead; `?panel=etiquetas` las gestiona (eliminar una en uso confirma).
- **Datos:** las notas primero, hasta 6 líneas (vacías: «Sin notas» y, con la edición, «Agregar notas»); debajo, los datos principales de la
  ficha en su orden (un campo borrado o apagado no se dibuja ni se rellena; ninguno elegido: sólo las notas y «Ver más»). El «País» sale del
  campo o del teléfono (enmascarado, «—»); fuera de la cartera, teléfono enmascarado. «Ver más» = `?ver=datos` (sólo lectura). El ⓘ abre
  «Información del lead» (`?panel=informacion-del-lead`): dueño («(tú)»), N.º global («N.º 124 en toda la empresa», sólo si llegó), creado y
  creado por; sólo «Cerrar». **Editar** sólo con `leads.editar` y **en la cartera**; `Ctrl/Cmd+S` guarda y cierra; un seguimiento nuevo, compartir o
  transferir no dan conflicto.
- **Quién lo tiene:** nunca correo ni teléfono. «Compartir» y «Transferir» (`?panel=compartir-lead|transferir-lead`) para el dueño o quien
  tiene el permiso en «todos»; nunca sobre quien mira. «Quitar acceso» con «Deshacer»; «Salir de este lead» confirma; al dueño se le
  transfiere.
- **Acceso al portal:** un botón principal («Dar acceso», «Compartir acceso» o «Desbloquear»); lo demás en su «⋯».
- **Papelera:** sin preguntar, «Deshacer» 10 s. Con un vehículo vinculado visible, apagado con «Ir a «Vehículos»»; si uno oculto lo frena,
  la base nombra al lead.
- **Bloques** (cada uno por su permiso; sin él, ni bloque ni índice): **Seguimiento**; **Cotizaciones** («Cotizaciones del lead y del
  vehículo»); **Vehículos** (`vehiculos.ver`, `?seccion=vehiculos`): el compacto de «Relacionados (estados propios)» con «Vincular o marcar»
  (cartera y `leads.editar`, `?panel=agregar-vehiculo`), «Desvincular» (con la cartera, «Deshacer»; sin ella,
  `?panel=desvincular&vinculado=`) y `?panel=vinculos-anteriores`; **Oportunidades** (cartera): el embudo del lead, que se arrastra con
  mouse y teclado y, bajo 36 rem, sólo con «Mover a»; a una etapa perdida pide el motivo (`?panel=mover-oportunidad`); «Ver en el embudo» =
  `/leads?vista=embudo&embudo=<id>&lead=<id>`.
- **Fuera de la cartera:** se ve y no se edita (sin «+», sin «Vincular o marcar», sin «Oportunidades»). Un bloque que falla no tumba a los
  demás.

### Leads: papelera, importar y teléfonos (estados propios)

- **Papelera** (`/leads/papelera`): `leads.eliminar`, `leads.crear` (lo suyo) o `leads.papelera.purgar` (todo). Enviar es todo o nada (hasta
  200). Por lote, **nunca teléfono ni privados**. Restaurar no reabre el portal; un lead cuyo teléfono tomó otro no se restaura. Purgar
  varios pide tipear; vehículo vinculado, pagos o portal vigente lo impiden.
- **Importar:** «País» vacío sale del teléfono. **Deshacer importación** (24 h) sólo cuenta, nunca nombra.
- **Teléfonos:** se editan en el panel de edición. Extras: cartera y `leads.telefonos_extra.editar` (`?extra=nuevo`; hasta el máximo de la
  empresa, 6 de fábrica). Principal: cartera y `leads.editar`; «Cambiar el principal» (`?panel=cambiar-telefono`, apagado con algo escrito)
  deja el actual como extra «Anterior». Se verifican al tipear, no al guardar; con «Los teléfonos extra cuentan como el principal», uno de
  otro lead bloquea; sin ella, avisa. Pasado el máximo, con `leads.configurar`, «Cambiar el máximo».

### Leads: seguimientos y recordatorios (estados propios)

- **Quién ve qué:** nace privado; «Visible para el cliente» lo abre a quienes ven el lead y al portal. Lo privado ajeno no se insinúa (ni
  conteo ni «último»).
- **Anotar** (cartera y `leads.editar`, `?panel=anotar-seguimiento`; `Ctrl/Cmd+Enter` o `Ctrl/Cmd+S`; sin tipos activos, apagado).
  **Editar/eliminar** sólo lo propio (`?panel=editar-seguimiento&seguimiento=<id>`), con «Deshacer».
- **Bloque:** el «+» anota o agenda; «Ver todos» y «Ver tus recordatorios» abren `?todos=seguimientos|recordatorios` (de a 20 hasta 500, «Ir
  a una fecha» fuera de la URL).
- **Recordatorios:** sólo los propios, vencidos primero; `?panel=agendar-recordatorio`, `editar-recordatorio&recordatorio=<id>`; nunca en el
  pasado.

### Totales y topes (`.claude/rules/escala.md`)

- **Leads y vehículos:** sin total: Anterior, Siguiente y «Volver al principio». **Exportar:** más de 5.000 leads no exporta.
- **Embudo:** «37» o «500+»; una columna dibuja hasta 500 y ofrece «Buscar en el embudo» (`?q=`, desde 2 caracteres).
- **Relacionados:** «100+» por grupo (ventana de 101, lo oculto incluido), 3 filas, «Ver todos» de a 20 hasta 500 con `<AvisoDeTope>`.
- **Ficha del lead:** «Vínculos anteriores» hasta 50; seguimientos hasta 500; cotizaciones 3 y el listado; oportunidades 3 por etapa y el
  embudo.
- **Papeleras:** 5 lotes por página (`?cursor=`), un lote hasta 200 (muestra 20); sin «Ítems por página». Sin red, paginar no navega y lo
  dice.

### Repuestos: listado (estados propios)

- **Estados:** sin «Anterior»; cursor fuera de rango con «Volver al principio»; «200+». Vistas «Proyectos», «Cadena», «Stock» en «Vista y
  opciones» › «Qué ver» (no conservan filtros). ⚙ «Configurar los repuestos» (`repuestos.configurar`) en las tres, a
  `/repuestos/configuracion` («Repuestos (config)»).
- **Stock:** la fila abre el ítem con su panel de stock. «⋯» (`repuestos.editar`, también cerrado): «Reasignar a un proyecto» (abierto y
  distinto), «Vender suelto», «Devolver al proveedor», cada uno un drawer con URL.
- **Nuevo proyecto:** «De un vehículo» o «Externo»; un `?vehiculo=` que no se ve abre «Externo» y avisa. Con `leads.ver`, **«Cliente
  (lead)»** opcional (nunca por teléfono; con `leads.crear`, «Nuevo lead» = el alta del shell,
  `?nuevo=proyecto&panel=nuevo-lead&elegir=lead`); de un vehículo viene su lead vinculado, sólo si se ve. Sin `leads.ver`, cliente y
  teléfono escritos, sólo en el externo. Un lead que la base rechaza se suelta con su motivo.

### Repuestos: proyecto (estados propios)

Forma: «Repuestos» en «Pantallas»; el porqué, `docs/DECISIONES.md`.

- **Progreso de un paso:** los ítems que llegaron (en esa fase o en una posterior); un «Perdido» no cuenta en «Recibido». «Precio al
  cliente»: cuántos con precio. «Pago del cliente», sólo con `repuestos.costos.ver`; sin la clave, cuántos llegaron, sin decir del pago.
- **Entrar:** `repuestos.ver`. Inexistente, eliminado o sin acceso se dicen igual.
- **Pasos:** flujo sin fases (con `repuestos.configurar`, «Configurar el flujo»), ilegible o truncado: una línea lo dice, sin botones del
  siguiente; pestañas y hoja siguen.
- **Siguiente:** sin fase, «Mover a «X»» o «Elegir fase»; fase final, «Perdido» o cerrado, nada. Sin la clave de lo que toca
  (`repuestos.mover`, `repuestos.cotizar`, `repuestos.costos.editar`): «Sigue: «X»», sin botón.
- **Ítems:** filtros en `?q=&fase=&tipo=&condicion=&pais=&via=&sin_precio=1` (`shallow`, `replace`). «⋯» de la tarjeta: **Imágenes** y
  **Stock** (siempre), **Mover a…** (`repuestos.mover`, abierto, fuera de fase final), **Eliminar el ítem** (`repuestos.editar`). El drawer
  `?item=<id>` cierra con Esc y «atrás» (primero lo de encima) y el foco vuelve a la tarjeta. Un precio sin moneda lleva la primera activa.
- **Panel del ítem (dos columnas):** cada grupo de la izquierda con «Editar <grupo>» (`?editar=<grupo>`); a la derecha, tarjetas de alto
  fijo; Documentos, Historial y Notas (`?seccion=<clave>`) no leen hasta abrirse.
- **Sólo lectura** (sin `repuestos.editar`, cerrado o la Cadena): sin editar, agregar ni eliminar; mover apagado con motivo. Sin
  `repuestos.costos.ver`: ni Compras, ni Proveedor, ni Pagos, ni su lectura (`?pestana=compras` no lee nada).
- **Agregar ítem** (`?panel=nuevo-item`): drawer al costado con **una sola sección**, a dos columnas (descripción a lo ancho, con el foco al abrir):
  Descripción (obligatoria), Cantidad y, si el catálogo tiene valores activos, Tipo de pieza, Condición, País de origen y Vía de transporte. Lo demás se
  completa en el panel del ítem («Editar <grupo>»); una línea al pie lo dice. «Agregar ítem» (Enter) agrega y cierra; «Agregar y seguir» (Ctrl/Cmd+Enter)
  agrega y deja el formulario vacío con el foco en la descripción, conservando tipo, condición, país y vía. Arriba, «N agregados en esta tanda» con los
  últimos 5 nombres (alto reservado: nada baja al sumar el primero). Sin descripción: el rechazo junto al campo, con el foco. Con algo escrito, «Listo», la ✕
  y Esc preguntan en el pie. Sin red o si falla: lo escrito queda. Tope 200 (`<AvisoDeTope>`): ambos botones se apagan. Sin permiso o proyecto cerrado no abre.
- **Eliminar el ítem** (`<Confirmar>`): con historial, documentos, compras, gastos o stock, no. **Cerrar** el proyecto: sin confirmar, con
  «Deshacer». `PT409`: lo escrito no se guarda.
- **Vehículo y cliente** (cabecera): uno que no se ve (papelera, otra cartera, limbo, sin `leads.ver`): «… que no puedes ver», sin datos;
  nunca el teléfono. Externo: «Proyecto externo · sin vehículo».
- **Imágenes** (`?panel=imagenes&item=<id>`): «3 de 8», exacto (tope duro). **Stock** (`?panel=stock&item=<id>`): «Pasar a stock» con
  `repuestos.editar`, también cerrado; movimientos de a 20 hasta 500.
- **Compras** (`?panel=compra&compra=<id|nueva>`): margen por moneda, nunca 0 si falta un precio («Sin precio en N ítems»); escribir pide
  `repuestos.costos.editar` y proyecto abierto. Comprobante: uno, PDF o imagen ≤ 10 MB.
- **Pagos** (`?panel=pago&pago=<id|nuevo>`, el panel del pago de la unidad): confirmar y anular (`?panel=anular-pago`) con
  `logistica.pagos.confirmar`; editar y eliminar sólo sin confirmar; confirmado o sin permiso, **«Pago»** en sólo lectura. El hueco «Pagos»
  del vehículo usa el mismo panel.

### Equipo y roles (estados propios)

- **Equipo:** hasta 100 personas por nombre; la propia cuenta no se bloquea ni se da de baja. Dar de baja nombra cuántos leads van al limbo
  (hasta 1.000, por lotes). Si el correo de invitar falla, el enlace queda a la vista.
- **Roles:** «Recibir turnos de la web» es un interruptor de la matriz. Rol que no dominas: sólo lectura; permiso que no tienes: celda
  apagada; ambos con motivo.
- **Artes:** en la matriz, sólo `artes.empresa.gestionar` (sin origen, nace en `dueno`).

### Modo Live (estados propios)

- **Configuración › Modo Live:** con el Live encendido se oculta. Sin «Ver el equipo», sin «Ajustes por persona». «Sólo estos» sin orígenes
  no se guarda.
- **El ítem «Modo Live» del menú del usuario:** quien no puede encenderlo no lo ve; si su rol deja de poder, se apaga solo y lo dice. Cambiado en otra pestaña,
  «Recargar».
- **Oculto en Modo Live:** lo oculto abierto por URL dice «Oculto en Modo Live» con «Salir del Modo Live» (apaga y recarga); nada se leyó.
- **Qué oculta:** Inicio, el trabajo del día; en la ayuda de una celda, lo que su bloque esconde (nunca llega al navegador); el tablero, todo menos los widgets de cotizaciones; con los clientes apagados, «Cliente» en lo
  que se comparte; Logística «Sólo la cadena» y Repuestos «Sólo estadísticas», sin enlaces; Orígenes «Sólo lectura»; «Sólo estos» orígenes:
  lo de otro por URL, oculto (imágenes y PDF dan 404).
- **El marco:** borde con brillo y «EN VIVO» en la barra, sin recibir clics (fijo con movimiento reducido); en el celular, lo único.
- **Ventana de cámara (desde 1024 px):** se arrastra o se mueve con flechas (Mayús, más); tamaño desde la esquina, de 200 px a media
  ventana; minimizable. ⚙: cámara, «Espejo» y qué datos (uno sin valor, apagado con motivo). Sin permiso o sin cámara, «Reintentar» del alto
  del video. Al apagar el Live, la cámara se apaga.

## Decisiones de UX

- Mover de fase en la página de la unidad, con «Qué falta» a la vista; nunca drag & drop (oculta el porqué del rechazo). Los documentos se
  suben al confirmar.
- Chat: una mención `#` abre el drawer de la entidad o el panel de la agenda sin salir; un proyecto de repuestos lleva a su página; lo que
  no se ve se dice sin datos. Referenciar no otorga acceso.
- Los roles de una persona, un interruptor por rol (permisos = unión); la matriz guarda cada celda sola.
- Empresa son cuatro sub-rutas: con uno de sus dos permisos, la parte del otro se ve apagada con motivo. El tipo de cambio se cambia en un
  panel con su historial.
- La situación de un vehículo (fase, «En subasta», «Sin resolver», «No ganada») se ve en inventario, ficha y logística; la fase se cambia en
  logística y la subasta se resuelve en la ficha. Nace en la fase inicial si hay una sola; si no, «Sin fase».
