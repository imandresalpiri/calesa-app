# Experiencia de uso — importadora

Ninguna tarea de oro puede ser más lenta que la planilla de Excel que reemplaza.

## Roles

Roles libres (los crea el dueño); la interfaz se arma por **permisos** (catálogo en `permisos.ts`, sembrado en SQL), nunca por nombre de
rol. Perfiles de referencia (lo que puede → su inicio):

- **Asesor** (escritorio y celular): sus leads (crear, importar y deshacer su importación, 24 h), cotizar, vehículos por origen, turnos web,
  chat y tareas → recordatorios de hoy, turnos sin confirmar, leads sin seguimiento.
- **Logística** (celular en puerto o aduana): vehículos, mover de fase y aprobar documentos por origen, embarques, aduana, chat y tareas →
  trabados, documentos por aprobar, demoras. Teléfonos y ficha del cliente (`logistica.cliente_telefonos.ver`, `logistica.cliente.ver`,
  `repuestos.cliente.ver`): ningún rol de ejemplo los trae.
- **Repuestos:** proyectos, ítems, compras, costos, stock y su cotizador → ítems por mover, esperas que destraban vehículos.
- **Dueño / admin:** todo, más leads de otros (teléfono enmascarado), fórmulas, costos y margen, la web y sus guías, equipo y roles,
  exportar e importar todo → tablero operativo. **RRHH / equipo:** alta, roles, bloqueo y baja → Equipo.

## Tareas de oro

Cada meta la hace cumplir su e2e, en escritorio y celular.

- **1. Registrar lead y anotar un seguimiento** (asesor, ~30/día): ≤ 25 s desde `N` hasta el lead y su primer seguimiento guardados, sólo
  con el teclado; duplicado detectado al terminar de tipear el teléfono. `e2e/leads-alta.spec.ts`. Nunca: un lead con teléfono ajeno;
  perder lo tipeado.
- **2. Cotizar un vehículo para un lead** (asesor, ~15/día): ≤ 90 s con link de subasta o vehículo del inventario; toda celda editable
  con teclado; PDF en 1 clic. `e2e/cotizar-tarea-de-oro*.spec.ts`. Nunca: guardar con una constante vencida sin saberlo; un total que no
  cuadre.
- **3. Mover vehículos de fase con documentos** (logística, ~40/día): mover 1 en ≤ 15 s; llegada de un contenedor de 8 en ≤ 60 s; ver
  _antes_ de confirmar qué falta en cada uno. `e2e/logistica-tarea-de-oro.spec.ts`. Nunca: mover sin el documento bloqueante; perder un
  archivo subido; pisar el cambio de otro.
- **4. Atender un turno de la web y dar acceso al portal** (asesor, ~5/día): «Contacté» en 2 toques en el celular (1 desde Inicio,
  `e2e/web-turno.spec.ts`); portal desde la ficha en ≤ 30 s sólo con teclado (`e2e/leads-portal-acceso.spec.ts`). Nunca: un turno que
  vence sin aviso (queda «Vencido» en Inicio y avisa en `/notificaciones`); un código que no se pueda dictar.

### Flujo 1 — Registrar lead y seguimiento

1. `N` (si la pantalla no tiene «nuevo» propio) o `Shift+N` → «Lead» → modal ancho `?panel=nuevo-lead`, al instante; **un solo modal**, los
   estados cambian dentro. Foco en el **campo que abre activo**.
2. Teléfono completo (400 ms) → `verificar_telefono`: mío, de otro (sólo quién) o sin dueño («Tomar lead»: se adopta al guardar). Existente
   o ajeno no deja seguir. Debajo, sin servidor, cómo se guardará y el país, que llena «País» si está vacío.
3. Tarjetas según el **acomodo del alta** (de fábrica: Contacto, Notas, una por grupo de campos y Clasificación; tipo en segmentos, origen
   en chips: el último de la persona), lo de abajo después de lo de arriba. Configuración avisa desde el cuarto requerido.
4. «Crear lead» (o Enter) guarda lead y teléfonos extra en una transacción y abre **«Lead creado · <nombre>»**
   (`?panel=lead-creado&para=<id>`): «Anotar el primer seguimiento», «Ver la ficha» y «Crear otro lead». `Ctrl/Cmd+S` guarda y deja el alta
   vacía (aviso con «Abrir ficha»); `Ctrl/Cmd+Enter`, directo al primer seguimiento.

Estados propios: sin red, guarda al volver (el intento lleva id: no duplica); cerrar con algo escrito pregunta en el pie; recargar con datos,
borrador con «Descartar»; sin orígenes activos, lo dice.

### Flujo 2 — Cotizar

La hoja es **configurable por origen**; reglas y base, en `docs/COTIZADOR.md`; cada pieza, en las secciones «Cotización: …».

1. **Entrada:** la ficha del lead («Cotizar lead», «Cotizar» del bloque: ese lead, en el primer origen donde cotiza), «Cotizar vehículo» del
   inventario, el listado o `Ctrl/Cmd+K`. **Fila 1:** los orígenes, segmentados (enlaces que releen la hoja) y, con dos o más, los
   **modos** de tipo de cambio, segmentados: nace con el **modo por defecto** y dibuja los **modos visibles** más el elegido; luego «Ver
   total en moneda local» y el ⚙.
   - **El ⚙ de la cabecera** (quien configura el origen): `?ajuste=cabecera`, los valores por defecto de las nuevas (el modo por defecto
     queda visible) y «Aplicar también a esta cotización» (apagada con motivo). Un conflicto ofrece «Volver a leer» sin perder lo elegido.
2. **Pasos:** **fila 2**, tarjetas iguales (4 columnas desde 42 rem, 2 desde 20, 1 debajo), con su punto de estado (acento = hecho o
   activo, gris = falta): «Hoja · Preventa» (o «· Final»), «Cliente» (`?panel=cliente`), «Vista previa» (`?panel=vista-previa`) y, sólo
   en la nueva y a quien puede, «Privada». **El vehículo** (`?panel=vehiculo`) es una tarjeta en su lugar de la hoja (sin la pieza,
   arriba; apilada, primera): «Selecciona o crea un vehículo» o su foto, su título y el lote.
   - **«Hoja»** abre el **estado de la cotización** (`?panel=estado-de-la-cotizacion`; qué dice: ficha de `cotizaciones/areas/final`). En la
     nueva, «Hoja» y «Vista previa» van al final del orden de Tab.
   - **Vehículo:** **«Título de la cotización»** (≤ 120; automático hasta que se escribe o se vacía). Busca por nombre, VIN o lote (desde 3) o trae un enlace de subasta. «+» («Crear vehículo») y «Traer» abren **el modal del alta** del origen (`?panel=nuevo-vehiculo`) con lo
     buscado; «atrás» y «Cancelar» vuelven al panel. Lo creado queda elegido (foco en su tarjeta, sin guardar); sin red, «+» apagado. Pestañas «Últ. cotización» y «Cierre subasta»; del elegido, «Historial de
     cotizaciones» (`?ver=historial`) y el tipo de vehículo de la tabla en una fila deslizable (se guarda en él). Sin `vehiculos.ver`, sólo
     el título. ↗ lo abre en otra pestaña.
   - **Avisos del vehículo** (glosario): un botón en la tarjeta («Subasta cerrada», «No se puede usar») abre su modal: un renglón por aviso,
     una acción a la vista (refrescar confirma: gasta cuota) y las demás en su «⋯»; «Cotizar igual» lo deja neutro. No frena guardar.
   - **Cliente:** desde 3 letras o `#n`, entre los leads que ve; sin buscar, «míos» por `reciente_en`; «+» abre «Nuevo lead» y elige al
     creado.
   - **Lead y vehículo son obligatorios salvo con las claves del rol en ese origen** (`cotizaciones.crear.sin_lead`, `.sin_vehiculo`; la
     final los exige): «Guardar» apagado con su motivo (el cliente primero), «Elegir el …» (sin `leads.ver` / `vehiculos.ver`, a quién
     pedirlo) e insignia «Obligatorio». Se recalcula al cambiar de origen y con «Ver como».
   - **Sin vehículo, el título es obligatorio** (sólo espacios es vacío): lo dicen el motivo de «Guardar» y la tarjeta del vehículo.
   - **Con una variante en par** (glosario): lo que cambia según la opción va en dos celdas lado a lado, lo común una vez y dos totales;
     «Guardar» crea las dos **cotizaciones hermanas**.
3. **La hoja:** piezas en su lugar de la rejilla; DOM, `Tab` y vista apilada en orden de lectura. Cada monto es una **XCell**
   (su ficha: `src/shared/ui/xcell/CLAUDE.md`). **Una celda que quien mira no puede ver no se dibuja ni llega**. «Avanzado» abre un modal. **Recalcula en la base** 150 ms después de la última tecla.
   - **El ⚙** (`?ajuste=celda&nodo=`): el valor por defecto de las nuevas (publica la versión siguiente; la hoja sigue en la suya) y
     «Aplicar también a esta cotización». El de un tipo de cambio lo cambia para toda la empresa (las guardadas conservan el suyo); en una
     guardada, sólo dice dónde se cambia.
   - **La ayuda** (`?ayuda=bloques&nodo=`): sus bloques (título, texto, enlaces, tablas de hasta 1.000 filas; con Live, sin moneda, sin lo
     que el bloque esconde y sin editar). **Llenar una celda:** toda cifra de una tabla es un botón que la escribe en la celda dueña («Usar
     2.400 en «Transporte Chile»») con «Deshacer»; una columna configurada para llenar otra celda visible y editable manda. «Usada» marca la
     fila mientras la celda siga con ese valor; con candado (o guardando) no se tocan y su `title` dice por qué. **«Tu vehículo»** marca la
     fila del elegido.
   - **Editar la tabla desde la ayuda** (hoja nueva, quien configura el origen): una fila a la vez, quitar y «+ Añadir fila»; > 2.000 filas,
     en la configuración. «Guardar» la publica y la hoja vuelve con la versión nueva y lo tipeado; si otro publicó, quién y cuándo con
     «Recargar», y lo editado queda. En una guardada, «Editar en la configuración».
4. **El total y «Guardar»:** el total en la **tarjeta del total** (sin la pieza, arriba de «Avanzado»), que no lo explica: su «?» abre «El
   total» (`?panel=ayuda-del-total`) con la descripción de la fórmula y, con conceptos aparte, qué suma y qué va aparte (en par, sólo el
   texto); sin descripción no hay «?». Debajo, en una línea de alto fijo, sus avisos, el total guardado, lo pisado y el total en moneda
   local. «Guardar» bajo «Avanzado» con su motivo (en una guardada, en la cabecera); `Ctrl/Cmd+S`. «Vista previa» abre la tarjeta escalada
   con «Copiar texto» y, guardada, «Descargar PDF» y «Retocar»; los avisos de trabajo van fuera de la tarjeta.

Estados propios:

- **Fórmula del origen sin publicar:** pantalla bloqueada, con enlace a configuración si hay permiso. **Link de subasta inválido o sin
  datos:** se sigue a mano.
- **Desactualizada** (cambió la fórmula o un tipo de cambio): «Usar la versión nueva» o «Guardar con la versión N». **Vencida:** nunca lo
  dicen la tarjeta ni el PDF; se recotiza encima.
- **Un cálculo pisado** (`docs/COTIZADOR.md` › «Pisar un cálculo»): «Editado a mano», «Calculado: …» y ↺ si el nivel lo deja (el total no se
  pisa); la primera pisada avisa en línea sin robar el foco. Tarjeta, PDF e imagen no lo marcan.
- **Guardar:** pasa a «Cotización n.º N guardada» con «Cotizar otra»; apagado sin total o recalculando. El borrador vuelve.
- **El recálculo falla o no hay red:** lo tipeado queda, «Reintentar», nunca un total viejo; fórmula cambiada, «Recargar». **El mensaje
  de la base nunca se muestra.**
- **Una guardada** («Cotización guardada»): «Enviar a la papelera» no pregunta (vuelve con «Deshacer»; lo tipeado, no). «Guardar» apagado
  sin cambios (salvo un guardado pendiente o «Lo de hoy»). **Conflicto:** quién y cuándo (el único texto de la base que se muestra) y
  «Recargar». **Sólo lectura:** sin «Guardar», modos y «Ver total» apagados.
  - **Lo de hoy no es lo guardado** (cambió una tabla o el vehículo): recalcula, avisa y muestra «Total guardado». **Otro vehículo**
    (preventa, `?vehiculo=`): recalcula sin guardar y al guardar deja «Cambió el vehículo: A → B»; «Recargar» lo suelta; uno que no se
    puede usar, «Elegir otro vehículo».
  - **Revisiones** (`?panel=revisiones`): autor, qué cambió (lo oculto no) y el total antes → después; de a 20 hasta 500, con «Ir a una
    fecha». En una preventa, quien la edita puede «Restaurar esta…» en todas menos la más nueva (`?panel=restaurar-revision&revision=<id>`):
    confirma con «antes → después» de lo visible (el total se recalcula) y deja una revisión nueva con «Deshacer»; parcial, «Se restauró lo
    que puedes ver». **La cadena** bajo el título. **Aviso de versión** (otra versión o vencida): «Cotizar encima» (apagado con cambios sin
    guardar).
  - **Marcar final** y **Quitar final** (`?panel=marcar-final|quitar-final`; ficha de `cotizaciones/areas/final`): marcar dice **lo que
    pasará**, pide ahí el lead o el vehículo que falte y marca lo guardado (vencida o de otra versión, también; con comprobante vigente en la
    final actual, apagado con su motivo). Quitar pide motivo, lista **lo que se deshace** y avisa lo que no volvió, con «Ver la papelera».
- **Puede cotizar pero no ve la hoja** (`cotizaciones.crear` sin `cotizaciones.ver`): «No puedes ver esta hoja». **Par con monto
  calculado:** bloqueado; su porcentaje se edita.

### Flujo 3 — Mover de fase

1. `/logistica` abre **Hoy** del último origen: la **Cadena** (una fase → su lista) y debajo la **Bandeja del día**.
2. Un vehículo → `/logistica/vehiculo/<id>`: «Qué falta», un renglón por destino con «Pasar a X» o «Ver qué falta (N)», donde cada falta
   trae su salida (hacerlo ahí, ir a donde se hace o «Pedirlo»).
3. Documento (arrastrar o cámara): se sube al confirmar; queda «subido» hasta que alguien con permiso lo aprueba.
4. Mover pide nota (obligatoria si la fase lo exige) → RPC con `fase_esperada`; conflicto: quién la movió, «No se movió nada.» y
   «Recargar», que conserva la nota.
5. Lote (casillas de la lista o «Mover el contenedor») → destino → vista previa por unidad → «Mover los N que pueden» → resultado parcial
   («Se movieron 7 de 8.») con «Reintentar».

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
Chat; Repuestos con permiso. Con Live, sólo lo que sus ajustes muestran.

**Menú del usuario** (el del avatar): la foto, el nombre y el rol; una rejilla de accesos con ícono y nombre corto: «Mi perfil», Tablero,
Configuración, Actividad, Datos (cada uno con su permiso), «Ayuda», «Copiar enlace» (portapapeles bloqueado: un modal con el enlace),
«Instalar la app» (si se puede) y «Ver como» (quien gestiona roles; no con Live). Tema (claro · oscuro · dispositivo) y densidad (cómoda
· compacta; «automática», en `/perfil`): segmentados de sólo íconos con nombre y `title`, al instante. «Modo Live», una fila con
interruptor (quien puede encenderlo). «Cerrar sesión», al final. Al 200 %, la rejilla va en una columna.

**Ayuda (menú del usuario):** modal `?panel=ayuda` con los enlaces de ayuda de quien mira; «Elegir mis enlaces»
(`/perfil?panel=enlaces-de-ayuda`). Vacío: «Agregar en Configuración» (`empresa.ajustes.gestionar`) o «Agregar uno propio».

**Menú lateral** (desde 768 px, 180 px): «Plegar menú» / `Ctrl/Cmd+B` lo deja en íconos; se recuerda por persona (`menu.plegado`) y llega
dibujado del servidor. Plegado, el contador de Chat es un punto (el número, para el lector). Arriba, el **logo del menú lateral** (glosario): «Sólo el logo»,
ancho y a lo alto del encabezado; plegado, el logo o la inicial; un archivo que no carga deja el nombre.

**Acción rápida** (glosario): arriba del menú lateral, una de las acciones de «Nuevo» (por defecto, la primera que puede); sin ninguna o
con el Live, no está. Su nombre («Acción rápida: Nuevo lead») no empieza por «Nuevo …». Se elige en `/perfil` (`?panel=accion-rapida`,
radios que guardan al elegir, `menu.accion_rapida`). Una que ya no puede hacer se ignora (no se borra) y el modal la muestra apagada.

- **Acceso** — `/ingreso`, `/registro`, `/recuperar` (sin sesión): `?returnTo=`, `?aviso=`; `/registro` sólo con registro abierto o sin
  equipo; `/auth/nueva-contrasena` tras el enlace del correo.
- **Inicio** — `/` (todos): los bloques de la bandeja que su permiso deja ver («Ver todos» y tope: ficha de `tablero`; turnos, drawer
  `?panel=turnos`, hasta 200); cada contador lleva a la lista filtrada. Cada bloque falla solo; sin bloques o sin rol, a quién pedirlo.
  **«Personalizar»** (`?panel=personalizar`): prender, apagar, ordenar (arrastrando o «Subir»/«Bajar») y «Ancho: Normal | Doble»; guarda
  al cambiar; «Restablecer». Todo apagado: «Apagaste todos los bloques». Con el Live, sin él.
- **Leads** — `/leads` (`leads.ver`): «Míos» por defecto (`?alcance=`); filtros y marcas en la URL, `?cursor=`, vistas guardadas;
  `?modo=ordenar` (exportar lo ignora). «Lista | Embudo»: `?vista=embudo&embudo=<id>` es el kanban de las oportunidades (`?etapa=` en el celular;
  `?panel=etapas|nuevo-embudo`); `&lead=<id>` lo filtra a ese lead (chip «De <nombre>»; inválido o ajeno se quita). La lista es **tabla o
  tarjetas** (`?vista=`; sin ella, la última elegida, `leads.vista`; en el celular, tarjetas).
- **Lead** — `/leads/[id]` (`leads.ver` y acceso): **una franja arriba y dos columnas a la vista, sin pestañas** (desde 56 rem; si no,
  una: la franja y «Datos» primero). **La franja** (una tarjeta, a todo el ancho, quieta): tipo, número y origen arriba, el nombre abajo,
  y favorito, tachar y «⋯» a la derecha (estados, abajo); cada columna se desplaza por dentro. **Izquierda (3/5):** «Índice de la ficha»
  (pegajoso en el celular) y los bloques, cada uno una tarjeta con título, pastilla («99+») y botón principal, por permiso: «Seguimiento»
  («+ Seguimiento», `?todos=seguimientos|recordatorios`), «Cotizaciones» («Cotizar»; `cotizaciones.ver` en algún origen), «Vehículos»
  («Vincular o marcar»; `vehiculos.ver`) y «Oportunidades» («Nueva»; la cartera). `?seccion=<bloque>` (y `#relacionados`) lleva al bloque con el
  foco en su título. **Derecha (2/5):** las marcas de quien mira, «Datos» (`?ver=datos`), «Quién lo tiene» y «Acceso al portal».
- **Vehículos** — `/vehiculos` (`vehiculos.*`): pestaña por origen (`?origen=`); filtros en la URL, `?cursor=`, vistas guardadas; fila y tarjeta enlazan a `/vehiculos/<id>`. Alta
  `?panel=nuevo` (modal; con sólo el alta de cotizar, «Cotizar un vehículo nuevo»), `?editar=` (modal), `?vitrina=si|no`,
  `?limpieza=si|no`; los paneles del «⋯» sobre la lista (`?panel=imagenes|vitrina|actualizar-datos&para=<id>`); «Sacar de la web» con
  «Deshacer». «Tabla | Tarjetas» en escritorio (`vehiculos.vista`); `/vehiculos/papelera`.
  - **Tarjetas de la lista:** del mismo alto (al ordenar, por grupo); sólo la portada (ella o el marco vacío abren la ficha completa) y,
    en subasta, «Lote N»; **filas de datos fijas** («—» si falta). En subasta: **nombre, cuenta regresiva del cierre** (con texto además del
    color) **y «Costo estimado»** (primera fila, destacada), sin puja ni «Compra directa»; sin cuenta, las filas suben y mide lo mismo.
  - **Columnas:** Nombre, Fase, Año, «Lote», «Precio» o «Puja actual», **«Compra directa»** (`pricing.buy_now_usd`), **«Costo estimado»**
    (`cotizaciones.ver`; abre `?panel=compartir&para=<id>`) y los campos «en tarjeta». En subasta, **«Cierre»** y «Costo estimado» van
    pegadas al nombre.
- **Vehículo** — `/vehiculos/[id]` (según origen): **ficha en dos columnas** (como la del lead). **Izquierda**, lo clave: la foto con su
  tira (16:10; la foto, o el marco vacío, abre la ficha completa; la tira, el visor), la vitrina y el «⋯» encima; título, la situación como
  insignia (la única vez) y, en botones secundarios, «Ver en logística» (`logistica.ver`) y «Repuestos · Proyecto #N» (`repuestos.ver`; si
  el origen los usa o hay uno abierto); la cuenta regresiva y las filas de la tarjeta (**«Costo estimado»**, `cotizaciones.ver`; sin
  aprobada, «—» con «Cotizar»); «Datos principales» en dos columnas. **Derecha:** «Índice de la ficha», «Cotizaciones de este vehículo»,
  **«Relacionados»** (`leads.ver`) y «Actividad reciente» (`actividad.ver`, 5 cambios). `?seccion=cotizaciones|relacionados|actividad` (uno que no conoce o no ve se ignora).
  - **Ficha completa** (glosario; en la lista, `&para=<id>`; sólo lectura): modal grande, entero en el celular, título y pie quietos.
    Arriba las fotos (flechas, «3 de 12», tocar abre el visor) y, al lado, número, origen, situación y datos clave (el VIN se copia); debajo,
    «Datos principales», «Precio» y los grupos del origen (sin grupos, «Datos»), lo vacío «—» al final; un texto largo, 6 líneas y «Ver
    todo». Fuera de la ficha, **«Abrir en Vehículos»** principal. «Sin fotos» y el error («Reintentar») miden lo mismo.
  - **Cotizaciones del lead y del vehículo** (bloque): **fila de tarjetas** (glosario; cada tarjeta de ancho (17 rem) y alto fijos —la imagen en un marco de proporción fija, el título en una línea con «…» y `title`—, y el bloque reserva su alto: nada se encima en ningún ancho) de **10** que se ven y «Ver más»
    (`/cotizaciones?lead=` o `?vehiculo=`); un clic abre el resumen (`?cotizacion=`). Sobre la imagen, «Final» (candado y borde),
    «Aprobada» o «Final · Aprobada»; una final inválida, nada. La **cotización destacada** va en la **ranura**, a la izquierda y quieta (sin
    ancho, arriba, del ancho de una tarjeta); sin final ni aprobada, no hay. En el lead: sus finales, las aprobadas y el resto por fecha; bajo la ranura, «+N finales»
    (`&clase=final`; «9+»); con la lupa, sin ranura. En el vehículo, **«Aprobar esta»** (`cotizaciones.aprobar`) y casillas para
    **«Comparar»** 2 o 3. **La imagen abre «Compartir»** (siempre, sin botón aparte) y el «⋯» es el de `/cotizaciones`, con «Marcar final…»
    segunda.
  - **De este vehículo** (bloque de la guardada y pestaña del resumen): las del mismo vehículo que se ven; **la que se mira va primera**
    (fondo de selección, borde y «Esta · la que estás viendo»), después la final o aprobada y el resto; de a 10 hasta 100 («Ver todas en
    Cotizaciones»). Insignias «Aprobada», «Final», «Vencida»; «Aprobar esta» (una inválida no, una vencida sí; con una final, apagada:
    «La final es la aprobada de este vehículo»; «Deshacer» 10 s) y «Abrir» en las demás. Sin otras, no se dibuja. **«Comparar»**: de 2 a 3.
  - **Comparar cotizaciones** — `/cotizaciones/comparar?ids=a,b[,c]&returnTo=` (`cotizaciones.ver` de cada origen): 2 o 3 del mismo
    vehículo, **lo guardado** (sin recálculo, al nivel de quien mira), en el orden de `ids`; «Volver» a `returnTo` si es interno. Una fila
    por sección y nodo visible («—» si falta o no se ve). **Lo distinto de la primera**: fondo y ↑ ↓ ≠ con texto para el lector. «Aprobar
    esta» al pie. `ids` inválidos: un mensaje con «Volver», sin decir cuál. Cada columna falla sola.
- **Cotizaciones** — `/cotizaciones` (`cotizaciones.*`):
  - «Vista y opciones»: **«Tabla | Tarjetas»** (por defecto y en el celular, tarjetas; `?vista=`, `cotizaciones.vista`) y **«Agrupar por
    vehículo»** (encendido por defecto; `?agrupar=si|no` relee desde la primera página; `cotizaciones.agrupar`). La URL manda.
  - **Agrupada:** una fila por vehículo (su **cabeza**, glosario) y las sin vehículo sueltas; búsqueda y filtros valen por cotización. Con `?vehiculo=` no se agrupa; con `?q=`, por página. Con «Ordenar», un vehículo va
    arriba si alguna suya cumple; conteo y modal son de todas. «N cotizaciones de este vehículo» (tope «100+»; con una, no está) abre
    `?panel=cotizaciones-del-vehiculo&vehiculo=<id>` (ahí `?vehiculo=` no filtra): como «De este vehículo».
  - Si la base recorre su tope sin llenar la página: «Seguir buscando», en los dos modos.
  - En la tarjeta, **la imagen es el botón «Compartir cotización #N»** (`?panel=compartir&para=<id>`, también si no cargó); sin esa oferta
    en el «⋯», no es botón. Su **título** (el suyo o el de su vehículo) enlaza a la ficha del vehículo con su permiso; el resto abre el
    resumen.
  - **Resumen** `?cotizacion=` (también sobre las fichas): «Abrir cotización», «Compartir cotización» (si el «⋯» lo ofrece) y el «⋯» sin
    él; la miniatura abre `?visor=imagen-<id>`. Pestañas `?pestana=`: «Todo», «Adjuntos», «Revisiones», «Comentarios» y, con un
    vehículo que se ve, «De este vehículo» (`vehiculo`); cada una se lee al elegirla y falla sola.
  - **Búsqueda** `?q=`: número («#12»), título, cliente, vehículo (título, VIN, lote) y autor; quien no ve un lead o un vehículo no encuentra
    por él. Filtros: mías, clase. **Origen en pestañas**: «Todos» y una por origen con `cotizaciones.ver` (`?origen=`; uno ajeno se quita;
    cambiar conserva búsqueda y filtros; vacío, «Ver todos los orígenes»). `?vehiculo=` y `?lead=`: sin chip y «Limpiar» no los borra.
  - **«⋯»** (`accionesDeCotizacion()`): «Compartir cotización…» (`?panel=compartir&para=<id>`), «Aprobar» (`cotizaciones.aprobar`; apagada
    sin vehículo o inválida), «Marcar final…» o «Quitar final…» (`cotizaciones.final.gestionar`; preventa o final), «Favorita»,
    «Reportar…», moderar (`cotizaciones.moderar`) y, separada, «Enviar a la papelera». Diálogos en `?panel=…&para=<id>`.
  - **Papelera** `/cotizaciones/papelera` («Vista y opciones» › «Más»): «Restaurar» y «Purgar» (`cotizaciones.papelera.purgar`; un lote de
    varios pide tipear «purgar N»; una final con comprobante queda). Las que se fueron con su vehículo, en la de vehículos.
- **Cotizar** — `/cotizaciones/nuevo` (`cotizaciones.crear`): `?origen=&lead=&vehiculo=&returnTo=` se validan y se llevan; sin entrada en
  la navegación. Ver «Flujo 2 — Cotizar».
- **Cotización guardada de una hermana** — «Ver la de <etiqueta>»; con la hermana disponible y el mismo permiso, la hoja en par y «Guardar»
  guarda las dos o ninguna (`PT409`); si lo común difería, gana el de ésta. Si no, se abre sola con su aviso. El vehículo no se cambia.
  Vista previa, PDF, «Compartir» y la papelera llevan las dos.
- **Cotización guardada** — `/cotizaciones/[id]` (`cotizaciones.ver`; edita quien `puede_guardar`; si no, sólo lectura): la hoja de SU
  versión; estados en «Flujo 2 — Cotizar».
  - **El vehículo y el cliente:** en una preventa, quien guarda cambia el título y elige otro vehículo u otro lead (el lead no se quita; con
    el Live que esconde clientes o sin `leads.ver`, sólo lectura); en una hermana sola, no. Al guardar queda en revisiones.
  - **La final bloqueada:** la hoja va en sólo lectura para todos, con una franja que lo dice y «Quitar final…» (sin la clave, a quién
    pedirlo); comentar, adjuntar, compartir, el comprobante y «Cotizar encima» siguen.
  - A la vista: **«Marcar final»** (preventa, `cotizaciones.final.gestionar`), «Aprobar» («Deshacer» 10 s) o «Aprobada», **«Guardar»** y
    **«Compartir»** (`?panel=compartir`, también con el Live). El «⋯» es el del listado sin lo que está a la vista, más «Vista previa» (su pie lleva **«Retocar»**), «Descargar PDF» (con un arte por defecto para PDF en el origen,
    ese arte), «Revisiones», «Emitir comprobante…» (final sin comprobante vigente, `cotizaciones.comprobantes.emitir`) y «Cotizar encima»
    (apagado con cambios sin guardar). La papelera: quien la guarda o, en preventa, `cotizaciones.moderar`.
  - Con otras del vehículo, «Hay N cotizaciones más de este vehículo · Ver». Bajo la hoja, «De este vehículo» (aprobar ahí no refresca la
    hoja) y «Comprobantes» (hasta 20; «Anular» pide motivo en `?panel=anular-comprobante`).
- **Artes** — `/artes` (`cotizaciones.ver` en algún origen): «Plantillas» e «Imágenes» (`?pestana=imagenes`); cambiar de pestaña borra
  filtros y paneles. Estados en «Artes (estados propios)».
  - **Plantillas:** tocar abre `/artes/<id>`; el «⋯» suma «Duplicar en otro formato», por defecto (imagen o PDF, en el origen) y de la
    empresa o privada. Filtros por origen, formato y de quién. «Nueva plantilla» (`?panel=nueva`) nace privada. **Imágenes:** quitar una
    cuenta antes las plantillas que la usan.
- **Editor de artes** — `/artes/[id]` (quien ve la plantilla), a pantalla completa fuera del marco, sólo desde 1024 px.
  - En Carta y A4, «Descargar PDF» (lo que se ve, sin guardar) y la **tira de páginas** (se reordena arrastrando o con
    el teclado). El «⋯»: «Exportar PNG», «Duplicar en otro formato»; aparte, **«Nueva plantilla…»** (`?panel=nueva`; con lo no guardado,
    antes `?panel=guardar-antes`), **«Reemplazar por una nueva…»** (`?panel=reemplazar`: al crear la nueva elimina la actual), **«Vaciar la
    plantilla»** (con «Deshacer») y **«Eliminar la plantilla…»** (`?panel=eliminar`), que dicen si es tu por defecto o de la empresa; al
    final, «Atajos de teclado» (`artes/entities/editor/atajos.ts`; ninguno mientras se escribe).
  - **«Agregar» › Texto:** «Texto» y «Texto con datos», que abre el **buscador de datos** (combobox) y agrega un texto con su `{clave}`; a
    la vista, sólo seis atajos. «De la cotización»: la tarjeta y las **fotos 1 a 5** (portada primero).
- **Logística** — `/logistica` (`logistica.ver` en algún origen): siempre en un origen con la logística encendida (`?origen=`; sin «Todos»),
  con su barra («Logística: estados propios»).
  - `/logistica` (**Hoy**): la **Cadena**, «dónde está» (`q`, `en=todos`, `?panel=lote` con `contenedor` o `embarque`) y la **Bandeja del día**.
  - `/logistica/bandeja/[grupo]` y `/logistica/fase/[fase]` (id o `sin_fase`).
  - `/logistica/vehiculo/[id]` (a ella lleva todo vehículo). **Meta:** a 1440×900 y 1280×800 entra sin desplazar, y mover, subir y anotar se hacen sin salir.
  - `/logistica/embarques`, `/logistica/aduana`, `/logistica/gastos` (`?ver=gastos|pagos`).
  - El ⚙ (`flujos.configurar` o `logistica.catalogos.gestionar` en algún origen) lleva a `/configuracion/origenes/<id>/fases` del origen
    elegido o, si no lo configura, del primero que sí.
- **Repuestos** — `/repuestos` (`repuestos.ver`): proyectos del **origen** (`?origen=<id>|sin-vehiculo`; si no, el último) por cursor
  `numero` (`?estado=abiertos|cerrados|todos`). «Nuevo proyecto» (`repuestos.editar`, `N`,
  `?panel=nuevo-proyecto`, `&vehiculo=` o `&lead=`; `?nuevo=proyecto` lo conserva debajo de «Nuevo lead»).
  - `/repuestos/[id]`: la cabecera (abajo), sin ítems «Eliminar proyecto» (con «Deshacer»). La barra de progreso suma los hitos (glosario). Pestañas
    `?pestana=items|cotizaciones|pagos|compras` (Cotizaciones pide `repuestos.cotizar`; Pagos y Compras, `repuestos.costos.ver`: sin la
    clave no están ni leen nada).
  - **Repuestos** (`?pestana=items`, la primera, «Repuestos (N)» con el número acotado): los datos de la hoja «Pedidos» de cada repuesto en
    **tabla** (desde 768 px; 16 columnas en orden: Repuesto, Precio, Tracking, Estado, Fecha de pedido, Taller, Bodega, Proveedor —con
    `repuestos.costos.ver—, Vía, Contenedor, Salida, Llegada estimada, Llegada del vehículo, Vencimiento AP, N.º de orden, Observaciones) o
**tarjetas** (siempre en el celular), con «Tabla | Tarjetas» a la derecha de la barra (`?vista=`; se recuerda por persona en
`repuestos.items_vista`). Primera columna y encabezados fijos, scroll lateral dentro de la tabla, cebra, «—» donde no hay dato. Las
celdas se editan donde están (cada una guarda sola; `PT409` devuelve lo guardado con aviso); contenedor, salida y llegada estimada abren el
popover «Transporte del repuesto». Estado: el botón **del siguiente** (`?item=<id>&destino=<fase>`, o «Nueva cotización» o «Registrar
pago» si el destino pide ese hito; el primero abre además el modal del destino), «Mover a…» o «Elegir fase»; junto a él, «hace N días».
Un clic en la fila o la tarjeta abre el panel del ítem (`?item=`). Nunca arrastrar.
  - **Seguimiento:** una pastilla por estado con su número (acotado) y «Todos» (`?fase=`), en el orden del flujo y «Sin estado» al final;
    el orden «Más tiempo sin moverse» (`?orden=`).
  - Vistas `?vista=stock` y `?vista=cadena` (una columna por fase, de a 50; con `?proyecto=`, su origen).
  - **Cotizaciones del proyecto** (tope 50; `?pestana=cotizaciones`): «Nueva cotización» arriba a la derecha (con `repuestos.cotizar`; con el
    proyecto cerrado no hay botón y dice que se reabra). **La aceptada**, sola y a todo el ancho arriba, con borde de éxito: «Cotización N.º 3»
    con su insignia «Aceptada», el **total** grande, «8 repuestos · 6 importados · 2 locales», «Aceptada el …», quién la creó, «Abrir» y su
    «⋯»; sin aceptada no se reserva el lugar (si es más vieja que la página, se lee aparte). **Las demás**, en tarjetas de filas iguales (1,
    2 o 3 columnas): número, estado, total («Sin total» si es nulo, nunca 0), repuestos por bloque, «Creada el … por …»; las anuladas al
    final y atenuadas (color suave, no transparencia). Tocar una abre su hoja; el «⋯» arriba a la derecha. «Aceptar» (borrador; con `repuestos.editar`, total y el proyecto abierto) y «Anular» (borrador
    o aceptada, proyecto abierto) en `?panel=aceptar-cotizacion|anular-cotizacion&cotizacion=<id>`. **La hoja**
    (`/repuestos/[id]/cotizaciones/[cotizacion]`) es la planilla: migas «Repuestos › Proyecto N.º › Cotización N.º» (con enlaces); cabecera
    de alto fijo (el vehículo o la etiqueta del externo, «VIN: …» y, chico, el cliente; a la derecha «Cotización N.º», el estado, el
    **TOTAL** de ancho reservado, «Ayuda», «Aceptar» y el «⋯» con «Anular»); un bloque por lugar («Importado»: Repuesto · Cant. · Costo ·
    Costo × factor · Logística · Caja · Total; «Local», sin «Costo × factor») con banda, cebra y «Total <bloque>»; el **TOTAL**; y una
    franja con las notas y la configuración usada («Ver detalle»: `?panel=configuracion-usada`). En la borrador con el proyecto abierto se
    edita en la tabla, «+ Agregar repuesto» es la última fila de cada bloque y la barra de guardar va pegada al pie («Sin cambios», «Cambios
    sin guardar», «Guardando…», «Guardado hace 1 min»; salir con cambios pregunta). Un bloque vacío conserva banda y encabezados («Sin
    repuestos en este bloque» en lectura). Cerrado el proyecto o no borrador, lectura con el mismo aspecto; al 200 % la tabla se desplaza en
    su área, con «Repuesto» fija y encabezados pegados. **«Ayuda»** (`?ayuda=abierta|cerrada`; si no, lo recordado): desde 1280 px, un panel
    pegado al costado; más angosto, un drawer. Trae «Logística por tramo» y «Cajas» del snapshot y las tablas de ayuda de la moneda (sin
    ninguna, «Agregar tablas de ayuda» a quien configura). En la borrador, tocar una cifra la pone en la última celda elegida («Se pone en:
    …»), con «Deshacer»; sin celda, la copia.
- **Agenda** — `/agenda` (todos): sin `?vista=`, la **hoja del día** (08:00 a 20:00 siempre; antes y después, sólo con algo) y los
  **pendientes** de quien mira. «Nuevo» (`N`, `?panel=nuevo-en-la-agenda`). «Qué agenda ver», con `agenda.ver_todo`.
- **Chat** — `/chat` (`chat.participar`; `?c=`): maestro-detalle; menciones `#`, `/tarea`, `/evento`; widget flotante fuera de `/chat`.
- **Notificaciones** — `/notificaciones` (todos): la campana trae las que piden acción; enlace a `/perfil#notificaciones`.
- **Perfil** — `/perfil` (todos): entra sin desplazar a 1440×900.
  - **Tú:** el correo no se cambia aquí. **Preferencias** («Compartir abre en», «Nuevo lead abre en»): guardan al elegir;
    «Nuevo vehículo abre en», un select por origen con «Guardar».
  - **¿Cómo te saludamos?:** un campo (≤ 20) que guarda al escribir; vacío, el nombre del perfil.
  - **Turnos de la web:** «Disponible para recibir turnos» (apagado, la ruleta no le reparte; el pegajoso sí); apagado con motivo si su rol
    no los recibe. **Tu ficha en la web** (`?panel=ficha`): la usa lo que comparte.
  - **Notificaciones** (`#notificaciones` lo abre): el push de este navegador y uno por tipo (no apaga la campana).
  - **Ayuda** (`?panel=enlaces-de-ayuda`): los de la empresa («Mostrar») y los propios (tope 20, privados); guarda al instante.
- **Actividad** — `/actividad` (`actividad.ver`): cada cambio, una frase, por día; uno que quien mira no ve, «… un lead que no puedes ver».
  `?cambio=<id>` abre uno (inválido o sin acceso, lo dice). Filtros por persona, entidad, registro y fecha. Retención `actividad_dias` (14 si no se lee). **Actividad reciente** (ficha del vehículo y
  `/actividad/reciente?entidad=&registro=`): los últimos 5.
- **Configuración** — `/configuracion/*` (permiso de cada sección): inicio en `/configuracion/inicio` (`/configuracion` da 308). Grupos y
  secciones: `secciones.ts`.
  - **Menú de Configuración** desde 1024 px (sólo la sección abierta despliega las suyas); más angosto o al 200 %, el **selector de
    sección**. **Buscar en Configuración** (`/` enfoca, Enter abre el primero): nombre y `palabras`, sin tildes, lo que abre, hasta 12.
  - URL inexistente: «Esta página no existe»; sin nada que abrir, «No tienes permiso». Una sub-sección que no se abre, apagada con su
    motivo (su URL abre la primera que sí). Orígenes: un sub-ítem por origen (hasta 20).
  - **El inicio:** por sección, **lo que falta** donde se resuelve (orígenes activos, lo que la persona puede hacer; hasta 3).
- **Leads (config)** — `/configuracion/leads` (`leads.configurar`; «Campos», su sub-sección, con `leads.campos.gestionar`): tarjetas con
  su modal. **Formulario de alta** (`/alta`): el editor del acomodo.
- **Empresa** — `/configuracion/empresa` (`empresa.*`): «Datos de la empresa», «Monedas y tipos de cambio» (`/monedas`; «En la barra»,
  hasta 3), «Integraciones» y «Comprobantes» (`empresa.ajustes.gestionar`).
- **Repuestos (config)** — `/repuestos/configuracion` (`repuestos.configurar`; la raíz da 308 a `/flujo`), por el ⚙ «Configurar los
  repuestos» de las tres vistas: **Flujo** («Flujo de los proyectos sin vehículo»), **Cotizador** (`/cotizador`: «Publicar cambios» crea una
  versión; «Ayuda al cotizar», las tablas de ayuda con su «⋯» y su modal) y **Catálogos** (`/catalogos`: tope 200).
- **Orígenes** — `/configuracion/origenes`: los orígenes que la persona abre (`origenes.gestionar`, `flujos.configurar` o
  `cotizaciones.configurar` en ese origen; tope 100); crear, activar, desactivar y eliminar, con `origenes.gestionar`.
  - **«Para todos los orígenes»** (con `cotizaciones.configurar` en alguno): **Colores** y **Vigencia** (`?panel=colores|vigencia`; la
    vigencia pide el permiso en todos); cada tarjeta falla sola.
- **La página del origen** — `/configuracion/origenes/<id>/<pestaña>`, sin el menú de Configuración.
  - El **selector de origen** (migas) lleva a la misma pestaña o a la primera que se abre. «Seguir la puesta en marcha» mientras no
    termina; **«Datos»** (`?panel=datos`; sin `origenes.gestionar`, en lectura).
  - **Pestañas** Fases · Planilla · Hoja · Tarjeta · Campos · Alta · Categorías: la que no se abre, apagada con su motivo; la que falta para
    cotizar, con ⚠ y su frase.
  - **Fases** (`flujos.configurar` o `logistica.catalogos.gestionar`; sólo con éste, en lectura): el editor del flujo y los catálogos
    («Flujos: configuración (estados propios)» y siguientes); `?vista=diagrama|lista`, `?fase=<id>`, `?seccion=reglas`. Arriba, **«Logística |
    Repuestos»** (`?flujo=repuestos`) y, en Repuestos, «Usa repuestos» («Flujos: el flujo de repuestos de un origen»).
  - **Planilla · Hoja · Tarjeta** (`cotizaciones.configurar`): la barra de la fórmula («Barra de la fórmula (estados propios)»);
    `?formula=<id>` (sin él, la activa o la más nueva) se conserva entre las tres. Hoja: `?vista=412|1280|1920|200`. Tarjeta:
    `?referencia=ejemplo`. Paneles, en la sección de cada una.
  - **Campos** (`shared/ui/campos`): `?q=` (sin asas mientras filtra), `?campo=nuevo|<id>`. «Datos clave», hasta 4. Guarda al instante. Sin `origenes.gestionar`, Campos y
    **Categorías** (`?categoria=`) en lectura.
  - **Alta** (`origenes.gestionar`; el Live la esconde): «Vehículos: alta por origen (estados propios)».
  - `/<id>` sola: 308 por persona a la última pestaña abierta ahí (si la abre) o a la primera. Pestaña que no abre: su motivo e «Ir a
    <la primera>»; origen ajeno, «No puedes abrir este origen» sin decir si existe (a quien podría abrirlo, 404).
- **Nuevo origen** — `/configuracion/origenes/nuevo` (`origenes.gestionar`): creado, a `/<id>/puesta-en-marcha/campos`.
- **Puesta en marcha** — `/configuracion/origenes/<id>/puesta-en-marcha/<paso>` (los permisos de
  la página del origen): cada paso, el editor de su pestaña. «Seguir» no guarda ni exige: lo hecho se deriva de lo que hay.
  `/puesta-en-marcha` sola lleva al primer paso que falta y la persona puede hacer; «Seguir» salta el paso sin permiso. Sin fórmula de
  trabajo, Tarjeta y Publicar remiten a la fórmula.
- **Sitio web (config)** — `/configuracion/web` abre la primera sub-sección que se puede: «Ajustes» y «Legales» (`web.ajustes.gestionar`),
  «Guías», «Preguntas frecuentes» y «Testimonios» (`web.contenido.gestionar`). Vitrina avisa qué vehículos dejan de verse; Legales, con
  borrador. Una guía (`/configuracion/web/guias/[id]`) se publica con `web.guias.publicar` y conexión. Testimonios, con su consentimiento.
- **Cola web (config)** — `/configuracion/cola-web` (`web.cola.gestionar`): «Sin asignar» (sin acciones), «En la rueda», quienes no reciben
  turnos y «Política de la cola» (`?panel=politica`). Cada sección falla sola.
- **Equipo** — `/configuracion/equipo` (`equipo.usuarios.*`): `?q=&estado=` en el servidor, sin tildes; las 100 primeras por nombre; la
  fila abre su acción principal.
- **Roles** — `/configuracion/roles` (`equipo.roles.*`): matriz roles × permisos; cada celda guarda sola; en el celular, `?rol=`. Los
  avisos, en un modal, nunca en línea. «Eliminar el rol…» es la única acción del rol. `?bloque=<módulo>`: el bloque «Cotizaciones» suma los niveles de acceso.
- **Modo Live** — `/configuracion/modo-live` (`live.configurar`): «Por rol» y «Ajustes por persona» (`?q=`).
- **Datos** — `/datos` (todos: «Mis leads»; todo: `datos.exportar.todo`): `?seccion=exportar|importar`. Sin `leads.crear`,
  `datos.importar.todo` ni `vehiculos.crear`, «Importar» apagada y pedirla abre «Exportar».
  - **Exportar:** «Mis leads» (`leads.exportar`: `/leads?panel=exportar`); todo, por entidad y rango; hasta 250.000 filas y 3 por hora.
  - **Importar** (`?entidad=`; «Destino» de los leads con `datos.importar.todo`; `?origen=`, activos donde crea): CSV ≤ 20.000 filas y 10 MB
    → Columnas → Vista previa (500) → Importando («Reintentar» manda el mismo intento). En las rechazadas, un «ya existe» no nombra a nadie;
    el detalle dura 30 días.
- **Buscador** — `Ctrl/Cmd+K` o «Buscar» (todos): paleta sin URL. Sin texto, «Últimos abiertos» (8) y las acciones que puede. Con texto (3 o
  más): hasta 5 por tipo y «Ver todos en Leads» (`/leads?q=`). Un teléfono no se busca.

## Reglas transversales

Valen para toda pantalla, junto con `.claude/rules/ui.md` (no se repite aquí); cada pantalla dice sólo su excepción. Archivos, `?panel=` y
RPC de cada módulo: su `CLAUDE.md`.

- **El «⋯» en Configuración y Perfil** (`.claude/rules/ui.md`): sin permiso, la acción apagada con su motivo; sin acciones, ni «⋯» ni clic.
  A la vista sólo los interruptores que guardan al instante (y el nombre de saludo), los enlaces del texto y las acciones de la página
  («Nuevo …», «Invitar»).
- **Ancho en Configuración y Perfil:** sin tope (ni el esqueleto); tarjetas en columnas de ≈ 20 rem; ancho legible, sólo texto corrido y
  formularios.
- **Cargando**: cada página de `(app)` con su `loading.tsx` de la forma de lo que dibuja (`scripts/guardas/estados-de-ruta.test.ts`).
- **Flotantes y pegajosos:** lo flotante publica su lugar (`--reserva-flotante-*`) y el marco el alto de la barra (`--alto-de-la-barra`):
  lo pegado abajo lo deja libre y lo pegajoso de arriba va debajo (guarda `flotantes-sin-tapar`).
- **Papelera** (vehículos, cotizaciones, leads): «Deshacer» 10 s.
- **Fotos:** toda foto abre el visor (`?visor=`: ← →, Esc, «3 de 12», miniaturas) en la tocada, salvo la portada de un vehículo (lista,
  ficha, unidad), que abre la ficha completa.
- **Vistos** (`/perfil` › «Vistos»): en las listas y los chips de la agenda (no en aduana, notificaciones ni la bandeja del día), lo no
  abierto en **negrita** y lo último visto con borde de acento y un ojo (con texto para el lector); sin saber qué se abrió, sin negritas.
- **Barra de cambios sin guardar** (formulario de página): pegada abajo, «Descartar» y «Guardar»; salir con cambios pregunta, «atrás» no.
- **Fechas de subasta:** en la zona de quien mira (`/perfil` › «Zona horaria»; si no, la de la empresa) con abreviatura; el tooltip suma la
  del patio y la de la empresa. Lo demás, en la de la empresa.
- **Formatos:** `Intl` con locale y moneda de la empresa (`es-BO`). **Modo Live** oculta monedas y lo que sus ajustes apagan (el servidor no
  lo manda); lo compartido sale completo. Densidad: filas de 36–40 px en escritorio, 48 en táctil.
- **Atajos:** `Ctrl/Cmd+K` buscar · `N` nuevo de la pantalla (si no hay, un lead) · `Shift+N` «Nuevo» · `Ctrl/Cmd+S` guardar ·
  `Ctrl/Cmd+Enter` guardar y seguir · `Ctrl/Cmd+B` plegar el menú · `Esc` cerrar · `?` «Atajos de teclado». `Shift+N` y `?` no se disparan
  mientras se escribe.
- **Filtros:** el **botón de filtros** (ícono a la izquierda del buscador: «Filtros, N activos», con insignia); panel lateral desde 40 rem
  de listado (si no, hoja inferior), chips activos y «limpiar»; vistas guardadas por usuario. Un formulario vuelve con `returnTo`.
- **«Filtrar | Ordenar»** (`/leads`, `/vehiculos`, `/cotizaciones` y los proyectos de `/repuestos`): «Ordenar» (`?modo=ordenar`, lo guarda
  la vista) muestra primero los que cumplen todos y, bajo «No cumplen los filtros», el resto, cada uno en su orden. Búsqueda y
  alcance («Míos», tachados ocultos, origen, no ganadas sin pedir, `?vehiculo=`, `?lead=`) siempre quitan. Quitar «Ordenando por N
  filtros» vuelve a filtrar. Ninguno cumple: aviso y resto.
- **Barra pegajosa** (`<FilterShell>`, `.claude/rules/ui.md`): si pasa de un tercio del alto, no se pega. Tras bajar una pantalla,
  «Volver arriba» (flotante) sube y le da el foco.
- **Patrón de lista** (`.claude/rules/ui.md`): nombre pegado, entero hasta 16 rem; una parada de Tab por fila, y el foco vuelve ahí al
  cerrar el resumen. El «⋯» siempre a la vista y de 44 px.
- **Paneles y modales con formulario:** cerrar con algo escrito (Esc, ✕, afuera, «Cancelar») pregunta **en el mismo modal o panel** («Seguir
  editando» o «Descartar»); «atrás» cierra sin preguntar y el borrador vuelve al reabrir. Guardando, no se cierra. El rechazo va **junto a
  su campo**, con el foco. Sin conexión, lo escrito queda y se guarda al volver.
- **Modales en el celular al 200 %:** título y pie fijos; la descripción se desplaza con el cuerpo.
- **Confirmaciones con URL** (`?panel=salir-lead`…): «atrás» cierra, recargar reabre, actuando no se cierran. Un `?panel=` sobre algo que
  ya no existe avisa y limpia la URL.
- **Barra de un listado (`<FilterShell>`):** el botón de filtros, la búsqueda, «Vista y opciones» y «Nuevo».
  - **«Vista y opciones»** (`<VistaYOpciones>`): vista (`?vista=`), alcance (`?alcance=`), «Ítems por página» (`?por=`), vistas guardadas y
    «Más» (exportar, importar, papelera), cada uno con su permiso; sin nada, no hay botón. Popover desde 768 px, hoja inferior debajo, sin
    URL; el botón dice lo activo. Sólo lo cierra lo que lleva a otra lista o pantalla; sin red, lo que navega queda `inert`.
- **Mínimo para buscar** (`.claude/rules/escala.md`; el embudo, 2; un número, desde un dígito): bajo él lo dice y **no escribe `?q=`, no
  pide nada ni deja chip**; un `?q=ab` por URL igual.
- **Ítems por página** (leads, vehículos, repuestos; cotizaciones, hasta 50): 10, 25, 50 o 100 (`listas.por_pagina`); `?por=` lo fija para
  esa página. Cambiarlo vuelve a la primera y conserva filtros y búsqueda. Ni el kanban ni las papeleras.
- **Barra superior** (izquierda a derecha): «Ir atrás», «Ir adelante» (el historial del navegador), «Recargar la página», saludo, tipos de
  cambio · «Buscar», campana, avatar. Sin página a donde ir, apagado con `title` (sin Navigation API, «Ir adelante» queda encendido y sin
  efecto). Bajo 28 rem no hay saludo y los tipos van al pie del menú.
  - **«Nuevo»** (`?panel=crear`, sin botón: `Shift+N`) ofrece, con `puede()` y en este orden: **Lead** (`leads.crear`, `?panel=nuevo-lead`
    donde se está) · **Vehículo** (`vehiculos.crear`) · **Cotización** (`cotizaciones.crear`) · **Proyecto de repuestos**
    (`repuestos.editar`) · **Seguimiento** y **Recordatorio** (`leads.editar`: se busca un lead **de tu cartera**, nunca por teléfono, y
    abre su ficha) · **Evento** y **Tarea**. En la agenda, sólo Evento, Tarea y Recordatorio. Con una sola opción abre directo; sin nada,
    no abre.
  - **Saludo:** «Buen día» (05:00–11:59), «Buenas tardes» (12:00–18:59) o «Buenas noches», por la hora del dispositivo, con el nombre de
    saludo si lo hay. Una línea con `title`; sin lugar, no se dibuja antes que empujar un botón.
  - **Tipos de cambio:** los elegidos «En la barra» (hasta 3; sin ninguno, el por defecto), según el ancho. Abierto: los vigentes con quién
    y cuándo, el lápiz para quien los gestiona (en Live, sin moneda ni lápiz) y «Compartir» (imagen y texto).
  - **«Buscar»**, sólo su ícono (`title` con `Ctrl/Cmd+K`). Con Live, sin campana ni chat.
- **Permisos en UI**: ocultar lo que nunca va a usar; deshabilitar con motivo lo que espera poder hacer (**dominancia**: lo que no puede dar
  nunca se esconde). La seguridad es la RLS. **«Ver como»:** banner fijo «Viendo como <rol> · Salir»; cambia lo que se ve, no lo que se
  puede.
- **Conflictos:** todo formulario de edición manda `actualizado_en` esperado; `PT409` dice quién cambió y cuándo, con «Recargar». Barras que
  se desplazan: degradado donde siguen. **Movimiento**: View Transitions (fundido corto) y `prefers-reduced-motion`.

### Agenda (estados propios)

- La hoja no espera a los pendientes; su error queda en su columna.
- **Topes:** 200 por clase con `<AvisoDeTope>` («Ver el día» o quitar clases); pendientes, los 500 más antiguos.
- **Permisos:** sin `leads.ver`, el evento no ofrece lead; los pendientes son siempre los propios.

### Chat (estados propios)

- **Entrar:** `chat.participar`. Una conversación que ya no es tuya (saliste, la borraron, perdiste `chat.global`) lo dice, nunca un 404.
- **Hilo:** «Ver anteriores» por cursor y, en el tope, «Ir a una fecha».
- **Enviar:** Enter envía, Mayús+Enter salta de línea. Sin red o rechazado: «No enviado · Reintentar», con el mismo `id` (nunca duplica).
- **Editar:** lo propio, hasta 15 minutos (manda la base). **Borrar:** el autor o `chat.moderar`, sin deshacer («Mensaje eliminado»).

### Empresa (estados propios)

Comprobantes: `src/modules/cotizaciones/areas/comprobantes/CLAUDE.md`.

- **Entrar:** `empresa.ajustes.gestionar` o `empresa.tipos_cambio.gestionar`; cada sub-sección con su permiso (sin él, todo a la vista y
  apagado con su motivo).
- **Datos de la empresa:** una tarjeta por tema; Íconos de la app, apagada sin logo.
- **Logos** (glosario «Variante del logo»): «Principal» y «Para fondo oscuro» fijas; hasta 12 propias; quitar una dice cuántas ventanas de
  cámara y tarjetas la usan y si el menú lateral (vuelve al Principal). **Enlaces de ayuda:** hasta 30, sólo `https://`.
- **Menú lateral:** la muestra en claro y oscuro, «Logo» (los que tienen archivo) y «Mostrar»; sin logos, «Sube un logo en Logos.» y sólo
  «Sólo el nombre».
- **Monedas y tipos de cambio:** un grupo por **par de monedas**; la base no cambia con datos cargados, el por defecto no se desactiva y
  nada se borra.
- **Integraciones:** la clave nunca se muestra y se carga aparte; sin ella, apibara y el asistente no se encienden.

### Vehículos (estados propios)

- **Entrar:** `vehiculos.ver` en algún origen; pestañas = esos orígenes, también los desactivados («Inactivo»: se edita, no se crea).
- **Lista:** filtros = los «filtrables» del origen más subasta, fase, categoría y año; lo inválido en la URL se ignora; otra pestaña los
  suelta.
  - **Subasta** (`?subasta=`, origen de subasta): por cierre (hoy, 48 h, esta semana, en la zona de la empresa), vivas, sin resolver o no
    ganadas; sin elegir, no trae las no ganadas.
  - **Orden** (`?orden=`, sólo subasta): «Más recientes» o «Cierre más próximo» (el de fábrica con «Subasta» elegida). **Fase** (`?fase=`):
    varias, y «Sin fase».
- **Alta** (`?panel=nuevo`, «Nuevo» o `N`): un modal con las tarjetas del acomodo de su origen; foco en el campo que abre activo (persona →
  origen → fábrica). «Crear vehículo» (o Enter) abre **«Vehículo creado · <título>»** (`?panel=vehiculo-creado&para=<id>`): «Ver la
  ficha», «Cotizar este vehículo» (`cotizaciones.crear`) y «Crear otro vehículo». `Ctrl/Cmd+S` crea y cierra («… #N creado» con «Abrir
  ficha»); `Ctrl/Cmd+Enter` y, con más de un enlace por alta, un pegado de varias líneas lo dejan abierto. La hoja de cotizar abre este
  mismo modal (Flujo 2).
- **Editar** (`?editar=<id>`): el mismo modal, «Editar <sustantivo> · <título>», con lo guardado, foco en el primer campo y sin «Traer de la
  subasta». «Guardar cambios» (Enter o `Ctrl/Cmd+S`) cierra y avisa «Cambios guardados»; sin conexión, apagado con su motivo.
  - **Traer de la subasta con 1 enlace por alta** (el de fábrica): un campo de una línea, «Enlace de la subasta, VIN o lote»; pegar o Enter
    traen (no crean). Lo traído llena los campos y se crea con «Crear vehículo», sin «Revisar y guardar». Pegar varias líneas trae la
    primera y avisa «Se usó sólo el primer enlace.». Lo que no llega al formulario (consultando, fallida con «Reintentar»/«Seguir a
    mano»/«Ir a Integraciones», ya en el inventario con «Abrir») sigue en «Resultado por línea». Con más de 1: «Enlaces, VIN o lotes», «Uno
    por línea, hasta N.» y «Revisar y guardar» por línea.
- **Fotos:** sólo en «Editar imágenes» (`?panel=imagenes`): lo que no entra (no es foto, > 25 MB, repetida, pasa de 24) se dice antes de
  subir; reordenar con `Alt+←/→`.
- **«⋯» del vehículo** (igual en fila, tarjeta y ficha; `accionesDeVehiculo()`, su orden): **«Ver ficha»** (en la lista) o **«Ver ficha
  completa»** (en la ficha) y **«Cotizar vehículo»** (principal, sin lead) primero, «Enviar a la papelera» aparte. Sin el permiso, no
  están; con él y un vehículo que no edita, apagadas con motivo.
- **Actualizar los datos:** avisa que gasta cuota; sin clave o cuota, a dónde ir o a quién pedírselo. Conserva lo editado a mano.
- **Vitrina:** precio público vacío = «Consultar». Fase que no publica o web apagada: «Publicado, no visible».
- **Papelera:** enviar despublica; vinculado a un lead o fuera de su fase inicial, no puede ir. Restaurar vuelve sin publicar; purgar (`vehiculos.papelera.purgar`) nombra lo que borra y un lote pide tipear «purgar N».
- **Limpieza automática** (importados de subasta): a 3 días, «Conservar»; filtro «Se limpiará pronto».
- **Situación** (`<BadgeDeSituacion>`): la fase, o «En subasta», «Sin resolver» o «No ganada». **Aviso de la ficha** (sólo «Sin resolver» y
  «No ganada»): «La ganamos» (mover de logística) y «No la ganamos» (con «Deshacer»); sin permiso de mover, a quién pedirlo. La no ganada no
  cuenta en logística ni en Inicio.
- **Ficha:** cada bloque con su permiso («Vehículo» en «Pantallas»); «Aprobar esta» y la vitrina sin su clave, apagadas con motivo. Origen
  manual: sin cuenta regresiva, con la fila «Precio».

### Relacionados (estados propios)

Arriba de cada detalle: **en una línea** en logística (chips que abren un popover) y **compacta** en las fichas (`/vehiculos/[id]` con
`leads.ver`; `/leads/[id]` con `vehiculos.ver`). Grupos **Vinculado**, **Interesado** y **Cotizado** (con `cotizaciones.ver`). **Un grupo
sin nada no se dibuja** y sus acciones van al «⋯» del bloque.

- Leyenda en `title` y para el lector; sin botones sueltos. El lead nunca muestra el teléfono («Fuera de tu cartera»).
- **Acciones** (cada una con su permiso): «Cotizar», «Quitar interés» (con «Deshacer»), «Desvincular», «Vincular a un lead», «Marcar un
  interesado» y «Ver todos» (`?relacionados=`).
- **Vacío total:** **una** acción a la vista (vincular). Lo que quien mira no ve se cuenta sin datos.

### Leads: configuración (estados propios)

- **Campos** (`leads.campos.gestionar`): el editor de campos de un origen, sin casillas ni «Comunes». Fijos: teléfono, nombre, tipo y
  origen.
- **El grupo de un campo se elige** (glosario «Grupo de campos») entre los activos; quitar uno con campos pide moverlos antes.
- **Impacto, con números y dentro del panel:** volver requerido, cambiar el tipo o eliminar con datos, sacar una opción en uso, dejar de ser
  «solo la cartera».
- **Orígenes del lead, tipos de lead y tipos de seguimiento:** nombre ≤ 40, sin repetidos; eliminar, apagado si algo lo usa (la papelera
  cuenta); tope 100. **Origen por defecto:** a lo sumo uno, activo. **Tipo de lead:** su clase («Prospecto»/«Cliente») no cambia y el
  último activo de una clase no se desactiva.
- El alta ofrece los activos; la ficha muestra uno apagado «(inactivo)»; el CSV acepta nombre o clave de un activo y nunca crea.

### Leads: formulario de alta (estados propios)

Configuración › Leads › Formulario de alta (`/configuracion/leads/alta`; también «Acomodar el formulario» en el «⋯» de la tarjeta «Alta de
lead», que dice si el acomodo es de fábrica, propio o ilegible): «Nuevo lead» en un lienzo, como la hoja de cotizar. URL, inspector y lo que
no se rompe: ficha de `shared/ui/acomodo`.

- **El lienzo:** el alta con datos de prueba, `inert`; cada tarjeta y cada control tiene «Elegir «X»». **La barra**: «Vista» (Escritorio, el
  ancho del modal; Celular, 412 px apilado; `?vista=`), «Agregar tarjeta» (hasta 20), «Restablecer» (apagado si ya es el de fábrica) y
  «Guardar» con su estado. Una tarjeta vacía dice «Sin campos».
- **Arriba y abajo:** una tarjeta «Abajo» va debajo de todas las de arriba; un control «Abajo», pegado al borde inferior de su tarjeta. DOM,
  `Tab` y celular siguen ese orden. En el lienzo, la pieza que dice su lado lleva su flecha («Va abajo»).
- **Elegir:** la tarjeta elegida lleva bordes de ancho y alto y su «⋯» («Quitar», sólo vacía, con «Deshacer»).
- **Mover:** la tarjeta, arrastrándola a un lugar libre (la marca dice si entra) o con Alt+flechas; Alt+Shift+flechas, su ancho y alto
  (hasta 6 filas). El control, a otro lugar u otra tarjeta; Alt+flechas lo corre (entre los de su lado) y Alt+Shift+←/→ cambia su ancho
  (un tercio, la mitad, entero). Cada movida se anuncia y la que no se hace dice por qué. En «Celular», sólo los controles.
- **Inspector:** Tarjeta: «Título» y «Descripción corta» (vacíos, el automático), columna, fila, ancho, alto, «Va» («Como el formulario»,
  «Arriba», «Abajo»), «Campos, por defecto» y el ancho de cada control. Control: su tarjeta, su ancho y «Va» («Como la tarjeta», «Arriba»,
  «Abajo»); teléfono y nombre no se quitan. Un lado desconocido dice «Elige arriba o abajo.» y guardar lo rechaza.
- **Guardar:** `PT409` dice quién lo cambió; lo no guardado vuelve al volver a la pestaña. **Restablecer**: el de fábrica para todos, con
  todo arriba.
- **Ilegible:** lo dice con «Restablecer el acomodo»; el lienzo arranca del de fábrica y el alta lo dibuja sin aviso. Un campo nuevo va con
  los de su grupo. Bajo 1.024 px, sin editor.

### Vehículos: alta por origen (estados propios)

La pestaña «Alta» de un origen (ficha de `vehiculos/features/acomodo-del-alta`): el editor de «Leads: formulario de alta» con el alta de
vehículo del origen y las tarjetas «Campo que abre activo» («De fábrica (<campo>)» o un control del alta) y «Enlaces por alta» («1 (de
fábrica)» o «Hasta N, uno por línea»; fuera de 1 a 20, «Escribe un número de 1 a 20.» junto al campo). Un `PT409` dice quién cambió qué y
cuándo, con «Recargar»; lo escrito queda.

### Flujos: configuración (estados propios)

- **Lectura** (sólo `logistica.catalogos.gestionar`): se ven y se abren fases, sin crear, mover, vincular, ordenar ni «Revisar»; los
  catálogos sí se cambian.
- **Empezar el flujo** (sin fases): «Empezar con las fases de…» otro flujo del mismo tipo (lo que no se copió se lista) o «Empezar en blanco».
- **Barra del flujo:** «Reglas del flujo», «Catálogos», «Ver como lista» / «Ver como diagrama», «Nueva fase» y, al final, el botón de avisos.
- **Diagrama** (por defecto desde 768 px): cada fase **donde se la dejó** (una posición por flujo, para todos).
  - **Mover:** arrastrar **no cambia el orden** (va por el «⋯»); con teclado, flechas (Shift, de a 10). **Ctrl/Cmd+Z** deshace (hasta 50).
    «Ordenar solo» vuelve al automático.
  - **Crear:** doble clic en el vacío. **Vincular:** arrastrar el **asa de la fase** a otra caja crea la salida. **Flechas:** su etiqueta
    abre la salida; Supr la quita. En el celular, sin asa ni arrastre; «Ver como lista» es la versión para lector.
- **Panel del flujo** (`?fase=<id>` o `?seccion=reglas`, que gana): desde 1024 px, al costado y no modal. **Tres pestañas** (`&pestana=`):
  **Reglas** («Requisitos para entrar», «Salidas y quién mueve», «Reglas que la afectan»), **Identidad** y **Ajustes**. Guardar con un error
  en otra pestaña la abre.
- **Conflicto:** «Otra persona cambió este flujo · Recargar».

### Flujos: el flujo de repuestos de un origen (estados propios)

- **Selector:** dos enlaces sobre el editor; cambiar de flujo limpia `fase`, `seccion` y `panel`.
- **«Usa repuestos»** (`origenes.gestionar`; sin él, apagado con su motivo): guarda al instante. Con proyectos abiertos, apagarlo confirma
  y dice cuántos («200+», `?panel=apagar-repuestos`); sin ellos, «Deshacer». `PT409`: «Recargar».
- **Apagado:** no se crea un proyecto de sus vehículos; ni su ficha ni la logística ofrecen «Repuestos». Lo abierto sigue hasta cerrarse
  (su pestaña: «Este origen no usa repuestos», sin «Nuevo proyecto»; en «Stock», mientras guarde); lo cerrado sale del listado.

### Flujos: revisar (estados propios)

- **Botón de avisos** (`<BotonDeAvisos>`): el número de errores y avisos (`200+`); abre `?panel=avisos-del-flujo`. Sin avisos o leyendo,
  no se dibuja; si falla, «Reintentar». La misma lectura marca cajas (⚠), lista y panel.
- Cada aviso con la **palabra** de su nivel (error › aviso › información); la información no cuenta en el número. «Ir a la fase» cierra el
  modal y abre `?fase=<id>`.
- Se relee tras guardar. **No frena:** nunca impide guardar ni arregla solo.

### Catálogos de logística (drawer)

Sobre el diagrama, «Catálogos»: Puertos · Navieras · Categorías de gasto · Tipos de documento (en repuestos, sólo Tipos de documento), en un
solo `<Drawer>` por `?panel=`. Los cambia `logistica.catalogos.gestionar` en el origen (los tipos propios, también quien configura el flujo).

- **Grupos:** «De <origen>» y «Compartidos». El compartido que tapa un propio de su clave dice «Tapado por el de <origen>».
- **Nuevo:** «Para»: «Sólo de <origen>» (por defecto) o «Compartido con todos los orígenes». Editar un compartido avisa que cambia para
  todos.
- **Nada se elimina** (se desactiva), salvo un tipo de documento sin uso. Desactivar uno en uso dice cuántos lo usan. Un repetido, junto al
  nombre; sin permiso, arriba, nombrando el origen. La categoría «Tributos» no cambia de propósito.

### Flujos: tipos de documento (estados propios)

- **Grupos:** los de «Catálogos de logística (drawer)»; uno compartido pide `logistica.catalogos.gestionar` en cada origen que lo
  usa; tope 100.
- **Tapado:** misma clave sin contar mayúsculas, tildes ni espacios; lo que ya lo pide no cambia y un requisito nuevo no lo ofrece. **Con
  uso, «Eliminar» está apagado.**
- **Vencimiento:** «No vence», «Quien lo sube escribe la fecha» o «Vence tantos días después de subido». Formatos: al menos uno.
- «Crear tipo de documento» desde un requisito lo deja elegido.

### Flujos: fases (estados propios)

- **Nueva fase:** nombre, color de una paleta cerrada y tipo (Intermedia, Inicial, Final); va al final. Tope 200 (con más, ordenar se
  apaga).
- **Jubilar o eliminar:** sin unidades ni historial se elimina; con ellas se jubila (deja de ser destino; se reactiva). Bloqueada si otras
  fases la esperan o es la única inicial activa.
- **Ajustes:** **En el flujo** («Es la subasta» sólo en un origen de subasta), **Alerta por demora** (vacío = la de la empresa, 0 la apaga;
  repetir cada 1 a 720 horas), **Transporte y aduana**, **Web y portal**. Inicial y final a la vez, o portal sin nombre para el cliente:
  error. Una regla del flujo apagada apaga su interruptor con motivo; uno encendido siempre se puede apagar.

### Flujos: requisitos para entrar (estados propios)

- **Agregar:** **Dato** («Pagos confirmados» pide 1–100 %), **Documento** (mínimo y máximo de archivos ≥ 1) o **Espera** (una fase del otro
  flujo de su origen; con la regla «Esperas»). Con su regla apagada, avisa que nadie podrá cumplirlo. Nace informativo.
- **Bloqueante:** encender cuenta antes las unidades que quedarían fuera de regla y confirma: no se mueven, quedan marcadas.
- **Fuera de regla** (`?panel=fuera-de-regla`): por fase, cuántos requisitos faltan. Tope 50; de requisitos, 500.

### Flujos: salidas y quién mueve (estados propios)

- **Quién puede mover a esta fase:** roles elegidos (vacío = cualquiera con el permiso); quien mueve a cualquier fase siempre puede.
- **Salida:** destino activo y distinto, que no cambia (quitar y crear); acción hasta 40 (vacía, «Mover»); quién mueve por ella (vacío = la
  lista del destino). Quitar no mueve a nadie. Tope de 500.

### Flujos: reglas y oferta de transporte (estados propios)

- **Reglas** (`?seccion=reglas`): un interruptor por regla (repuestos no tiene «Vitrina web», «Portal del cliente» ni «Aduana»). Apagar una
  con uso no escribe: dice quién la usa; sin uso, con «Deshacer».
- **Oferta de transporte** (con «Transporte»): puertos y navieras activos del origen; sin marcar ninguno, se ofrece todo. Uno desactivado se
  ve «(inactivo)». Tope 200.

### Logística: estados propios

**La barra y el origen.** Toda página de Logística lleva una barra de alto fijo en dos filas: los **orígenes** con `logistica.ver` cuyo
flujo usa la regla `logistica` y las **pestañas del origen** (Hoy siempre; Embarques con `transporte` o `contenedor`;
Aduana, `aduana`; Gastos, `gastos` o `pagos`; cada una con el permiso del área) y ⚙ «Configurar».

- Otro origen conserva la pestaña si la tiene; si no, va a su Hoy. Sin `?origen=`, el **último origen** elegido, sin redirigir (si ya
  no vale, el primero que ves). La página de un vehículo marca su origen y no lo guarda.
- Ningún origen con logística: sin barra, con «Configurar orígenes» si configuras alguno. Un `?origen=` que no vale lo dice con «Ir a
  <primer origen>»; un flujo ilegible, qué pestañas faltan; una pestaña que el flujo no usa, «<Origen> no usa X.» con «Ver la cadena».

La unidad vive en `/logistica/vehiculo/<id>` (cabecera, cadena, tarjetas y «Qué falta» al costado) y en dos drawers:
`/logistica/gastos?vehiculo=<id>` (una columna, sin cadena) y el del ítem de repuesto (`?item=`, de `repuestos`). En un drawer cada tarjeta
abre la suya en `?seccion=<tarjeta>`.

- **Entrada:** `logistica.ver` en su origen. Inexistente, en la papelera, invisible o inválido: «Este vehículo ya no está disponible».
- **Cabecera** (alto fijo): sólo la portada (sin fotos, el marco vacío), título (el primer `h2`), VIN y lote, origen, situación, días en
  la fase con «Demorada» y «Relacionados» **en una línea** (`leads.ver`). Con `logistica.cliente_telefonos.ver` o `logistica.cliente.ver` en el origen y la unidad en logística, el
  bloque «Cliente» (glosario: «Teléfonos del cliente»): el principal con copiar, WhatsApp y llamar, «+N» abre todos; sin teléfonos, lo dice
  en el mismo tamaño. Con la segunda, nombre y número abren su ficha. En el Live, no. **Tocarla, foto incluida, abre la ficha completa**;
  un relacionado y los teléfonos, aparte.
- **Cadena** (alto fijo): las pasadas, la actual centrada y las que faltan por el camino principal, punteadas; sin fase, las iniciales. Un
  solo Tab, ← → Inicio Fin; Enter **elige** (`?fase_vista=`) y abre el modal: de una pasada, cuándo, quién y nota; si no, sus requisitos.
- **Tarjetas** (Documentos · Transporte · Repuestos · Aduana · **Dinero** · Notas · Historial; cada una con su permiso y su regla): **alto
  fijo**, hasta tres líneas de resumen (Dinero, sin sumar montos), un renglón de aviso y su «⋯»; en laptop (bajo 1600 px, «Qué falta» al
  costado), compactas y en **tres columnas** desde 60 rem: las siete sin desplazar. Lo que traba mover marca la tarjeta que lo resuelve.
  Tocarla abre su hueco (`?hueco=<tarjeta>`; Dinero, en **pestañas** `?dinero=gastos|pagos|margen`); cerrarlo con cambios relee.
- **Subir documentos** (`?subir=documentos`): sin fallos se cierra; si no, «Reintentar los N que faltan».
- **Documentos (la lista del drawer)**: **miniatura**, nombre, estado y vencimiento en texto y su «⋯». La fila abre la **vista previa**
  (`?documento=<id>`, tamaño fijo): imagen con zoom o PDF, ← →, «2 de 7»; una franja con estado y peso, «Visible en el portal» (sin
  `logistica.documentos.aprobar`, «Sí/No») y quién lo subió y revisó. Aprobar y Rechazar (con motivo), si hay algo que revisar. Sin archivo
  no abre.
- **«Qué falta» al costado** desde 56 rem; **más angosto o al 200 %**, una columna y la barra «Mover» (`flujos.mover`) que lo enfoca.
- **«Qué falta»** (en un ítem, el renglón «Paso»), de alto fijo: **«Ahora: ● <fase> · hace N días»** (la fecha en `title`) y **un renglón
  por destino** (salidas de la actual; sin fase, las iniciales): «<actual> → <destino>», la descripción de la fase (o «Pasa a «X».»),
  «Listo» o «Faltan 2: BL, Factura +N» y **un botón**: «Pasar a X» («Marcar como X» si es la final; sin `flujos.mover`, no está) o «Ver qué
  falta (N)». Si sobra lugar, **el camino que sigue** (puntos, no se toca). En la final sin salidas, «Ya llegó al final del flujo.». Releer
  no cambia alto ni orden. **Sin red**, apagado.
- **«Ver qué falta»** (`?panel=que-falta&destino=<id>`; en un ítem, `?dialogo=`): un requisito por línea, **dicho con texto** (cumplido o
  falta, obligatorio u opcional), y **una acción por falta** (glosario «Acción del requisito»), las demás en su «⋯». Sin permiso: «Pedirlo»
  (`agenda.tareas.asignar`) o a quién pedírselo. Todo listo: «Mover a «X»». **En un drawer**, lo que sale dice «Abrir la unidad».
- **«Pedírselo a alguien»** (`?pedir=requisito&falta=<id>`): crea una tarea que nombra la falta; quién puede, en radios (más de 20, buscar
  desde 3 letras).
- **«Mover»** (`?panel=mover`, el mismo modal): nota (obligatoria si la fase o la salida la piden) y el botón de la salida, apagado con su
  motivo; `Ctrl/Cmd+Enter` envía. Cerrar con una nota escrita pregunta.
- **«La ganamos»** (`?ganada=si`, desde la ficha o la subasta sin resolver): sólo destinos fuera de la subasta; mover la anota ganada.
- **Conflicto:** quién y cuándo, «No se movió nada.», «Ver cómo quedó» y «Recargar» (conserva la nota). Una unidad **fuera de regla** lo
  dice arriba. Tope de 12 destinos.
- **Hueco «Transporte»:** **«Dónde viaja»** primero; con embarque, **«Editar el embarque»** (sin `logistica.transporte.editar`, «Ver el
  embarque»), con a cuántos vehículos alcanza. **«Elegir o crear»** (`?transporte=donde-viaja`): contenedor (si el flujo los usa) o
  embarque del origen; 10 primeros, buscar desde 3 o «Nuevo»; si ya va en otro, «Moverlo». **Sin embarque**, ruta y fechas son del
  vehículo. El selector ofrece la oferta del flujo (vacía = lo activo del origen) y siempre lo guardado, rotulado «(de otro origen)»,
  «(tapado)», «(inactiva)» o «(fuera de la oferta)»: nunca se vacía.
- **Notas e historial**: notas ≤ 2.000; la de un cambio de fase no se edita; «Editar», sólo la propia; **no hay «Borrar»**. De a 20 hasta
  500 con «Ir a una fecha». En la página el Historial filtra por fase y quién; en un drawer, sin filtros.
- **Lote** — con `flujos.mover`, casillas en la lista de una fase (hasta 200; «Sin fase» no; sobreviven a «Siguiente»). «Mover a…» abre
  `?panel=lote` (`destino`, `contenedor`, `embarque`): cuántas pueden, «Mover los N que pueden» y el resultado con «Reintentar los N».
  `?contenedor=` o `?embarque=` cargan sus unidades de una misma fase y dicen cuántas quedan fuera.
- **Hoy** (`/logistica`): arriba **la Cadena**, una **franja de 3 rem de alto** (rótulo chico en gris, sin título grande) de **pastillas de la fase** (glosario;
  una línea: nombre con elipsis, cifra acotada del tamaño del texto y, por demorados y trabados, un reloj o un candado con su número y color; el texto
  entero en `title` y en el nombre accesible), unidas por flechas finas; «Sin fase» (con vehículos) primero y las jubiladas con vehículos al final,
  atenuadas. Se desplaza con la rueda, el dedo, ‹ › (sólo si hay más) o el teclado (un Tab entra, ← → recorren, Enter abre); al entrar, a la
  vista la primera con vehículos. El error («Reintentar») y «sin fases» («Configurar el flujo») miden lo mismo y no tocan la bandeja. En el
  Live, sólo la cadena sin enlaces. En 1366 × 768 la cabecera del primer grupo de la bandeja se ve sin desplazar, por encima de la mitad. **Dónde está** (`?q=`), junto al título: hasta 10 del origen; con dos orígenes o más, `?en=todos`.
- **Bandeja del día** (debajo; su título es el más grande de la página): un grupo por pendiente (demorados, trabados, documentos por aprobar y por vencer, llegadas, salidas y
  subastas sin resolver), por urgencia, en dos columnas desde 64 rem: ícono, el número acotado en una pastilla del color de su urgencia y
  «Ver todos ›»; 5 filas de alto fijo (portada o, sin foto o si no carga, ícono; título, qué pasa en una línea con la fecha en `title`, y su botón con verbo y
  permiso: principal sólo en demorados y trabados; en subastas, «Resolver» abre «La ganamos» y «No la ganamos»). La fila, menos el botón,
  abre la unidad. Sin conexión, botones apagados y lo dice. Vacía, «Nada pendiente hoy» con el alto de un grupo; cada grupo falla solo, con
  su alto; uno vacío o sin permiso no se dibuja. **`/logistica/bandeja/[grupo]`:** de a 20.
- **Listas de `/logistica/*`** (una fase, de a 50): por cursor, sin total ni «Anterior»; si la base paró de recorrer, «Seguir buscando».
- **`/logistica/gastos`** (`logistica.ver` y `logistica.gastos.ver` o `logistica.pagos.ver`): `?ver=gastos|pagos`; filtros categoría, «Sin
  confirmar» y fecha; **ninguna suma**. La fila abre la unidad (`?vehiculo=`) sin perder filtros.
- **`/logistica/embarques`**: `?grupo=embarques|contenedores` (según el flujo), también los vacíos; tarjetas o tabla (`embarques.vista`).
  **La página de un embarque** (`/logistica/embarques/<id>`): una sección por contenedor y «Sueltos». **El drawer de un contenedor** (`?contenedor=<id>`): «Mover el contenedor» abre el lote; lo del embarque cambia para todos sus
  vehículos.
- **`/logistica/aduana`** (`logistica.ver` lee, `logistica.aduana.gestionar` escribe): declaraciones del origen y las «Sin vehículos»;
  filtros `canal`, `pagada`, `q`; tributos pagados o de cuántos faltan («y de unidades que no ves»); vencimiento en texto (hasta 7
  días; una pagada no alarma). El hueco «Aduana»: la vigente, canal, vencimiento y tributos con «Ir a Gastos».
- **El drawer de una declaración** (`?declaracion=<id>`, sin montos), de arriba abajo: «Declaración N.º <número>» con su estado en texto
  (canal, pagada o lo que falta, vencimiento), «El trámite de aduana de estos vehículos.» y el «⋯» (Editar, Asignar o Cambiar canal,
  Nota) arriba a la derecha; los datos opcionales sólo si están llenos. Después «Vehículos (N)»: cada fila con miniatura, título, VIN y
  lote, fase, dónde viaja y «Quitar»; «y otros que no puedes ver». «Agregar vehículos» va en la cabecera de esa sección. Con canal no hay
  «Quitar» ni «Agregar»: «Con canal asignado, los vehículos ya no cambian.»; sin permiso, también se dice por qué.
- **Agregar vehículos** (`?panel=agregar-vehiculos`: un paso del mismo drawer, que sigue mostrando la declaración): buscador (título,
  VIN o lote; 300 ms) y la lista a la vista sin escribir, con «Sólo sin declaración» puesto; sin buscar salen los de fases con aduana,
  los más recientes en su fase primero, y al buscar, todos los del origen. Cada fila es una opción (`role="listbox"` con
  `aria-multiselectable`): clic o Espacio marca, ↑↓ mueve; miniatura, título, VIN y lote, fase; «En la declaración N.º X» o «Ya está»
  la apagan. Arriba «N elegidos» y «Quitar todos»; lo elegido sobrevive a la búsqueda. Pie: «Agregar N vehículos» (apagado con su motivo si
  no hay ninguno o pasan de 200) y «Cancelar». Al agregar vuelve a la declaración con los nuevos resaltados y «Se agregaron N» con
  «Deshacer». Cerrar con algo elegido pregunta. Páginas de 20 con «Ver más»; sin total.
  Sin resultados: «No hay vehículos con «…»» y «Ver también los que ya tienen declaración»; «No se pudo cargar» con «Reintentar» (lo
  elegido se queda); sin conexión, apagado y lo dice; un conflicto de versión ofrece «Recargar» y conserva lo elegido.
- **Escribir:** una declaración (número único), hasta 200 vehículos, siempre la composición entera en un envío. «Quitar» y «Agregar»
  guardan en el momento y se pueden deshacer. «Asignar canal» (`?panel=canal`) pide un vehículo, fija la composición y no se quita.
  **Prorratear** (`?panel=prorratear`): categorías comunes a todas las unidades; lo de cada una y la suma antes de confirmar; hasta 200.
- **Estados de la página de la unidad:** un hueco sin permiso no aparece; uno que falla, sólo él. Topes: documentos 50, notas e historial
  500, gastos y pagos 50 con «Ver todos en Gastos».
  - **Dinero:** un **modal corto** (`?panel=gasto&gasto=<id|nuevo>`, `?panel=pago&pago=<id|nuevo>`): lo esencial arriba, «Más datos» a la
    vista. Sin categorías activas, «Cargar categorías» o a quién pedírselo. Un pago confirmado, sólo lectura
    con «Anular pago»; el anulado sale de la lista. Filas con **sólo su «⋯»**.
  - **Margen:** la cifra de la base (nula, «Sin venta registrada», nunca 0) y `?panel=desglose-del-margen`.

### Tablero: estados propios

- **`/tablero`** (`tablero.metricas.ver`; sin él, tampoco en el menú): `?periodo=mes|mes-anterior|90d` (desconocido, «Este mes»). Cada
  widget falla solo; uno sin permiso no se muestra ni se ofrece. Cifras, gráficas y margen: ficha de `tablero`. **Gráficas:** leyenda en
  texto, «Ver como tabla» (`?panel=tabla&grafica=<widget>`), topes dichos (10 orígenes, 20 personas).
- **«Margen del mes»** (`logistica.margen.ver`; sólo esos orígenes): dice cuántos vehículos entran y cuántos no tienen venta. **«Cola de la
  web»** (`web.cola.gestionar`): turnos, tasa de contacto (sin los directos), mediana hasta «Contacté», cuenta por estado y por persona.
- **«Personalizar»** (`?panel=personalizar`, conserva el período): mostrar y ordenar cada widget; guarda al cambiar; «Restablecer».

### Cotización: niveles de acceso y quién crea y quién ve (estados propios)

`/configuracion/roles?bloque=cotizaciones` desplaza hasta el bloque «Cotizaciones» de la matriz. **Un nivel retirado se deshace**; el motivo
de por qué no se elimina viene de la base.

- **Quién entra:** quien ve la matriz (`equipo.roles.ver` o `gestionar`); con sólo `ver`, sin «+ Nuevo nivel» ni «⋯».
- **Niveles de acceso:** «Todos» (fijo) y dos filas por nivel (`Ver el nivel «X»`, `Editar el nivel «X»`, celdas por origen); el «⋯»
  (Renombrar · Retirar/Restaurar · Eliminar) en la primera. «Costos» se renombra y retira, no se elimina. Tope 10 (con «Todos» y los
  retirados). Eliminar con uso, apagado; nuevo y renombrar, hasta 40 sin repetir. Si los niveles no cargan, la matriz se usa igual.

#### Quién crea y quién ve

Un modal (`?panel=quien-crea-y-quien-ve`, `?origen=<id>`) desde «Ver quién crea y quién ve», bajo el título del bloque: por rol, si crea y
cuáles ve (`cotizaciones.crear`, `.ver`, `.privadas.ver`). Cada cambio guarda solo, con las versiones de rol de la matriz.

- **Lugar:** «Todos los orígenes» y cada origen (con dos o más, o si un rol tiene uno de los tres permisos en uno suelto); lo que ya da
  «Todos los orígenes» queda apagado con su motivo.
- **El cuadro:** Rol | Crea (interruptor) | Ve (`<select>`: «No ve» · «Sólo las suyas» · «Todas menos las privadas» · «Todas, también las
  privadas»). No se da lo que quien mira no tiene. Una elección que guarda sólo una parte lo dice con «Recargar».

### Cotización: privada (estados propios)

La ven sólo quien la creó y quien puede ver las privadas de su origen (`docs/COTIZADOR.md` › «Cotizaciones privadas»); la marca la ofrece
sólo a quien la creó.

- **Al guardar una nueva:** el interruptor «Privada» de los pasos (`?privada=si`); sale de la URL al guardar y «Cotizar otra» nace pública.
- **En una guardada:** su «⋯» y el del listado ofrecen «Hacer privada» / «Hacer pública» (con «Ver como», decide la persona real); apagada
  en una final, en la aprobada de su vehículo o con algo sin guardar.
- **La insignia** «Privada» con candado, en tabla, tarjeta, grupo, resumen y cabecera. **Aprobarla** (`?panel=aprobar-privada`) o marcarla
  final avisa antes que deja de ser privada; «Deshacer» no la vuelve privada.
- **Sin permiso:** la ajena no existe en ninguna lista ni búsqueda; su URL, «ya no está disponible».

### Cotización: comentarios (estados propios)

La sección «Comentarios» bajo la hoja de una guardada.

- **Comentar y responder:** lo más nuevo primero, `Ctrl/Cmd+Enter`, hasta 4.000; «Responder», sólo en una raíz.
- **Editar y borrar:** «Editar» lo propio y vivo. «Borrar» lo propio o, con `cotizaciones.moderar`, lo ajeno
  (`?panel=borrar-comentario&comentario=<id>`); en una raíz, sus respuestas quedan bajo «Comentario eliminado.».
- **Cuántos:** de a 20 raíces con sus primeras 20 respuestas, hasta 500 con «Ir a una fecha». Lo ajeno aparece al recargar.
- **Adjuntos:** quien puede guardar la cotización (PDF, imágenes o Word, ≤ 25 MB, hasta 20); un fallo, «Reintentar» y «Descartar».
  «Quitar»: quien lo subió y aún puede adjuntar, o quien modera.
- **Favorita, reportar y moderar** (el «⋯» de la cabecera): «Favorita» (privada); «Reportar…» (motivo ≤ 500; el propio se cambia o se
  retira); quien modera (`cotizaciones.moderar` y, en una final, `cotizaciones.final.gestionar`) invalida, descarta los reportes o
  reactiva. «Inválida» la ven todos; «Reportada», sólo quien modera. Una inválida no ancla al vehículo;
  invalidar y reactivar descartan lo no guardado de la hoja.

### Barra de la fórmula (estados propios)

Planilla, Hoja y Tarjeta de la página del origen comparten una barra arriba (`docs/GLOSARIO.md`); el editor va debajo, a todo el ancho.

- **A la izquierda:** «Fórmula: <nombre> (activa) ▾» y el estado (**Cambios sin guardar**, **Borrador**, **Publicada vN**; lo no guardado
  manda); en la Planilla, ⓘ «Información de la fórmula». **A la derecha:** «Versiones» (`?panel=versiones`, en la Planilla, con revertir;
  desde Hoja y Tarjeta lleva ahí), «Tablas» y las del editor (`<AccionesEnLaBarra>`).
- **Estados propios:** sin fórmulas, «Empezar la fórmula» (en blanco o copiando otra); una archivada, sin editor, con «Copiar» e «Ir a la
  fórmula de trabajo»; una `?formula=` ajena avisa y muestra la de trabajo.

### Cotización: fórmulas del origen (estados propios)

Configuración › Orígenes › un origen › Planilla, Hoja o Tarjeta (`cotizaciones.configurar` en el origen); la activa es la que se cotiza.

Lista, paneles y lo que hace cada uno: ficha de `cotizaciones/areas/formulas-del-origen`. Lo que se ve:

- **La lista:** hasta 50; en el tope, «Nueva fórmula» apagada. **«Archivadas»**: de a 20 hasta 500.
- **El «⋯»:** Renombrar · Copiar · Activar… · Eliminar (nunca estuvo activa) o Archivar (lo estuvo). La activa no ofrece «Activar…» y dice
  por qué no se archiva; sin planilla guardada o sin tarjeta, «Activar…» apagada. Una archivada sólo se renombra o se copia.
- **Nueva fórmula:** en blanco o copia de este origen o de otro que configure (su publicada o, sin ella, su borrador), «<nombre> (copia)».
  Sin tipo de cambio, «Abrir Monedas». Lo que cambió al copiar va marcado en su fila hasta «Ocultar».
- **Activar…:** qué se publica, cuál deja de cotizarse y la nota obligatoria, que ir al lugar de un rechazo no pierde.

### Cotización: fórmula (estados propios)

Configuración › Orígenes › un origen › Planilla (`/configuracion/origenes/<id>/planilla?formula=<fórmula>`): ver, publicar, revertir,
descartar y editar una fórmula del origen; `?fila=<nodo>` elige esa fila al abrir y se borra. Qué toma cada columna, referencias A1, filas,
bandas, decimales y unidad de ejemplo: `docs/COTIZADOR.md`.

- **Quién entra:** `cotizaciones.configurar` en ese origen, aunque no tenga los niveles, también inactivo.
- **Información de la fórmula** (`?panel=info-formula`, el ⓘ): Publicada (o que sin ella no se cotiza), Borrador (autor, nota, versión
  de partida, si quedó atrasado; «Descartar el borrador…») y lo que cambió al copiar; nada se edita ahí; el ⓘ se marca si algo lo pide.
- **Versiones** (drawer de la barra; en la puesta en marcha, bajo la publicada): de a 20 hasta 500, con «Ir a la versión».
- **Publicar** (`?panel=publicar-formula`; con el borrador al día y guardado): nota obligatoria (≤ 2.000) que un conflicto conserva.
  **Revertir** (`?panel=revertir-formula&version=<id>`, en cada archivada si hay publicada): publica una copia de la N con su diseño y el
  borrador queda atrasado. **Descartar** (`?panel=descartar-borrador`): sin deshacer; sin respuesta, «No sabemos si se descartó» (sin
  reintentar solo).
- **Planilla** (la única forma de editar; sobre el borrador o la publicada): en la barra, «Guardar el borrador» con su estado y el «⋯»
  («Nueva banda…», «Total y tipos de cambio…», «Unidad de ejemplo: volver a ceros»).
- **Barra de fórmula** (fija, dos filas): la celda, `fx ▾`, «Operaciones», «¿Cómo se escribe?», «Totales», «Tarjeta» y «?»; debajo, el
  texto, el **resultado al lado** (`aria-live`, unidad de ejemplo, nunca una cifra vieja), «Aplicar» y «Descartar»; un renglón reservado:
  «De dónde sale: …» o, escribiendo, la firma de la función.
- **Cuadrícula** (`role="grid"`, en el orden de cálculo): «#» (arrastrarlo mueve), «A · concepto», «B · %», «C · valor» y «Ejemplo»; cada
  tramo de banda con su cabecera y su «⋯». Hasta 500 filas, con «Buscar fila». En el celular y al 200 % se desplaza en su marco.
- **Al costado** (`?costado=totales|tarjeta`, uno a la vez; no modal desde 1024 px, si no drawer): «Totales» (dólares y moneda local,
  base imponible y lo aparte) y «Tarjeta de la cotización» con la unidad de ejemplo.
- **Teclado, como en Excel:** Enter o Tab aplican, Esc descarta, Alt+↑/↓ mueven la fila. Con «=», clic en otra celda inserta su
  referencia (Shift+clic, un rango). En el celular, «Elegir celda» cierra el teclado y espera un toque en B o C.
- **Errores al escribir:** bajo la barra (`role="alert"`, la edición sigue); una fila de abajo ofrece «Mover esta fila debajo de la N»;
  pisar un ⚙ pide «Pisar el valor». Con texto sin aplicar, todo espera. En Live, C y Ejemplo pasan por `<Monto>`.
- **Filas** (el «⋯» de la fila o clic derecho): insertar, duplicar, mover, tipo de celda, decimales, banda y «Eliminar» (con «Deshacer»);
  lo que no se puede, con su motivo. «Se cotiza en par» sólo con dos opciones; «Se ve así: …» de alto reservado.
- **Guardar el borrador:** espera con texto sin aplicar, si no valida o sin cambios. Conflicto: «Recargar» (pierde lo no guardado). Lo
  que la hoja no muestra se avisa y se guarda igual.
- **Bandas:** «Nueva banda…» (`?panel=nueva-banda`) y, en su cabecera, «Renombrar, color, plazo y tipo de cambio…»
  (`?panel=banda&banda=<id>`; «+ Nuevo color», `?color=nuevo`) y «Quitar banda». Un rechazo va a la cabecera de su banda. «Total y tipos
  de cambio» (`?panel=total-y-tipos-de-cambio`): el del total, la fila del total y el de cada bucket.

### Cotización: tarjeta (estados propios)

Configuración › Orígenes › un origen › Tarjeta (`/configuracion/origenes/<id>/tarjeta?formula=<fórmula>`; `?lugar=` elige ese lugar al abrir
y se borra): el editor del **borrador** de la tarjeta como un Excel; lo publica con nota y lo descarta. De dónde nace, la referencia, las
operaciones y sus topes: `docs/COTIZADOR.md`.

- **Quién y origen:** como la fórmula. Sin fórmula publicada no hay editor, sólo «Ir a la fórmula».
- **En la barra de la fórmula:** «Guardar borrador» (Ctrl/Cmd+S), «Publicar…» (los motivos de lo apagado, bajo el lienzo), el «⋯» con
  «Descartar borrador…» y el ⓘ «Información de la tarjeta» (`?panel=info-tarjeta`).
- **Avisos:** lo dicho al abrir (nada se guarda solo), «Con esto no se podría publicar: <motivo>» (no apaga guardar), el logo que no se
  dibujó y el elegido que ya no existe («Ir a la celda»). **La barra del lienzo** (`role="toolbar"`): lo apagado no pierde el foco y dice
  por qué en un renglón reservado.
- **El lienzo** (`role="grid"`, un solo `tabindex=0`): el dibujo del PDF; cada celda se nombra por lo que muestra, sin montos. Se elige y
  se escribe como en una hoja de cálculo («n de 300»), salvo un dato, el logo o un texto con datos, que abren su campo en el panel. Atajos
  con Alt (⌥), en «?» › «Editor de la tarjeta»; deshacer hasta 100 pasos.
  - **Anchos y orden:** el borde de la cabecera se arrastra o ←/→; el asa de fila se arrastra o Espacio la toma y la suelta (Esc cancela),
    con anuncios. Una fila de una combinación vertical no se mueve. **Menú contextual** (clic derecho o Shift+F10): lo de la barra.
- **El panel** (`?panel=columnas|celda`): al costado, no modal, sigue a lo elegido. Con algo a medio armar, cerrar pregunta.
  - **«Columnas»:** anchos (hasta 1.600 px en total) y el tamaño (hasta 24 KiB).
  - **Celda o rango:** «B4 · Texto» y su muestra (alto fijo); «Contenido» (Texto | Dato | Logo | Foto del asesor | Vacío), sólo lo de la
    elegida («Insertar dato» pone una pastilla); «Cuál dato» (Uno | El primero con valor | Según condiciones), «Cuál logo» (miniaturas; la oscura sin archivo, apagada), «Color» (avisa si no se lee, nunca frena), «Formato» y
    «Bordes». Con contenidos distintos, «Varias» y ninguna marcada. **Una fila:** «Fila 3», su muestra, «Alto» y «Ocultar la fila» (Nunca
    | Si no aplica | Si no aplica o vale 0 | Según condiciones).
  - **Listas y condiciones:** cada dato o rama con su «⋯»; cada condición, una frase. A medio armar, el motivo bajo su campo y la celda no
    cambia.
- **Ocultas con esta referencia (N)** (bajo el lienzo): cada fila no dibujada con por qué y «Seleccionar la fila». Sin cotizaciones del
  origen que veas, sólo «Cifras de ejemplo».
- **Menos de 1.024 px:** el aviso y la tarjeta en sólo lectura; el código del editor no se pide.
- **Guardar borrador:** apagado sin cambios, con la forma rechazada, más de 24 KiB o un conflicto. Guardar conserva selección e historial;
  «Recargar», publicar o descartar, no. **Conflicto (PT409):** «Ver cómo quedó» (otra pestaña) y «Recargar» (descarta).
- **Publicar** (`?panel=publicar-tarjeta`) y **Descartar** (`?panel=descartar-plantilla`): como los de la fórmula; un rechazo con lugar
  ofrece «Ir a la celda» («Ir a la fila», «Ir a la columna»).

### Cotización: compartir (estados propios)

«Compartir la cotización» (`PanelDeCompartir`): `?panel=compartir` en el detalle y `?panel=compartir&para=<id>` en la lista, el resumen y
las tarjetas (también las de las fichas, al tocar su imagen). Lo abre quien ve la cotización; lo elegido no va a la URL ni se guarda, salvo
con la tuerca.

- **Forma:** el aviso sobre la caja; la línea del vehículo; el selector, «Vista» (imagen, texto o PDF) y su tuerca; **el área**, la misma
  caja en las tres; al pie, **un solo botón** con su motivo debajo, «Actualizar datos del vehículo» a su izquierda y el «+» a su derecha.
- **Abre en la vista por defecto** con la plantilla de arte por defecto de quien comparte en ese origen o, sin ella, «Tarjeta de la
  cotización»; sin red, un PDF abre en la imagen y lo avisa. La tuerca la cambia y la guarda. **Actualizar datos del vehículo:** dice
  cuándo fue la última, confirma en un popover y avisa lo que trajo.
- **El selector:** las plantillas de arte del origen (hasta 20, «Ver más en Artes»), «Tarjeta de la cotización», «Fotos del vehículo» y
  «Crear una nueva» (con permiso); en el PDF, las de PDF y «PDF de la cotización». Imagen o PDF que fallan o pasan 10 s: «Reintentar» y
  «Usar la tarjeta» («Usar el PDF de la cotización»).
- **Texto:** el texto base del origen con la firma, editable para este envío; «Volver al texto base» y «Reescribir» con el asistente de IA
  (un error deja el texto). **El botón:** «Compartir» (copiar, descargar y «Compartir con…» si el navegador comparte archivos), «Copiar
  texto» o «Descargar PDF».
- **Avisos, de a uno** y en este orden: inválida o con reportes, subasta pasada, vencida, faltan datos a la plantilla; con «Compartir
  igual», nunca apagan el botón. **Sin acceso** (no existe, papelera, no se ve): «No tienes acceso a esta cotización.» con «Cerrar».
- **Cotizar encima** (el «+»): crea la versión nueva (de un par, este lado) y la abre, o abre la que ya hay y lo avisa. Apagado (la nueva
  oculta, sin permiso, sin red, cambios sin guardar), su motivo en el `title` y el renglón. No va en el Live.
- **Desde el vehículo** (**Compartir el vehículo**, glosario): con la aprobada o, sin ella, la más reciente que se ve. Sin ninguna, abre en
  **«Fotos del vehículo»** («Compartir vehículo»): sin las líneas de la cotización, sin la tarjeta ni plantillas que la piden, el PDF
  apagado («Sin cotización») y sin el «+». Sin fotos ni cotización: «Agregar fotos» (con permiso).
- **Fotos del vehículo:** la foto en grande con su carrusel y casillas numeradas en el orden marcado; «Elegir esta foto» marca la que se ve:
  una va sola; dos o más, en collage (sin las que no cargan). «Fotos (N)» de la línea del vehículo lleva aquí.
- **Modo Live:** imagen y texto sin moneda y el texto no se edita; lo que sale va completo. **Sin red:** PDF, asistente y «Actualizar»
  apagados; lo que está en memoria se copia o comparte.

### Cotización: retocar la tarjeta (estados propios)

«Retocar» en «Vista previa» de una guardada (por `diferido()`): textos y filas ocultas de **esta** tarjeta, sin cifras ni colores; qué se
retoca y cómo se guarda: `docs/COTIZADOR.md`.

- **Quién:** quien la puede guardar (`puede_guardar`); en la hoja nueva no hay. Apagado con la tarjeta por omisión o con cambios sin
  guardar.
- **El modo:** un botón sobre cada celda (el texto abre su campo; lo demás elige la fila) y un ojo por fila («Ocultar la fila «…»»); la
  oculta, atenuada. **El campo** «Texto de la celda» («n de 300»): Enter lo deja, Mayús+Enter salto, Esc cancela.
- **El pie:** «Listo» (apagado con más de 300), «Cancelar» (sin preguntar) y, con retoques guardados, «⋯» › «Volver a la plantilla», que
  confirma en el pie y guarda. Tras «Listo», «Tarjeta retocada.» y el modal redibuja la versión nueva; los retoques que ya no aplican se
  cuentan y se quitan al guardar.
- **Errores:** `PT409` con «Recargar»; sin red, «Reintentar» (lo escrito queda); una regla de la base junto a su celda o fila.

### Cotización: tablas (estados propios)

Configuración › Orígenes › un origen › «Tablas» de la barra de la fórmula: drawer `?panel=tablas` sobre Planilla, Hoja o Tarjeta (paneles en
`&accion=`; una compartida se edita desde cualquier origen que la recibe).

- **Quién entra y origen:** como «Fórmula»; otro origen lleva a su misma pestaña, sin el drawer.
- **Lista:** **«De <Origen>»** (con «Nueva tabla») y **«Compartidas»** (sin ninguna, no se dibuja). Fila: nombre, clave, «Tapada por la de
  <Origen>», versión; «⋯»: «Editar filas», «Columnas», «Desactivar». Tope 100.
- **Abrir una** (`&tabla=<id>`): el editor reemplaza la lista; «Volver a las tablas» no pregunta (el borrador conserva). Compartida o
  tapada: dice a quién le cambia publicar.
- **Nueva tabla** (`?panel=nueva-tabla`): nombre (la clave se deriva y no cambia), «Sólo de <Origen>» | «Compartida con todos los orígenes»
  (la usan los que no tienen una propia con esa clave) y hasta 20 columnas (número | año | texto).
- **Columnas** y **Desactivar** (no se deshace; la clave queda tomada): apagados con filas sin publicar. Clave y tipo de una columna no
  cambian; quitar una borra su valor de cada fila. Si una fórmula la usa, la base nombra cuál.
- **Editor:** de a 100 filas, sin total; tope 2.000. Se aplica al salir o con Enter; lo ilegible queda escrito con su motivo. «Quitar la
  fila» con «Deshacer». El primer error, arriba con «Ir a la celda». **Borrador** en la pestaña del navegador: al volver se recupera, salvo
  que la tabla se haya publicado después, y lo dice.
- **Publicar** (`?panel=publicar-tabla`; ni se abre sin cambios o con una celda marcada): las fórmulas publicadas que la usan pasan a su
  versión siguiente; lo guardado no cambia. Una compartida pide configurar cada origen que la usa.
- **Desde la hoja:** Flujo 2 › «Editar la tabla desde la ayuda»; «Abrir en Tablas» del inspector abre este drawer en esa tabla.

### Cotización: vigencia (estados propios)

Configuración › Orígenes › «Para todos los orígenes» › Vigencia (`?panel=vigencia`): una para todas las cotizaciones, de 1 a 365 días. La
ve `cotizaciones.configurar` en algún origen; la cambia quien la tiene sin origen. Si la lectura falla, «Reintentar», nunca los de fábrica.
Se nota en «Vencida», «vence el», la tarjeta y el PDF de todas, también las guardadas (se calcula al leer).

### Cotización: hoja (estados propios)

Configuración › Orígenes › un origen › Hoja (`/configuracion/origenes/<id>/hoja?formula=<fórmula>`): la hoja en un lienzo donde se elige
cada pieza (sección, celda, ítem, cabecera, tarjetas del total y del vehículo) y se edita en el inspector, un drawer.

- **Quién entra:** como «Fórmula». Abre el borrador o la publicada; sin diseño lo dice (aquí no se crea).
- **El lienzo:** cifras de prueba y el diseño en edición, visto por quien lo ve todo, `inert`; cada pieza, «Elegir «X»»; con un drawer se
  ajusta al ancho que deja. **La barra:** «Vista: Laptop ▾» (Celular, Laptop, Grande, Texto al 200 %, `?vista=`; sin él, la de la ventana:
  Laptop desde 1.024 px; Laptop y Grande siguen la letra del navegador), «Sin lugar en la hoja (N)» y los avisos. Debajo, «+ Sección
  principal» y «+ Sección avanzada».
- **Elegir:** `?pieza=`. La elegida lleva, fuera, su «⋯» («Mover a la sección anterior/siguiente», «Quitar»), un «+» debajo y bordes de
  ancho y alto; «Avanzado», sin «⋯». La que no sigue a su sección, una flecha con `title` («Va arriba», «Va abajo»).
- **Mover:** arrastrar a un lugar libre de su sección o de otra; nada se corre, la marca dice qué pasaría y donde no entra no se mueve. Una
  sección avanzada se intercambia con otra de su lista. Alt+flechas mueve, Alt+Shift+flechas cambia ancho y alto; cada movida se anuncia y
  la que no se hace dice por qué. **El total** y **el vehículo** no van a una sección avanzada ni con nivel.
- **Lugar:** 12 columnas, alto hasta 4 filas; desde 64 rem de hoja cada pieza se ve en su lugar y tamaño guardados, mida lo que mida su
  sección (en una celda angosta baja la letra del valor). Crecer nunca empuja ni achica a otra (lo que no entra, apagado con su motivo). En
  la vista que apila no se mueve nada. «Avanzado» sólo tiene «Fila»; una sección avanzada va a todo el ancho.
- **Sumar:** el «+» de cada sección ofrece lo que cabe, al primer lugar libre; tope 40 piezas. **Quitar:** en el acto, con «Deshacer».
- **Inspector:** al costado, no modal (bajo 40 rem, a lo ancho); elegir lo abre, cerrar suelta la pieza; con el rótulo a medio escribir,
  pregunta. Sección (título, Principal | Avanzado, en una principal «Piezas, por defecto: Arriba | Abajo», quién ve y edita), celda (rótulo
  y formato editan la fila de la fórmula; niveles; **«Ayuda»**: hasta 8 bloques Título, Texto, Enlaces o Tabla, 3 tablas, cada uno con «En
  el Modo Live»), atajos, interruptor, cabecera (modos de tipo de cambio y «Ver total en moneda local»), tarjetas del total (qué nodos y qué
  «aparte») y del vehículo, una vez cada una. Variante y subtotal no cambian de fila. En «Aspecto», toda pieza de una sección principal
  lleva «Va: Como la sección | Arriba | Abajo».
- **En el Modo Live (un bloque de la ayuda):** «Se ve en el Live» en título, texto o enlaces; en una tabla, «Columnas que se ven» (todas
  apagadas, no se dibuja), «Título en el Live» y «Filas que se ven», de alto fijo (más de 50, búsqueda y páginas; tope 500 ocultas; con más
  de 2.000 no se eligen).
- **Niveles:** elegir quién ve alinea quién edita; lo que no admite nivel (el total, lo aparte), apagado con motivo; un retirado en uso,
  «(retirado)». Con `equipo.roles.gestionar`, «+ Nuevo nivel». Un rechazo de la base marca la pieza.
- **Aspecto:** escalas y color del catálogo («+ Nuevo color», `?color=nuevo`); el valor por defecto no se escribe; un color fuera del
  catálogo, publicar lo rechaza. La celda: «Color: Como su grupo (<color>)», con su muestra; elegir «Como su grupo» quita el dato.
- **Sin lugar en la hoja (N):** su drawer (`?panel=sin-lugar`); «Agregar» suma la fila (o la tarjeta del vehículo) y la elige. **Avisos**
  (no frenan guardar): `?panel=avisos-del-diseno`, lo deducible restando sin un nivel y «Revisa el diseño: <regla>», con «Ir a la pieza».
- **Guardar el borrador:** `PT409` pierde lo no guardado. **Publicar…** (`?panel=publicar-formula`) apagado con cambios sin guardar. Bajo
  1.024 px, sin editor: la hoja a 412 px en sólo lectura.

### Cotización: colores (estados propios)

Configuración › Orígenes › «Para todos los orígenes» › Colores (`?panel=colores`, paneles `tono`): el catálogo de **toda la empresa** que
nombran los grupos de una fórmula y el diseño; **guarda al instante** (fuera del borrador). Lo cambia `cotizaciones.configurar` en algún
origen; lo lee cualquiera con sesión.

- **Lista:** hasta 48 por nombre; la tarjeta, 6 y «y N más». La clave no cambia.
- **Nuevo, editar, eliminar** (`?panel=nuevo-tono`, `editar-tono&tono=`, `eliminar-tono&tono=`): nombre ≤ 40 y único; `#rrggbb`; avisa bajo
  4,5:1 sin frenar. Eliminar no se deshace y la base dice qué fórmula lo usa.

### Artes (estados propios)

- **Permisos:** sin `cotizaciones.ver` en ningún origen, Artes no abre. Una de la empresa sin `artes.empresa.gestionar`: «Abrir» y
  «Duplicar»; lo demás, apagado con motivo.
- **Reglas:** no se hace de la empresa una que usa imágenes personales; nombre ≤ 80; PNG, WebP, JPG o SVG ≤ 10 MB (reducido ≤ 5 MB). Una
  imagen en uso no se quita. Hacer de la empresa o privada una propia y la por defecto, con «Deshacer»; hacer privada la ajena y eliminar
  confirman. «Ver más» hasta las 500 más recientes.
- **Editor de artes:** bajo 1024 px no abre; en el Modo Live, «Oculto en Modo Live». **Sólo lectura** (de otra persona, o de la empresa sin
  la clave): capas e inspector apagados, con «Duplicar para editar» (copia propia y privada); PDF, PNG y «Nueva plantilla…» sí; «Vaciar»,
  «Reemplazar» y «Eliminar» apagadas con su motivo (también sin conexión, las dos últimas).
- **Guardado y borrador:** el estado en su renglón; sin red sale al volver; `PT409` encima del lienzo y lo propio queda en el borrador. Un
  borrador sobre otra versión ofrece «Recuperarlos» o «Descartar».
- **Topes:** 300 elementos por página, 20 páginas, 512 KB por plantilla, 500 líneas por página del PDF, un PDF a la vez.
- **Datos:** un dato desconocido (`{x}`) no deja guardar; la línea con un dato vacío se quita; `{lote}` en un origen manual se quita y avisa;
  una imagen que no carga se marca y exportar dice cuántas faltaron. Un texto que no entra crece hacia abajo: nunca se achica ni se corta.
- **Vehículo de ejemplo:** de los del origen que quien mira ve (sin `vehiculos.ver`, datos de ejemplo), con su «Cotización» y su «Lead»; se
  recuerda en el navegador por plantilla. Encima del lienzo, lo que le falta (hasta 5). Con el Live y los clientes apagados, sin el lead.
- **Textos:** el texto base lo cambia `cotizaciones.configurar` en el origen; el mensaje, quien configura Leads; sin permiso, en lectura.
  Un vehículo con menos de 5 fotos: la que falta se esconde y el aviso la nombra («la foto 5»).

### Leads: listado (estados propios)

- **Entrar:** `leads.ver`. «Propios», la cartera; «todos», todo, con teléfono enmascarado y «Solo la cartera» en lo privado ajeno. Limbo y
  papelera no aparecen.
- **Columnas:** nombre y número («N.º» con `leads.numero_global.ver`; si no, «Tu n.º»), teléfono, tipo, origen, «Último seguimiento»
  (privado ajeno, sólo cuándo), «Recordatorio» (el próximo de quien mira) y los campos «en la tabla». Son texto que abre, nunca botón:
  crear es del «⋯»; guardar desde ahí relee la página con filtros, cursor y foco.
- **Tarjetas** (`?vista=tarjetas`): una por renglón, mismo alto con y sin datos, en dos partes (apiladas bajo 42 rem y al 200 %), el «⋯»
  sobrepuesto arriba a la derecha. **Izquierda**, en orden (lo que falta no deja hueco: lo de abajo sube): punto azul si no se abrió, el
  **nombre** (lo más grande de la izquierda, enlace a la ficha; «…» y `title`; al 200 %, dos líneas), favorito y tipo (bajo 28 rem, en la
  línea del teléfono); el teléfono; «Último: hace N días · tipo · título», que abre los seguimientos de la ficha (privado ajeno: sólo
  cuándo); de alto fijo, la **pista de etapas** de su abierta (la del embudo por defecto o la más reciente): embudo (desde 28 rem), puntos,
  etapa y «+N embudos ▸» (`?panel=embudos-del-lead&para=<id>`: el bloque «Oportunidades» en un modal; «Nueva», «Editar» y perder van a la
  ficha); se mueve arrastrando el punto, con ←/→ y Enter (Esc cancela) o, bajo 36 rem, «Mover a…», con «Deshacer»; una perdida pide el
  motivo (`?panel=mover-oportunidad`); sin cartera o `leads.editar`, sólo lectura con el motivo en `title`; sin abierta, «Sin oportunidad abierta» y «+ Oportunidad».
  Al pie, chico y en gris: N.º, dueño («Yo»), etiquetas (2 y «+N»), «Último visto»/«Visto», «Cambiar tipo» (guarda al elegir, con «Deshacer»; con `PT409`
  o sin red vuelve al anterior y avisa) y tachar. **Derecha**, de ancho fijo, al ras y de fondo según la urgencia (14 días o más, o nunca; 7
  a 13; menos): en grande (lo más grande de la tarjeta) «Nunca contactado», «Hoy», «Ayer» o «Hace N días»; «sin seguimientos» o el tipo del último; las
  oportunidades abiertas («9+») o «Sin oportunidad»; abajo, a lo ancho, **«+ Nuevo seguimiento»** («+ Primer contacto» sin seguimientos;
  `?panel=anotar-seguimiento&para=<id>`; cartera y `leads.editar`; sin permiso, por qué). Los campos «en la tabla» y el recordatorio, sólo
  en la tabla.

- **Búsqueda:** nombre o número (`#124`), nunca teléfono; sobre un campo «solo la cartera», quien ve «todos» busca sólo en sus leads. Una
  vista guardada con un campo o etiqueta que ya no existe se aplica sin él y avisa.
- **Tus marcas (privadas):** «Tachados» (ocultar · mostrar · sólo tachados), «Favoritos», «Etiquetas»; no reordenan; una línea cuenta los
  ocultos. **Mientras se busca no se ocultan.**
- **«⋯» del lead** (`accionesDeLead()`, su orden, igual en fila, tarjeta, kanban y ficha): **«Cotizar lead»** primero (la hoja con el
  lead en el primer origen donde cotiza); **«Editar lead»** con la cartera y `leads.editar` (con sólo `leads.telefonos_extra.editar`,
  «Editar teléfonos»); «Enviar a la papelera» (`leads.eliminar`) al final.
- **«Nueva oportunidad…»** muestra antes las del lead (hasta 5) con «Crear igual». **Una abierta por lead y embudo:** con una en el embudo
  por defecto, «Crear igual» apagado y «Abrir esa» principal (también al reabrir o restaurar). En la ficha, los embudos ocupados, apagados.
- **Abrir:** la tarjeta del kanban lleva a `/leads/<id>?seccion=oportunidades`.

### Leads: ficha (estados propios)

- **Entrar:** `leads.ver`. Inexistente, en papelera, en limbo o ajeno **se ven igual**: ni nombre ni número.
- **Por trabajo** (glosario: «Ficha del cliente por trabajo»), si la normal no abre: **sólo lectura**, la franja sin favorito, tachar ni «⋯»,
  la razón debajo, los teléfonos sin enmascarar y «Solo la cartera» en lo privado. Terminado el trabajo: «Este lead ya no está disponible» e
  «Ir a Inicio».
- **La franja,** de alto fijo, dos líneas a la izquierda. Arriba y chico: el tipo en pastilla gris (con su icono, si tiene), el número propio
  («N.º 12», o «N.º 12 · Berta» si lo creó otra persona) y el origen en pastilla con borde (icono y nombre como está guardado); un tipo u
  origen apagado, con «(inactivo)»; lo que no hay o no se ve no se dibuja. Abajo, el nombre (`h1`; largo: elipsis y `title`). A la derecha,
  centrados en el alto: favorito (estrella llena), tachar y «⋯»; las marcas privadas de la lista, con su aviso y «Deshacer», que no cambian el
  nombre. En una columna la línea de arriba puede ocupar dos renglones y el nombre dos líneas; angosta, los botones suben a la derecha. El
  esqueleto mide lo mismo.
- **Etiquetas:** tope 20 por lead; `?panel=etiquetas` las gestiona (eliminar una en uso confirma).
- **Datos:** las notas primero, hasta 6 líneas («Sin notas» y, con la edición, «Agregar notas»); debajo, los datos principales en su orden
  (un campo borrado o apagado no se rellena; el tipo y el origen no se repiten: van en la franja, y Configuración › Leads lo dice). El «País» sale del campo o del teléfono; fuera de la cartera, enmascarados. «Ver más» =
  `?ver=datos`. El ⓘ abre «Información del lead» (`?panel=informacion-del-lead`): dueño, N.º global (si llegó), creado y creado por.
  **Editar** sólo con `leads.editar` y **en la cartera**; un seguimiento nuevo, compartir o transferir no dan conflicto.
- **«Editar lead»** (`?panel=editar-lead`): como «Editar» de vehículos, con el modal de «Nuevo lead» («Editar lead · <nombre>»); también
  apagado con un extra escrito sin agregar. Salir con cambios pregunta en el pie.
- **Quién lo tiene:** nunca correo ni teléfono. «Compartir» y «Transferir» (`?panel=compartir-lead|transferir-lead`) para el dueño o quien
  tiene el permiso en «todos»; nunca sobre quien mira. «Quitar acceso» con «Deshacer»; «Salir de este lead» confirma; el dueño transfiere.
- **Acceso al portal:** un botón principal («Dar acceso», «Compartir acceso» o «Desbloquear»); lo demás en su «⋯».
- **Papelera:** con un vehículo vinculado visible, apagada con «Ir a «Vehículos»»; si uno oculto la frena, la base nombra al lead.
- **Cabecera y vacío de un bloque:** sin el permiso (o fuera de la cartera), sin botón y la cabecera mide igual; si no cabe, baja bajo el
  título. Vacío: una línea con icono y el botón de salida, al alto mínimo de un bloque con contenido.
- **Bloques:** **Vehículos** (`?seccion=vehiculos`): el compacto de «Relacionados (estados propios)», cada fila con miniatura, situación y
  vínculo («Vinculado», «Interesado», «Cotizado»), con «Vincular o marcar» (cartera y `leads.editar`, `?panel=agregar-vehiculo`), «Desvincular» (con la cartera, «Deshacer»; sin ella, `?panel=desvincular&vinculado=`) y
  `?panel=vinculos-anteriores`. **Oportunidades** (cartera): el embudo del lead, con su nombre y la etapa actual arriba y las perdidas atenuadas, que se arrastra con mouse y teclado y, bajo 36 rem, sólo
  con «Mover a»; a una etapa perdida pide el motivo; «Ver en el embudo» = `/leads?vista=embudo&embudo=<id>&lead=<id>`.
- **Buscar en un bloque** (glosario «Búsqueda en un bloque»; Seguimiento, Cotizaciones, Vehículos y Oportunidades): la lupa abre el campo
  en la misma línea, sin cambiar el alto; Esc o «×» cierra y limpia. Sin tildes ni mayúsculas, a 300 ms; con 1 carácter, «Escribe 2 o
  más». Leyendo, la primera vez el esqueleto y luego lo anterior atenuado; vacío, «Nada con «término»» y «Limpiar
  búsqueda» (el foco queda); error, «No se pudo buscar» y «Reintentar». Lo privado ajeno nunca coincide. Más que el tope: Seguimiento, «Ver
  todos» con el término; Cotizaciones (número, título o vehículo), «Ver todas en Cotizaciones» (`/cotizaciones?lead=&q=`); Vehículos
  (título, VIN o lote), «10+» por grupo; Oportunidades (embudo, etapa u oportunidad), de a 20, corrida hasta la primera etapa con algo.
- **Fuera de la cartera:** se ve y no se edita. Cada bloque falla solo.

### Leads: papelera, importar y teléfonos (estados propios)

- **Papelera** (`/leads/papelera`): `leads.eliminar`, `leads.crear` (lo suyo) o `leads.papelera.purgar` (todo). Enviar es todo o nada (hasta
  200). Por lote, **nunca teléfono ni privados**. Restaurar no reabre el portal; un lead cuyo teléfono tomó otro no se restaura. Vehículo
  vinculado, pagos o portal vigente impiden purgar.
- **Importar:** «País» vacío sale del teléfono. **Deshacer importación** (24 h) sólo cuenta, nunca nombra.
- **Teléfonos:** en «Editar lead» o, sin `leads.editar`, el drawer «Teléfonos de <nombre>». Extras: cartera y
  `leads.telefonos_extra.editar` (`?extra=nuevo`: en el modal, su tarjeta; en ficha y drawer, un modal; guardan al momento; hasta el
  máximo de la empresa, 6 de fábrica). Principal: cartera y `leads.editar`; «Cambiar el principal» (`?panel=cambiar-telefono`,
  apagado con algo escrito) deja el actual como extra «Anterior». Se verifican al tipear; con el ajuste «Los teléfonos extra
  cuentan como el principal», uno de otro lead bloquea; sin él, avisa. Pasado el máximo, con `leads.configurar`, «Cambiar el máximo».

### Leads: seguimientos y recordatorios (estados propios)

- **Quién ve qué:** nace privado; «Visible para el cliente» lo abre a quienes ven el lead y al portal. Lo privado ajeno no se insinúa (ni
  conteo ni «último»).
- **Anotar:** cartera y `leads.editar` (sin tipos activos, apagado). **Editar/eliminar** sólo lo propio, con «Deshacer».
- **Bloque:** «+ Seguimiento» anota o agenda. Fila: icono del tipo, título, cuándo a la derecha («hace 3 días», la fecha en `title`) y la
  nota en una línea; un recordatorio, con reloj y «Vencido» o «Vence hoy». «Ver todos» y «Ver tus recordatorios»:
  `?todos=seguimientos|recordatorios` (20 a 500, «Ir a una fecha»). **Recordatorios:** sólo los propios, vencidos primero; nunca
  en el pasado. **La lupa** busca en seguimientos (título, nota o tipo) y recordatorios (título); en «Ver todos», un campo fijo
  («Buscar en los seguimientos», `?q=`) que se limpia al cerrar.

### Totales y topes (`.claude/rules/escala.md`)

- **Leads y vehículos:** sin total: Anterior, Siguiente y «Volver al principio». Relacionados y exportar: `docs/RENDIMIENTO.md`.
- **Embudo:** «37» o «500+»; una columna dibuja hasta 500 y ofrece «Buscar en el embudo» (`?q=`).
- **Ficha del lead:** «Vínculos anteriores» hasta 50; seguimientos hasta 500; oportunidades 3 por etapa.
- **Papeleras:** 5 lotes por página (`?cursor=`), un lote hasta 200 (muestra 20). Sin red, paginar no navega y lo dice.

### Repuestos: listado (estados propios)

- **Estados:** sin «Anterior»; «200+». «Ordenar» va por Estado, también «Abiertos»; «Todos», no. Las vistas («Vista y opciones» › «Qué
  ver») conservan el origen, no los filtros.
- **Origen:** el selector de Logística (los que usan repuestos y se ven, y «Sin vehículo»); debajo, «Configurar el flujo de <origen>»
  (`origenes.gestionar`). En Live no se recuerda.
- **Proyectos:** «Tabla · Tarjetas» en «Vista y opciones» › «Vista» (`repuestos.proyectos_vista`, por persona; tarjetas por defecto; en
  el celular, siempre tarjetas). El orden y los filtros siguen en la URL; «AP más próximo» (orden `ap`) pone primero el AP que vence antes y
  al final los que no tienen (con un origen elegido). Cada proyecto se reconoce a la vista por su **cliente** (el texto mayor, con un punto «no abierto» si nadie lo
  abrió, y su teléfono: completo en su cartera o por trabajo, enmascarado fuera, nada sin acceso; un externo, lo escrito) y su **vehículo**
  (miniatura, título y VIN en `tabular-nums`; un externo, su etiqueta y su VIN escrito). Debajo, la **barra por fase** (un tramo por fase,
  en su color) y su frase «3 en tránsito · 2 comprando · 5 entregados» (cada cuenta tope «9+»), o «Sin repuestos todavía». El pie: N.º,
  abierto o cerrado, «AP vence en 12 días» (ámbar con 30 días o menos; rojo y «AP venció hace N días» si pasó; un cerrado no avisa en color; sin AP, nada) y el último
  movimiento, con «· Quieto» en ámbar si está abierto, con pendientes y sin moverse hace 14 días. Un cerrado va atenuado y dice «Cerrado».
  La tarjeta es del mismo alto. La tabla: Cliente (fija, en cebra) · Teléfono · Vehículo · VIN · Repuestos (barra chica y número) · AP ·
  Último movimiento · Estado del proyecto; la fila abre el proyecto. El esqueleto es el de las tarjetas, del mismo tamaño. Un origen sin
  proyectos lo dice y ofrece «Nuevo proyecto»; sin resultados, «Quitar filtros»; un cliente o vehículo que no se ve dice «… que no puedes
  ver»; si la lista falla, la pantalla de error con «Reintentar». A 200 % de zoom crece sin que nada se superponga.
- **Stock:** lo que hay en bodega, lo más nuevo primero, en tabla desde 768 px y en tarjetas debajo (`repuestos.stock_vista`, «Vista y
  opciones» › «Vista»). Columnas: Repuesto (con tipo y condición), En stock, Desde («hace N días» al pasar el mouse), Vehículo y VIN de
  origen, Cliente de origen, Precio, Dónde está (la fase del ítem) y Observaciones; la primera fija y en cebra. Un cliente o vehículo que
  no se ve dice «… que no puedes ver». Arriba, el buscador (sólo la página cargada, y lo dice) y los filtros «Dónde está» y «Antigüedad»
  («Más de 30 días»), en la URL; sin resultados ofrece «Quitar filtros». La tarjeta es del mismo alto: repuesto, cantidad en una insignia,
  vehículo y cliente, dónde está y desde cuándo, precio y observación. La fila abre el ítem con su panel de stock. «Reasignar» (botón al
  pasar el mouse en escritorio) y «⋯» (`repuestos.editar`, también cerrado; sin él, apagado con su motivo): «Reasignar a un proyecto»
  (abierto y distinto), «Vender suelto», «Devolver al proveedor», cada uno un drawer con URL. **Cadena:** sin fases, lo dice y ofrece
  configurarlo.
- **Nuevo proyecto:** «De un vehículo» (desde un origen) o «Externo (sin vehículo)» (desde «Sin vehículo», o si `?vehiculo=` no se ve, con
  aviso). Vehículo y **«Cliente (lead)»** (opcional, `leads.ver`): listas de a 20 con buscador (↑↓, Enter); los vehículos de la pestaña
  primero; con proyecto, no se elige. Leads por nombre o número, nunca teléfono; de un vehículo viene el suyo. Sin `leads.ver`, cliente y
  teléfono escritos (externo). Origen sin repuestos o sin fases: no crea; dice cómo destrabarlo o a quién pedirlo.

### Repuestos: proyecto (estados propios)

- **Entrar:** inexistente, eliminado o sin acceso, igual.
- **Progreso de un paso:** los ítems que llegaron (en esa fase o una posterior); un «Perdido» no cuenta en «Recibido». «Pago del cliente»,
  sólo con `repuestos.costos.ver`.
- **Pasos:** flujo sin fases (a quien lo configura, «Configurar el flujo»), ilegible o truncado: una línea lo dice, sin botones del
  siguiente; pestañas y hoja siguen. **Siguiente** (la tarjeta): sin fase, «Mover a «X»» o «Elegir fase»; fase final, «Perdido» o
  cerrado, nada. Sin la clave de lo que toca: «Sigue: «X»», sin botón.
- **Repuestos:** búsqueda (descripción, tracking, N.º de orden, observaciones), fichas, pastillas y orden en la URL. «⋯» de la fila o la tarjeta:
  **Imágenes**, **Stock**, **Mover a…** (`repuestos.mover`, abierto, fuera de fase final), **Eliminar el ítem** (`repuestos.editar`). Cerrar el drawer
  (`?item=<id>`, Esc o «atrás») devuelve el foco a la fila o la tarjeta. Un precio sin moneda lleva la primera activa.
  - **Estados:** vacío por primera vez, con «Agregar repuesto» (con permiso, abierto); vacío por filtro, «Ningún repuesto con estos filtros.» y
    «Quitar filtros»; sin permiso o cerrado, las celdas son texto; sin red, las celdas se apagan y la hoja dice por qué; «Sin estado» con
    «Elegir fase»; con 200 repuestos, «200+» y el aviso de tope.
- **Panel del ítem** (`?item=<id>`, un solo nivel de secciones, de arriba abajo; celular: a todo el ancho y una columna): **cabecera** (la descripción
  grande; debajo y chicos, tipo de pieza, condición y cantidad, y una línea «Vehículo · Cliente» que abre su ficha; arriba a la derecha el «⋯» con
  Imágenes, Stock, Eliminar y «Editar qué es…», «Editar cantidades y precios…» y «Editar origen…»), luego **Estado y seguimiento**, **Datos del
  pedido**, **Transporte** y, en una fila de alto fijo, las tarjetas **Imágenes**, **Documentos**, **Notas**, **Stock** y **Compras**
  (`?seccion=<clave>`; no leen hasta abrirse).
  - **Estado y seguimiento:** «Paso», con su fase y color y «desde hace N días»: como «Qué falta» de logística («Sigue: «X» · falta N» con
    «Ver qué falta», o «Listo:» con «Pasar a X»), las otras salidas en «⋯»; fase final, «Último paso»; cerrado, «Proyecto cerrado»; sin fases
    de entrada, «no está configurado». «Cotización al cliente»: «Por cotizar», «Cotizado en #N» o «Aceptada», con «Nueva cotización» (no en fase
    final ni cerrado) o «Ver cotización #N». Debajo, **Historial**: los últimos 5 cambios de fase (fase, quién, cuándo y nota) y «Ver todo»
    (`?seccion=historial`).
  - Sin `repuestos.mover` o `repuestos.cotizar`: sin ese botón y a quién pedirlo («Ver qué falta» queda). Sin red, apagados.
  - **Datos del pedido:** dos columnas con la etiqueta arriba y el valor abajo, editables en su lugar con las celdas de la tabla: Precio, Tracking
    (con «Copiar el tracking»), Fecha de pedido, N.º de orden, Taller, Bodega, Vía, Proveedor (sólo con `repuestos.costos.ver`) y Observaciones
    (a todo el ancho). Una columna angosta, una sola columna.
  - **Transporte:** contenedor, salida, llegada estimada y llegada (o «Viaja con el vehículo»), con «Editar» (abre el popover «Transporte del
    repuesto» de la tabla); debajo, la llegada del vehículo y el Vencimiento AP, que sólo se leen.
- **Sólo lectura** (sin `repuestos.editar`, cerrado o la Cadena): sin editar, agregar ni eliminar; sin «Editar» del transporte ni del «⋯». Sin
  `repuestos.costos.ver`, tampoco Proveedor ni Compras. La Cadena muestra lo mismo sin el transporte.
- **Agregar ítem** (`?panel=nuevo-item`; sin permiso o cerrado, no abre): drawer de **una sección**: Descripción (obligatoria, con el
  foco), Cantidad y, en una grilla, Tipo de pieza, Condición, Vía de transporte, Taller y Bodega (con valores activos en su catálogo; sin ellos, el
  campo no se muestra), Fecha de pedido (vacía), N.º de orden y Tracking, todos opcionales. Enter agrega y cierra; «Agregar y seguir»
  (Ctrl/Cmd+Enter) vuelve a la descripción, conserva tipo, condición, vía, taller, bodega, fecha de pedido y N.º de orden, vacía descripción y
  tracking, y lista «N agregados en esta tanda» (los últimos 5). Con un error de guardado lo escrito queda. Tope 200.
- **Eliminar el ítem:** con historial, documentos, compras, gastos o stock, no. **Cerrar** el proyecto: sin confirmar, con «Deshacer».
  `PT409`: lo escrito no se guarda.
- **Cabecera** (tarjeta a todo el ancho y de alto fijo; el esqueleto mide lo mismo): arriba a la derecha, «Proyecto #N», su estado y el «⋯»; debajo, el
  **cliente** (el protagonista) y el **vehículo** lado a lado desde 48 rem y apilados antes (el cliente primero). Los pasos siguen debajo. El «⋯»
  (`repuestos.editar`): «Vencimiento AP…» (un modal con la fecha y «Quitar fecha»; no con el proyecto cerrado; `PT409` con «Recargar»), «Cerrar» o
  «Reabrir proyecto» (con «Deshacer») y, sin ítems, «Eliminar proyecto».
  - **Cliente:** el nombre grande y su teléfono; todo el bloque abre `/leads/<id>`. Como en la ficha: completo si es de su cartera o si lo ve por
    trabajo (`repuestos.cliente.ver` y el proyecto abierto), enmascarado y con «Fuera de tu cartera» si lo ve por `leads.ver` sin serlo; sin
    acceso, «Cliente que no puedes ver», sin enlace ni teléfono. Un lead en la papelera o sin dueño: «El cliente no está disponible». Externo: el
    nombre y el teléfono escritos, sin enlace.
  - **Vehículo:** todo el bloque abre su ficha. Miniatura, título con su situación, VIN o lote con el origen, «Llegó el 8 abr 2026» o «Llega ~10 jun
    2026» (la ETA) o «Llegada sin fecha» y «AP vence el 16 dic 2026» (a 30 días o menos, en ámbar y «AP vence en 12 días»; vencido, en rojo y
    «AP vencido · 16 dic 2026»; «Sin vencimiento AP»). Uno que no se ve (papelera, otra cartera, limbo): «Vehículo que no puedes ver»; externo:
    «Proyecto externo · sin vehículo» con lo escrito y su VIN. Cada línea es una: elipsis y la fecha entera en el `title`.
- **Stock** (`?panel=stock&item=<id>`): «Pasar a stock» con `repuestos.editar`, también cerrado; movimientos de a 20 hasta 500.
- **Compras** (`?pestana=compras`): arriba «Registrar compra» y, a la derecha, lo **comprado** y el **margen** por moneda tal como los da la
  base; margen nulo: «Sin margen · faltan precios» (el detalle, en su `title`), nunca 0. Tabla desde 768 px (Fecha de compra —pegada—, Repuesto,
  Proveedor, Monto, Comprobante —ícono que abre la vista previa; «—» sin archivo—, Notas en una línea, «⋯»), cebra; debajo, una tarjeta por
  compra del mismo alto. Tope 200 + 1, sin total. Sin compras: el vacío con su botón a quien puede. Escribir pide `repuestos.costos.editar` y
  proyecto abierto; cerrado, sólo lectura.
  - **Panel** (`?panel=compra&compra=<id|nueva>`): monto y moneda arriba, Fecha y Proveedor, «Qué se compró» (el **Repuesto** se elige de una lista
    con buscador: escribir filtra, ↑ ↓ marcan, Enter elige; «Sin repuesto» va primero), Notas y la zona del comprobante (uno, PDF o imagen
    ≤ 10 MB). Pie: «Registrar compra» o «Guardar» y «Cancelar». `PT409`: «Recargar» conserva lo escrito.
- **Pagos** (`?pestana=pagos`): arriba «Registrar pago» (apagado con su motivo). Tabla desde 768 px (Fecha —pegada—, Concepto, Método, Monto,
  Estado, Comprobante, «⋯»), cebra; debajo, una tarjeta por pago del mismo alto. Estado: insignia «Sin confirmar» o «Confirmado» (quién y cuándo,
  en su `title`); un pago anulado deja la lista (la base lo guarda con su motivo en la actividad). El «⋯» ofrece confirmar y anular con
  `logistica.pagos.confirmar`, y editar y eliminar sólo sin confirmar.
  - **Panel** (`?panel=pago&pago=<id|nuevo>`, el del pago de la unidad): monto y moneda arriba, Fecha y Concepto, comprobante y «Más datos»;
    confirmado o sin permiso, **«Pago»** en sólo lectura con «Anular pago».

### Equipo y roles (estados propios)

- **Equipo:** la propia cuenta no se bloquea ni se da de baja. Dar de baja nombra cuántos leads van al limbo (hasta 1.000, por lotes). Si
  falla el correo de invitar, el enlace queda a la vista.
- **Roles:** «Recibir turnos de la web» es un interruptor de la matriz. Rol que no dominas: sólo lectura; permiso que no tienes: celda
  apagada; ambos con motivo.

### Modo Live (estados propios)

- **Configuración › Modo Live:** con el Live encendido se oculta. Sin «Ver el equipo», sin «Ajustes por persona». «Sólo estos» sin orígenes
  no se guarda.
- **Su fila en el menú del usuario:** quien no puede encenderlo no la ve; si su rol deja de poder, se apaga solo y lo dice. Cambiado en otra
  pestaña, «Recargar».
- **Oculto en Modo Live:** lo oculto abierto por URL dice «Oculto en Modo Live» con «Salir del Modo Live» (apaga y recarga); nada se leyó.
- **Qué oculta:** Inicio, el trabajo del día; en la ayuda de una celda, lo que su bloque esconde; el tablero, todo menos los widgets de
  cotizaciones; con los clientes apagados, «Cliente» en lo que se comparte; Logística «Sólo la cadena» y Repuestos «Sólo estadísticas», sin
  enlaces; Orígenes «Sólo lectura»; «Sólo estos» orígenes: lo de otro por URL, oculto (imágenes y PDF dan 404).
- **El marco:** borde con brillo y «EN VIVO» en la barra; en el celular, sólo «EN VIVO».
- **Ventana de cámara (desde 1024 px):** se arrastra o con flechas, también minimizada (un clic sin arrastre la abre, ahí mismo); de
  200 px a media ventana. ⚙: cámara, «Espejo» y qué datos. Al apagar el Live, la cámara se apaga.

## Decisiones de UX

- Mover de fase en la página de la unidad, con «Qué falta» a la vista; nunca drag & drop (oculta el porqué del rechazo).
- Chat: una mención `#` abre el drawer de la entidad o el panel de la agenda sin salir; un proyecto de repuestos lleva a su página; lo que
  no se ve se dice sin datos. Referenciar no otorga acceso.
- La situación de un vehículo se ve en inventario, ficha y logística; la fase se cambia en logística y la subasta se resuelve en la ficha.
