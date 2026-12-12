# leads

Leads (prospectos y clientes) con teléfono principal único y enmascarado salvo cartera, **campos configurables** con quién los ve, seguimientos, recordatorios, etiquetas, marcas, cartera, papelera, oportunidades en embudos, portal del cliente y limbo.

## Entra y sale

- Depende de `equipo`. **No** importa `origenes`, `empresa`, `cotizaciones`, `chat`, `vehiculos` ni `web`: lo que cruza módulos lo compone `src/app`
  por props o promesas (rutas del «⋯» a otros módulos: `MARCADOR_DE_LEAD` en `leads/rutas-del-menu.ts` de la app).
- `leerLeadParaEnlazar(id)` trae el teléfono sólo de `leads_vista` (enmascarado fuera de la cartera, nunca de `leads`); `ok(null)` si no existe, está en la papelera o el limbo, o no se ve.
  `leerClienteElegido`: `ok(null)` sólo si no se ve.
- «Nuevo lead» (shell): `features/alta/CLAUDE.md`; acomodo: `features/acomodo-del-alta/`. «Editar lead» usa ambos
  (lee `ajustes_leads`: `lead_alta_contexto()` pide `leads.crear`).

## Archivos clave

- Espejos de la SQL, probados en PGlite: `entities/campo.ts` (`CLAVES_RESERVADAS_DE_LEAD` ↔ `_lead_clave_reservada()`), `entities/telefono.ts`,
  `entities/documento.ts` (lista blanca ↔ `_seguimiento_detalle()`), `validarMensajeDelPortal()` ↔ `_portal_mensaje_normalizar`.
- `entities/acciones-de-lead.ts`: la lista única del «⋯»; `entities/avisos-de-lead.ts`: la causa del bloqueo, como acciones.
- `entities/tarjeta-de-lead.ts`: la tarjeta de `/leads`; sus abiertas, dueño y pista (`pista-de-etapas.ts`), por `leads_de_la_pagina(ids)`
  (una por página: `infra/queries/tarjetas.ts`).
- `useTrasElEnvio()`: lo que sigue a guardar. `entities/paises/` sólo con `import()`.

## Tablas

`leads`, `leads_campos`, `leads_campos_grupos`, `leads_telefonos`, `leads_asesores`, `leads_favoritos`, `leads_tachados`, `etiquetas`,
`leads_etiquetas`, `tipos_seguimiento`, `seguimientos`, `recordatorios`, `embudos`, `embudos_etapas`, `oportunidades`, `accesos_portal`,
`origenes_lead`, `tipos_lead`, `importaciones`, `ajustes_leads` (fila única con una versión `<tarjeta>_actualizado_en` por tarjeta);
`lotes_papelera` es compartida. **Todas sólo se
leen; se escriben por RPC** (`crear_lead`, `lead_*`, `seguimiento_*`, `oportunidad_*`…); se leen por `leads_vista`, `leads_cartera_vista` y
RPC invocadoras. `leads_catalogos()`: una llamada para los catálogos.

## No se rompe

- **Privados recortados en la base:** un campo `solo_cartera` y el teléfono completo sólo llegan a la cartera del lead, aun con «todos» (y al
  dueño: deliberado), salvo el teléfono en `logistica_cliente_telefonos()` y `lead_ficha_por_trabajo()`. `leads.atributos` y `telefono_principal` sin grant: la app lee `leads_vista`.
  Falla cerrada: a un ajeno sólo llegan las claves públicas del layout. Un privado ajeno no se encuentra filtrando ni buscando.
- **Clase 1** (editar, teléfonos, seguimientos, recordatorios, portal, vehículos, oportunidades): cartera **y** permiso, vía `puede_actuar_lead()` o
  `_lead_mio()`, nunca `puede_lead(…, 'leads.editar')`; limbo, papelera, ajeno e inexistente dan el mismo `42501`. **Clase 2** (compartir,
  transferir, quitar, salir): el dueño o, con «todos», quien lo ve; nadie se da acceso a sí mismo (salvo `crear_lead` con `adoptar`). **Clase 3**
  (papelera): el permiso con su alcance; purgar pide `leads.papelera.purgar`. Toda RPC que recibe un lead va en `tests/auditoria-leads.sql`.
- **`lead_guardar` es la única puerta de edición** y exige `actualizado_en` (`PT409`). La versión la mueven sólo nombre, tipo, origen, atributos,
  teléfono o papelera (`lead_version()`): una columna derivada se suma fuera. `atributos` es un parche y nunca guarda un nulo.
- **`crear_lead(p_id, …)`:** idempotente por `p_id`, con la oportunidad base (`_lead_oportunidad_base`, también al importar); un duplicado es un
  valor (`existe`, `de_otro`, `limbo`); adoptar exige `adoptar: true`.
- **Teléfono:** único entre vivos; se busca por nombre y por número (`#124`), **nunca por teléfono** (oráculo). El máximo de extras
  (`telefonos_extra_maximo`) lo aplica sólo «agregar». Con `telefonos_extra_como_principal` un extra es único entre vivos: lo valida
  `_lead_verificar` con un candado por número, siempre después del de la fila del lead. Extras: `leads.telefonos_extra.editar` + cartera; el
  principal, `leads.editar`. Un lead no cambia de país al cambiar un teléfono.
- **Marcas:** de quien mira, `poner(valor)`, no alternar, sin versión ni tocar `leads`. Embudos personales.
- **Una abierta y viva por lead y embudo:** `_oportunidad_abierta_unica` (22023, `hint` `embudo_id`, el id de la abierta en `detail`) en
  `oportunidad_crear`, `oportunidad_mover` (al reabrir) y `oportunidad_restaurar`. Candados: lead → embudo → oportunidad → (lead, embudo).
- **Un origen o tipo de lead con leads se desactiva, no se elimina.** Siempre queda un tipo activo de cada clase; la clase no cambia. **Se razona
  por la clase, nunca por nombre o clave**. Un campo con datos no cambia de tipo ni se elimina.
- **Seguimientos:** privado = sólo su autor; el detalle es un documento validado contra la lista blanca, nunca HTML ni `innerHTML`.
- **Búsqueda en un bloque** (`p_texto`): sin término, la consulta de siempre; seguimientos, por la definidora `_seguimientos_del_lead_que_coinciden()`.
- **Último contacto** (`ultimo_seguimiento_visible`, `proximo_recordatorio` de `leads_vista`): subconsultas `limit 1` por índice, invocadoras; un
  último privado ajeno deja la fecha y nada más. Una columna más a `leads_vista` pasa por `medir-leads-ultimo-contacto`.
- **Papelera con causa:** `_lead_bloqueo()` da `{causa, motivo}`; el 23514 de `leads_papelera_enviar` lleva la causa en `hint` (`errorConCausa()`).
- **CSV:** exportar sólo la cartera (`en_cartera = true`), tope 5.000, 5 por hora, apóstrofo ante `= + - @`. Importar pasa cada fila por
  `validarAlta()` y no adopta del limbo.
- **Portal:** la clave se ve una vez y nunca cruza registro, URL ni almacenamiento (`logging.serverFunctions` apagado); `otorgado_en` es la versión.
  El mensaje de WhatsApp sale de `ajustes_leads.portal_mensaje` (`aplicarMensaje()`, una pasada); nulo = el de fábrica.
- **Visibilidad:** `_lead_visible_para(…)`; una función que lee `leads_asesores … revocado_en is null` entra al inventario de `humo.sql` o filtra con
  `_bajas_en_curso()`.
- **`leads_asesores.lead_reciente_en`** copia `coalesce(ultimo_seguimiento_en, creado_en)` en **todas** las filas del lead, también las revocadas.
  Sólo la escriben `leads_asesores_creado_en()` y `leads_reciente_seguir()` (`leads_asesores_creado_en_guarda()`). Un `insert` con triggers apagados
  nombra las dos copias.
- **Números:** `escribirNumeros()` en las listas (el global si llegó, si no el propio); la ficha, el propio y el global en «Información del
  lead». Nadie pregunta por el permiso del global.
- **Datos principales:** `principalesVigentes()` salta uno borrado o apagado.
- **Recordatorios:** el job `recordatorios-notificar` avisa una vez por hora fijada. La `ruta` nombra el lead sólo si su dueño aún lo tiene vivo en
  la cartera; si no, `/agenda?recordatorio=<id>`. Cambiar la hora reemplaza el aviso abierto. Leer: copiada en `_chat_mencion_visible`.
- **La cartera avisa** (`lead_compartido`, `lead_transferido`; `sin_cambios` no avisa): ningún aviso lleva teléfono, número ni nombre del lead
  (`areas/notificaciones/avisos-de-cartera.sql`).

## Ojo

- Un resultado de RPC va dentro de lo cargado (`ponerEnLaVentana()`).
- `?modo=ordenar`: `gruposDeCondiciones()` separa el alcance (quita) de los filtros (ordenan). Una condición nueva lleva su contrario, con nulos, en
  `infra/queries/complemento.ts` (`leads-filtros-como-orden-postgrest.spec.ts`).
- Búsqueda y campos van por `leads_candidatos()` (`security definer`): `condicionesDeLaPagina()` **quita** lo que ya cumplen (repetirlo cambia el
  plan). `_leads_vista_crear()` define `leads_vista` y `leads_cartera_vista`: nada de `drop view` a mano. `atributos_lead()` lleva `COST 20000`.
- «Escribirle por chat»: con `chat.participar` y `dueno_id`; decide `chat_directa`.
- Un e2e que inserta leads con la clave de servicio llena los requeridos (`soporte/leads.ts`).
