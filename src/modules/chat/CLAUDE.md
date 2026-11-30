# chat

Mensajería interna: conversaciones directas (deduplicadas), grupos y canal global por permiso, menciones `#` (vehículos, leads,
cotizaciones, personas, recordatorios propios, eventos, tareas y proyectos de repuestos), tareas y eventos desde el mensaje, realtime.

Abiertos: **7-3** y **7-5** (`docs/PENDIENTES.md`).

## Entra y sale

- Entra: mensajes, comandos `/tarea` y `/evento`, menciones; señales realtime.
- Sale: `abrirConversacionCon(usuarioId)` (para `/chat?con=<usuario>`) y, por `shell.client.ts`, `<WidgetChat>` y `<NoLeidosDeLaBarra>`.
- Depende de `agenda` (selector de personas, reglas puras de tarea y evento, `completarTarea`), `vehiculos`, `leads`, `cotizaciones`
  (fichas de mención) y `buscador` (el selector `#`). Lee `recordatorios_vista`, `eventos`, `tareas` y `repuestos_proyectos` por la base,
  sin importar `repuestos`; `PanelesDeAgenda` en `/chat` lo compone `src/app`.

## Archivos clave

- `entities/menciones.ts` — tokens `#[<tipo>:<uuid>]` (únicos, hasta 20; más = `demasiadas`), `aCuerpoConTokens` (`#Nombre` → token),
  `comandoDelTexto` (`/tarea` o `/evento` al principio; el resto es el título de partida).
- `entities/destinos-de-mencion.ts` — qué abre tocar cada clase (drawer, panel de la agenda, ruta o nada) y `textoNoVisible`.
  `referencias-de-agenda.ts` y `busqueda-de-menciones.ts`: los chips y el selector de las cuatro clases de la agenda y repuestos.
- `entities/` — `referencias.ts` (`visible`, `sin_acceso`, `eliminado`), `grupos.ts` (1 a 49 más quien crea), `mensajes.ts` (fusión por
  `id` con `enviando` y `fallido` al final, 4.000 caracteres), `reglas-del-mensaje.ts` (quién edita y borra).
- `infra/referencias.client.ts` y `infra/fichas.client.ts` — leen con la sesión de quien mira, **una lectura por clase y tanda de 100**
  (sin teléfono, privados ni montos). `DrawerDeMencion`: sin acceso, ni datos ni enlace; la persona no abre nada.
- El redactor (`use-redactor.ts`) guarda `#Nombre` y arma el token al enviar; reintentar reusa id, cuerpo y menciones. `/tarea` y `/evento`
  vacían el campo y abren `?panel=tarea|evento` (cada apertura, un formulario nuevo).
- `infra/realtime.client.ts` — tres señales (`mensajes` sin filtro y mis filas de miembro para la lista; `mensajes` de la abierta para el
  hilo; sin `DELETE`): la fila es señal, se rehidrata por la RPC.
- Widget (`features/widget/`): `WidgetChat` fuera de `/chat`, sólo con `chat.participar`. `no-leidos-store.ts` no usa Supabase (viaja en
  todas las pantallas); lo escribe `SuscripcionDeNoLeidos` (diferida; un fallo deja el último valor). El panel elige la conversación por
  estado local (**no usa la URL**) y sólo lee y responde: editar, borrar, comandos y menciones llevan a `/chat`.
- `?c=<id>` ilegible = sin selección; sin fila propia = «ya no es mía» (nunca un 404). `?panel=…` no toca `?c=`.
- `?con=<usuario>`: la página lo resuelve **antes** de leer la lista (`chat_directa`, idempotente) y `redirigir()` fuera de todo `try`; si la
  base lo niega, el motivo va en un `<Aviso tono="peligro">` y `?con=` se queda.

## Tablas

`conversaciones` (`par_directo`, único parcial; `ultimo_mensaje_en`, que mueve `trg_chat_ultimo_mensaje` y nunca retrocede),
`conversaciones_miembros`, `mensajes` (en `supabase_realtime`; hilo por `mensajes_hilo_idx`; eliminado ⇒ cuerpo nulo,
`mensajes_eliminado_sin_cuerpo`), `mensajes_menciones`. Trigger `mensaje_editar_validar`. El canal global «Equipo» viene sembrado.
RPC definer: `chat_*`, `mensaje_enviar|editar|eliminar`, `mensaje_tarea_crear`, `mensaje_evento_crear`; lecturas `chat_conversaciones`
(cursor `(ultimo_mensaje_en, id)`), `chat_no_leidos` y `chat_menciones_eliminadas`. `chat_menciones_buscar` es invocadora (5 por clase,
tope de recorrido de 2.000 por btree). `_chat_mencion_visible` decide si se ve un recordatorio, evento, tarea o proyecto mencionado.
Pruebas: `supabase/tests/areas/chat/`.

## No se rompe

- Toda la RLS gira sobre `conversaciones_miembros`; el dueño **no** ve conversaciones donde no es miembro (deliberado).
- Una mención no otorga acceso. Un lead purgado se lee como uno que no veo (distinguirlos filtraría existencia); «Eliminado» sólo con
  `eliminado_en` o la FK de la ficha nula. De la agenda y repuestos, «ya no existe» sólo para quien lo vería vivo.
- `_chat_mencion_visible` copia las policies de leer de `recordatorios`, `eventos`, `tareas` y `repuestos_proyectos`: si una cambia, cambia
  allí (M6 de `menciones-de-agenda.sql` la prueba contra la RLS de cada una).
- Directa = 2 miembros, una por par (`chat_directa` y el único de `par_directo`); no se deja.
- `es_miembro()` es la puerta (en el global, con `chat.global` vigente): toda definer decide la membresía con ella, nunca con la fila suelta;
  `chat_conversaciones` y `chat_no_leidos` repiten la regla (`lista.sql` L1 y L4): si cambia, cambia en los tres. Un tercero:
  `_chat_miembro_vigente`.
- Las cuatro tablas se escriben sólo por sus RPC (sin policies ni grants de escritura).
- Los tokens del cuerpo son el mismo conjunto que `p_menciones`. Mencionar o mandar en ficha exige ver lo mencionado. El aviso `mencion` va
  sin cuerpo a los miembros vigentes, aunque silenciaran.
- Realtime no aplica RLS a los DELETE de `conversaciones_miembros`: sólo INSERT y UPDATE con `usuario_id=eq.<yo>`.
- Editar: el autor, 15 minutos, versión `coalesce(editado_en, creado_en)`. Eliminar: el autor o `chat.moderar`, siempre miembro; vacía el
  cuerpo y borra las menciones; sin versión.
- Tarea o evento desde el chat: la regla de agenda y la del chat en una transacción; el id del mensaje es idempotente con un candado
  consultivo.

## Ojo

- Un evento con invitados exige `agenda.eventos.publicar`: sin él nace **privado y sin invitados**. La ficha de una tarea no se refresca
  por Realtime.
- `?mencion=` no es `?panel=`: va por `useQueryState` y no cambia la conversación. Sólo lead, vehículo y cotización; evento, tarea y
  recordatorio abren su panel de la agenda (`?evento|tarea|recordatorio=`, `shallow: false`) y el proyecto es un enlace a `/repuestos/<id>`.
- El redactor es un `<textarea>` plano: un `#Nombre` editado queda como texto sin mención; editar muestra los tokens tal cual.
- La señal de la lista incluye lo propio; el hilo relee los 20 más nuevos y funde por `id`. «Reintentar» reusa el `id` y la base responde
  `repetido`.
- Editar y borrar esperan a la base y los refleja la señal `UPDATE`; uno más viejo que los 20 más nuevos no se refresca en otra sesión.
- `mensajes → mensajes` no se embebe en PostgREST: la cita se lee aparte, por pk.
- `chat.global` para el canal global; `chat.participar` para cualquier chat.
- No leídos = mensajes de otros entre las 100 más nuevas tras tu lectura («99+»). Enviar no mueve tu lectura: la pantalla llama `chat_leer`.
- `mensajes.tipo`: texto o ficha con la FK de su tipo (CHECK); las de vehículo, lead o cotización son `on delete set null` («ya no existe»).
- El `repetido` de `mensaje_enviar`, `mensaje_tarea_crear` y `mensaje_evento_crear` se responde antes de `es_miembro` (sólo datos propios).
