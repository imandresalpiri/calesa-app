# leads

Leads (prospectos y clientes) con teléfono principal único y enmascarado salvo cartera, **campos configurables** con quién los ve, seguimientos, recordatorios, etiquetas, favoritos/tachados, la cartera (compartir, transferir, quitar acceso y salir), la papelera, oportunidades en embudos, portal del cliente y limbo.

## Entra y sale

- Depende de `equipo`. **No** importa `origenes`, `empresa`, `cotizaciones`, `chat`, `vehiculos` ni `web`: lo que cruza módulos lo compone `src/app`
  por props o promesas (rutas del «⋯» a otros módulos: `MARCADOR_DE_LEAD` en `leads/rutas-del-menu.ts` de la app).
- `leerLeadParaEnlazar(id)` nunca trae el teléfono; `ok(null)` si no existe, está en la papelera o el limbo, o no se ve.
  `leerClienteElegido`: `ok(null)` sólo si no se ve.
- Elegir un lead recién creado: `?panel=nuevo-lead&elegir=<clave>` (`claveParaElegir()`); vuelve en `?lead=<id>`.

## Archivos clave

- Espejos de la SQL, probados en PGlite: `entities/campo.ts` (`CLAVES_RESERVADAS_DE_LEAD` ↔ `_lead_clave_reservada()`), `entities/telefono.ts`,
  `entities/documento.ts` (lista blanca ↔ `_seguimiento_detalle()`), `validarMensajeDelPortal()` ↔ `_portal_mensaje_normalizar`.
- `entities/acciones-de-lead.ts`: la lista única del «⋯»; `entities/avisos-de-lead.ts`: la causa del bloqueo, como acciones del aviso.
- `entities/tarjeta-de-lead.ts`: lo que dice la tarjeta de `/leads`; sus oportunidades y su dueño llegan por `leads_de_la_pagina(ids)`, una llamada por
  página (`infra/queries/tarjetas.ts`), nunca una por tarjeta.
- `useTrasElEnvio()` / `useSoltarTrasElEnvio()`: el aviso de guardado tras el envío. `entities/paises/` sólo con `import()`.

## Tablas

`leads`, `leads_campos`, `leads_campos_grupos`, `leads_telefonos`, `leads_asesores`, `leads_favoritos`, `leads_tachados`, `etiquetas`,
`leads_etiquetas`, `tipos_seguimiento`, `seguimientos`, `recordatorios`, `embudos`, `embudos_etapas`, `oportunidades`, `accesos_portal`,
`origenes_lead`, `tipos_lead`, `importaciones`, `ajustes_leads` (fila única con cuatro versiones independientes: `embudo_actualizado_en`,
`portal_actualizado_en`, `telefonos_actualizado_en`, `datos_principales_actualizado_en`); `lotes_papelera` es compartida. **Todas sólo se
leen; se escriben por RPC** (`crear_lead`, `lead_*`, `seguimiento_*`, `oportunidad_*`…); se leen por `leads_vista`, `leads_cartera_vista` y
RPC invocadoras. `leads_catalogos()`: una llamada para listado, ficha y exportación.

## No se rompe

- **Privados recortados en la base:** un campo `solo_cartera` y el teléfono completo sólo llegan a quien lo tiene en su cartera, aun con «todos»
  (y al dueño: deliberado), salvo `logistica_cliente_telefonos()`. `leads.atributos` y `telefono_principal` sin grant: la app lee `leads_vista`.
  Falla cerrada: a un ajeno sólo llegan claves que el layout conoce como públicas. Un privado ajeno no se encuentra filtrando.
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
- **Marcas:** de quien mira, `poner(valor)` y nunca alternar, sin versión, sin tocar `leads`. Embudos personales.
- **Una abierta y viva por lead y embudo:** `_oportunidad_abierta_unica` (22023, `hint` `embudo_id`, el id de la abierta en `detail`) en
  `oportunidad_crear`, `oportunidad_mover` (al reabrir) y `oportunidad_restaurar`. Candados: lead → embudo → oportunidad → (lead, embudo).
- **Un origen o tipo de lead con leads se desactiva, no se elimina.** Siempre queda un tipo activo de cada clase; la clase no cambia. **Se razona
  por la clase, nunca por nombre o clave**. Un campo con datos no cambia de tipo ni se elimina.
- **Seguimientos:** privado = sólo su autor; el detalle es un documento validado contra la lista blanca, nunca HTML ni `innerHTML`.
- **Último contacto** (`ultimo_seguimiento_visible`, `proximo_recordatorio` de `leads_vista`): subconsultas `limit 1` por índice, invocadoras; un
  último privado ajeno deja la fecha y nada más (`areas/leads/ultimo-contacto.sql`). Una columna más a `leads_vista` pasa por `medir-leads-ultimo-contacto`.
- **Papelera con causa:** `_lead_bloqueo()` da `{causa, motivo}`; el 23514 de `leads_papelera_enviar` lleva la causa en `hint` (`errorConCausa()`).
- **CSV:** exportar sólo la cartera (`en_cartera = true`), tope 5.000, 5 por hora, apóstrofo ante `= + - @`. Importar pasa cada fila por
  `validarAlta()` y no adopta del limbo. `FILAS_POR_LOTE` (50) lo vigila `scripts/guardas/lote-de-importacion.test.ts`.
- **Portal:** la clave se ve una vez y nunca cruza registro, URL ni almacenamiento (`logging.serverFunctions` apagado); `otorgado_en` es la versión.
  El mensaje de WhatsApp sale de `ajustes_leads.portal_mensaje` (`aplicarMensaje()`, una pasada); nulo = el de fábrica.
- **Visibilidad:** `_lead_visible_para(…)`; una función que lee `leads_asesores … revocado_en is null` entra al inventario de `humo.sql` o filtra con
  `_bajas_en_curso()`.
- **`leads_asesores.lead_reciente_en`** copia `coalesce(ultimo_seguimiento_en, creado_en)` en **todas** las filas del lead, también las revocadas.
  Sólo la escriben `leads_asesores_creado_en()` y `leads_reciente_seguir()` (`leads_asesores_creado_en_guarda()`). Un `insert` con triggers apagados
  nombra las dos copias.
- **Números:** `escribirNumeros()` en las listas (el global si llegó, si no el propio); la ficha, el propio a la vista y el global en
  «Información del lead». Nadie pregunta por el permiso del global: la base lo manda o no.
- **Datos principales:** se leen con `principalesVigentes()`, que salta un campo borrado o apagado sin rellenar (la base no limpia la lista).
- **Recordatorios:** el job `recordatorios-notificar` avisa una vez por hora fijada. La `ruta` nombra el lead sólo si su dueño aún lo tiene vivo en
  la cartera; si no, `/agenda?recordatorio=<id>`. Cambiar la hora reemplaza el aviso abierto. Leer: copiada en `_chat_mencion_visible`.
- **La cartera avisa** (`lead_compartido`, `lead_transferido`; `sin_cambios` no avisa): ningún aviso lleva teléfono, número ni nombre del lead
  (`areas/notificaciones/avisos-de-cartera.sql`).

## Ojo

- Un resultado de RPC se pone sólo dentro de lo cargado (`ponerEnLaVentana()`).
- Búsqueda y campos van por `leads_candidatos()` (`security definer`): `condicionesDeLaPagina()` **quita** lo que ya cumplen (repetirlo cambia el
  plan). `_leads_vista_crear()` define `leads_vista` y `leads_cartera_vista`: nada de `drop view` a mano. `atributos_lead()` lleva `COST 20000`.
- «Escribirle por chat»: el enlace sólo con `chat.participar` y `dueno_id`; decide `chat_directa`.
- Los e2e que insertan leads con el cliente de servicio llenan los requeridos (`soporte/leads.ts`).
- Las carreras: `pnpm db:carreras`, no `db:probar`.
