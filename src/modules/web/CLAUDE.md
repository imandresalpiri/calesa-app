# web

Lo que el CRM configura para la web pública y el portal del cliente: ajustes del sitio, guías, FAQs, testimonios con consentimiento, cola web round-robin («turnos»), vistas y RPC del esquema `web`, revalidación on-demand.

Abiertos: `docs/PENDIENTES.md`.

## Entra y sale

- Entra: Configuración › Sitio web (sub-rutas en `src/app/(app)/configuracion/web/seccion.ts`), la cola web, `/perfil` y la campana. Desde
  afuera, el sitio (repo `sitio-marketing`, mismo Supabase): las vistas `web.*`, `web.solicitar_asesor`, `web.registrar_evento` y `/api/portal/*`.
- Sale por área (`areas/<área>/{index,client}.ts`): `portal` para `app/api/portal/*`, `turnos` para Inicio y la campana.

## Archivos clave

- Áreas `sitio`, `contenido`, `cola`, `turnos`, `portal` y `nucleo`: **un área no importa otra y el núcleo no importa ningún área**
  (`scripts/guardas/areas-b/areas-de-web.test.ts`; una pantalla cuyo nombre no dice su área va en `PANTALLAS_DE_AREA`).
- `entities/contenido/doc.ts` + `doc-nodos.ts` + `doc-bloques.ts`: espejo TS de `_web_doc_html()` y `_web_doc_galeria|boton|video`; `doc.casos.ts` corre
  contra los dos (PGlite). Un bloque nuevo se suma en los dos y en `doc.casos.ts`.
- `entities/cola/orden-de-la-rueda.ts`: espejo con test del paso 5 de `web.solicitar_asesor`; la base decide, esto sólo dibuja.
- `infra/turnos/mis-turnos.ts` filtra por `usuario_id` a mano: la RLS deja ver todos los turnos a quien gestiona la cola.
- `infra/contenido/guias-escritura.ts`: `update … where actualizado_en = <esperado>`; nunca manda `cuerpo_html` ni `minutos_lectura`.
- `infra/portal/rpc.ts` es **el único archivo del portal con el cliente admin** (lint): sólo `web.portal_*` y la URL firmada de
  `documentos`, un admin por llamada. El secreto de la cookie lo ata `areas/portal/composicion.ts` y no sale del área.

## Tablas

`ajustes_web`, `web_categorias_guias`, `web_guias`, `web_faqs`, `web_categorias_faqs`, `web_testimonios`, `cola_web_asesores`, `solicitudes_contacto_web`,
`eventos_web`, `interno.portal_intentos`. Vistas `web.vehiculos|asesores|guias|faqs|testimonios|ajustes`, `public.estado_cola_web`. RPC `web_*`, `cola_web_*` y
`web.*`: `web_confirmar_contacto` sólo escribe `lead_id` en `asignada`/`vencida`; `cola_web_tablero` y `cola_web_solicitudes` no traen WhatsApp, token,
UTM ni lead; `web.portal_*` y `web_expirar_solicitudes`, sólo `service_role`.

## No se rompe

- El `WHERE` y las columnas de cada vista `web.*` **son** la frontera de seguridad (`security_invoker = false`, grant a `anon`): nunca costos, teléfono,
  VIN ni rutas de un bucket privado. Una columna más: su razón en `docs/DECISIONES.md` (rompe el tipado del sitio).
- `web.vehiculos` es `interno.vitrina_vehiculos where visible`: la única definición de «qué es público de un vehículo» (también la vista previa,
  `vehiculo_vitrina_previa()`). Se ve si está publicado (`vehiculo_vitrina()`), fuera de la papelera, con fase activa y que publica, origen activo y
  en `ajustes_web.origenes_visibles`, y `web_publica` activa.
- `interno` no se expone en PostgREST ni da `usage` a un rol de la app: se lee sólo por una función `definer` o una vista de `web`.
- La rueda avanza al asignar; quien no confirma en `ttl_contacto_minutos` pierde el turno y va a quien no estuvo en la cadena. `unassigned` es la
  métrica que más importa.
- **Quién está en la rueda** = `habilitado` **y** `web.cola.participar` por algún rol, cuenta activa sin bloqueo, WhatsApp y, para un turno nuevo,
  `disponible`. Rol y cuenta: sólo `puede_estar_en_la_rueda(uuid)`, evaluada **al repartir**; toda función que reparta la llama
  (`supabase/tests/rueda-por-rol.sql`). Un turno asignado sigue hasta su cierre. El contacto directo (`es_directa`) lo gobierna `publico_web`.
- `web.solicitar_asesor` responde lo que escribió: al reiniciar `vence_en`, `expira_en` sale del `returning`.
- **Los ajustes de la web se escriben sólo por `web_ajustes_guardar(versión, cambios)`**: clave ausente no cambia; las del sitio piden
  `web.ajustes.gestionar`, las cinco de la cola también `web.cola.gestionar`; `PT409`; 22023 con la clave en `hint`. `trg_web_ajustes_legales`
  rehace `html` y `actualizado_en` de cada legal.
- Cada formulario manda sólo sus claves sobre la versión compartida: la política, sus cinco (`cambiosDePolitica`; una del sitio daría 42501); cada
  legal, sólo su documento; cada tarjeta de Ajustes, todas las del sitio (`entradaDeAjustes()`: la base reemplaza `redes` y `seo` enteras),
  conservando un origen visible inactivo (`origenesAGuardar`). Sin cambios no escribe.
- **El HTML de una guía o un legal lo deriva la base** (`trg_web_guia_cuerpo` con `_web_doc_html()` y `_web_doc_minutos()`): nunca se guarda HTML
  escrito. Los legales no llevan separador, galería, botón ni video (hint `legales`). `motivoDelCuerpo` repite la regla en el cliente.
- Guías, FAQs y testimonios nacen despublicados. `consent_*` sólo por `web_testimonio_consentir|retirar`; `trg_web_testimonio_consentimiento`
  rechaza publicar sin consentimiento y lo anula (despublica) si cambia `cliente`, `texto` o `foto_ruta`; la interfaz avisa y no manda `publicado`.
- FAQs y testimonios se escriben directo bajo la RLS con `.eq('actualizado_en', …)` (0 filas = relee y dice conflicto, ya no existe o sin permiso).
  La respuesta de una FAQ es texto plano. Borrar una categoría de guías con guías lo impide la action, no la base (`on delete set null`).
- Imágenes de guías, galerías y testimonios cuentan en `storage_refcount('web', …)` y `quitarSiHuerfano` las limpia al guardar o eliminar.
- `eventos_web` no guarda IP ni user agent: sólo el token anónimo; purga a 12 meses.
- **El límite por IP del portal no guarda la IP**: huella HMAC-SHA256 con la sal `portal:sal` de Vault; 10 intentos por 15 min, el 11.º da `false`
  (`supabase/tests/areas/portal/limite-por-ip.sql`). La IP es la primera de `x-forwarded-for` (`ipDelPedido`): **supone Vercel**; IPv6 se agrupa a su
  /64 en `contarIntentoDelPortal`.
- **Contrato con el sitio** (revalidar, lo hace la base: `interno.web_revalidar_pendiente`, job `web-revalidar`): `POST <revalidar_url>` con
  `Authorization: Bearer <secreto>` y `{"etiquetas": [...]}` (`guias|faqs|testimonios|ajustes|asesores|vehiculos`, ordenadas, sin repetir; `[]` es
  «Probar»); a lo sumo uno por minuto, sólo `https://`, sin reintentos. Dirección y secreto se cargan en `empresa` › Integraciones.

## Ojo

- **El contrato del portal** está en `docs/DECISIONES.md`. Las `web.portal_*` reciben el `otorgado_en` del login y no entregan nada si el acceso
  cambió; la ruta de `portal_documento_ruta` nunca va en un cuerpo ni un error: `urlDeDocumentoDelPortal` la firma por 60 s.
- **La cookie lleva `otorgado_en` como texto**, nunca por `Date` (pierde microsegundos y `_portal_vigente` compara por igualdad).
- `/api/portal/*`: los POST exigen el `Origin` del CRM o de `direccion_publica`; todo fallo de `ingresar` da el mismo 401, el 11.º 429 con
  `Retry-After: 900`; sin `PORTAL_COOKIE_SECRETO`, 503. Cada handler llama `connection()` primero (si no, se prerenderiza el 503).
- Ajustes, Legales, la política de la cola y la ficha del perfil: la versión llega por props al abrir el modal, nunca en su `key`; `PT409` deja
  «Recargar» y conserva lo tipeado.
- La ficha de la web comparte `perfiles.actualizado_en` con «Tus datos»; `handle` en minúsculas, 3 a 30 de `a-z0-9._-` (23505 → «Ese identificador
  ya está en uso.»). Con «Ver como» la ficha y la disponibilidad son de sólo lectura.
- `key={guia.actualizadoEn}` reinicia el editor de la guía tras guardar: deshacer no cruza un guardado.
- «Guardar» espera las subidas pendientes; una subida nunca guardada la barre el barrido de huérfanos a las 24 h.
