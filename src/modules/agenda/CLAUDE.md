# agenda

Calendario de eventos, tareas con responsable, recordatorios de leads y subastas del inventario, con visibilidad y vínculos a lead, vehículo y cotización.

## Entra y sale

- Entra: alta desde la agenda (el «Nuevo» lo compone `src/app/(app)/agenda/nuevo-de-la-agenda.tsx`: `?panel=nuevo-en-la-agenda`), desde el
  chat (`/tarea`, `/evento`) y desde la ficha del lead (recordatorios); fechas de subasta de `vehiculos`.
- Sale (la API, en `docs/MAPA.md`): para `tablero`, `leerMisTareas({ tope })`; para `logistica` («Pedirlo» de «Qué falta»),
  `leerQuienesPuedenRecibir()` (quienes tienen ese permiso en el origen de la unidad, la ven y reciben tareas; hasta 20) y
  `darTareaVinculada()` (una tarea sin fecha vinculada al vehículo, por `tarea_crear`). `<ChipEvento>` dibuja «visto»; las marcas las monta
  `src/app` con `equipo/pantallas/marcas-de-visto`.
- Depende de `leads` (`completarRecordatorio`), `buscador` (`<ElegirLead>`), `vehiculos` y `cotizaciones`. El nombre del lead de un evento
  lo lee `src/app` (`_agenda/pedidos.ts`). `chat` depende de `agenda`, no al revés: la conversación de una tarea llega por
  `mensaje_tarea_crear`.
- `pantallas/paneles-de-agenda.ts` (`PanelesDeAgenda`) lo dibujan `/agenda` y `/chat` (una mención de un evento, una tarea o un recordatorio
  abre su panel sin salir de la conversación); los dos leen los pedidos de la URL con `src/app/(app)/_agenda/pedidos.ts`.

## Archivos clave

- `entities/visibilidad.ts` — espejo de la base sólo para habilitar o deshabilitar; quién puede recibir lo decide la base.
- `entities/calendario.ts` — `rangoDe(vista, fecha, zona)` semiabierto con los cortes de día de la zona de la empresa (nunca «+24 h»);
  semanas desde el lunes. Los días cruzan como `YYYY-MM-DD`, los instantes como ISO.
- `entities/edicion.ts` — mismos límites y mensajes que las RPC; manda sólo las claves de `p_datos` que cambiaron.
- `entities/hoja-del-dia.ts` — `hojaDelDia()`: la jornada fija (`JORNADA`, 08:00 a 20:00), «Antes», «Después» y la marca de ahora, en la
  zona de la empresa.
- `entities/pendientes.ts` — grupos «Vencidas», «Recordatorios», «Sin fecha». «Ver más» lee en el navegador por
  `composicion-pendientes.client.ts`, aparte de `composicion.client.ts`: supabase-js viaja sólo con el código diferido.
- `features/paneles/` — todo por URL (`?evento=`, `?tarea=`, `&editar=1`, `?eliminar=`, `?panel=nuevo-evento|nueva-tarea`, `?recordatorio=`),
  diferido. `?de=todos` sólo con `agenda.ver_todo`: sin él se ignora y «Qué agenda ver» no existe.

## Tablas

`eventos` y `tareas` (con `lead_id`, `vehiculo_id`, `cotizacion_id`; `tareas` también `conversacion_id`), `eventos_destinatarios`; lee
`recordatorios` y `vehiculos.cierre_subasta_en`. Se escriben **sólo por RPC**; `agenda_version()` mueve `actualizado_en`, también dos
veces en una transacción. RPC: `evento_crear` y `tarea_crear` (id del navegador); `evento_guardar|eliminar`, `tarea_guardar|completar|eliminar`,
`reasignar_tarea` (con `p_actualizado_en_esperado`, `PT409`); responden `{resultado, id, actualizado_en}`. Triggers: `tarea_notificar`,
`tarea_validar`. Lecturas: `agenda_rango()` (invocador, ≤ 45 días, 200 por clase con `hay_mas`; `tareas_vence_idx`),
`agenda_tareas_sin_fecha` (`tareas_sin_fecha_idx`), `agenda_pendientes()` (invocador; `tareas_pendientes_idx` y
`recordatorios_usuario_idx`, con el estado literal para el índice parcial; registro en `scripts/guardas/areas-b/paginas-en-la-base.ts`) y
`agenda_quienes_reciben()` (definer, pide `agenda.tareas.asignar`, tope 20; con `p_permiso` y `p_vehiculo`, sólo quien tiene la clave en
el origen de la unidad y la ve, `_quien_puede_en_la_unidad`, espejo de `alertas_demora`).

## No se rompe

- Una tarea la ven su responsable, su creador, quien tiene `agenda.ver_todo` y, si nació en el chat, los miembros de esa conversación
  (`tareas.conversacion_id`; no la ficha compartida después en otro chat).
- La edita, elimina y reasigna su creador; el responsable sólo la completa y la reabre. Darla a otro exige `agenda.tareas.asignar` y que
  quien recibe esté activo, sin bloqueo, con `agenda.tareas.recibir` y, si nació en el chat, sea miembro vigente
  (`_chat_miembro_vigente`; lo miran crear, `agenda_quienes_reciben` y reasignar). No vence en el pasado.
- `responsable_id` sólo cambia por `reasignar_tarea`. Completar, eliminar o reasignar accionan la `tarea_asignada` abierta del responsable
  (del anterior, al reasignar).
- Un evento vivo lo leen su creador, todos si es público, sus destinatarios y quien tiene `agenda.ver_todo`. `eventos: leer` es **en línea**
  con `_agenda_soy_destinatario(id)`: nunca `puede_evento(id)` desde la policy (relee la fila por cada evento).
- Un evento lo edita y elimina sólo quien lo creó; uno público o «seleccionados» exige `agenda.eventos.publicar` al crear, guardar y
  eliminar. Destinatarios sólo en «seleccionados»: de 1 a 50, activos; cada nuevo recibe `evento_invitacion`. `evento_guardar` lleva
  siempre la lista (`[]` si no es «seleccionados»).
- Las subastas no se duplican como eventos: se proyectan desde el vehículo en la consulta.
- «Mi agenda»: eventos que creé, públicos o donde soy destinatario; tareas de las que soy responsable (no las que di); mis recordatorios
  pendientes; las subastas que la RLS de vehículos me deja ver. Con `p_de_todos`: todos los eventos y las tareas con fecha. Los
  recordatorios ajenos no se leen nunca.
- El selector lee de `perfiles` sólo `id` y `nombre`. De los vínculos sólo se edita el lead de un evento (con `leads.ver`; la base lo
  valida con `trg_lead_visible`).
- Una tarea sin vencimiento no sale en el calendario: va en «Sin fecha» de los pendientes.
- `/agenda` abre en la hoja del día en todo ancho. Los pendientes son siempre de quien mira (también con «De todos») y no marcan visto.
- Nada se pliega: «Lugar» y «Descripción» son campos más, «Ir a una fecha» va en la barra y «Cambiar de responsable» es una sección a la
  vista del panel de la tarea.

## Ojo

- `tarea_validar` sólo mira `agenda.tareas.recibir` al crear; el pasado y la baja o el bloqueo de quien recibe los frenan las RPC
  (`_agenda_puede_recibir`).
- El recordatorio es del lead: la agenda lo muestra y lo completa por la action de `leads` (`recordatorio_completar`).
- `eventos: leer` y `tareas: leer` están copiadas en `_chat_mencion_visible` (`chat`): si cambian, cambian allí.
