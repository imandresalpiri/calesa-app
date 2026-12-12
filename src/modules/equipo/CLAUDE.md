# equipo

Autenticación, perfiles, roles y permisos (RBAC puro), invitaciones, bloqueo, baja con limbo de leads, preferencias y perspectiva «ver como».

## Entra y sale

- Entra: sesión de Supabase Auth (email+contraseña, Google), enlaces de correos de Auth, la cookie `perspectiva`.
- Lo consumen todos. Depende de `empresa`. **Nunca de `origenes`**: la página pasa los orígenes a la matriz y a «Quién crea y quién ve»
  por props. Los niveles de `cotizaciones` entran a la matriz como huecos (`HuecosDeNivelesEnLaMatriz`) por una render prop en la ruta.

## Archivos clave

- `entities/sesion.ts` — `Sesion` desde `mi_sesion()` (permisos **efectivos** y el Live combinado).
- `entities/preferencias.ts` — última escritura gana, sin versión; cada clave con su `check` en `preferencias_usuario`
  (`tests/areas/equipo/preferencia*.sql`). En `ProveedorPreferencias` viajan sólo `vistos`, `saludo.nombre` (`features/saludo/`;
  sin él, `nombre-de-pila.ts`, sólo en el servidor), `menu.plegado` (cookie
  `menu-plegado`) y `menu.accion_rapida` (`ClaveDeNuevo`; la vigente la calcula `accionRapidaEfectiva()` de `shared`;
  los tres últimos, con `useGuardarElUltimo`: una en vuelo, gana la última, reintento con la red); las demás (`inicio.bloques` —la escribe
  `guardarBloquesDeInicio`, que revalida `/`—, `*.vista`, `*.ultimo_origen`, `origenes.ultima_pestana`, `repuestos.cotizar.ayuda`) las lee su página
  en el servidor (`compartir.vista`, la ruta de los datos de «Compartir la cotización» y `/perfil`; `leads.alta.campo_activo`, `/perfil`, que
  compone el selector de `leads` en la ranura `campoActivo` de Preferencias; `vehiculos.alta.campo_activo.<origen>`, una por origen, en
  `nuevoVehiculo`: la fila y el panel del modal de `vehiculos`, que abre el «⋯» de Preferencias).
- `entities/matriz.ts` — `partesDelGrupo()`: los niveles de acceso (sólo `MODULO_DE_LOS_NIVELES`) van juntos donde está el primero.
- `entities/dominancia.ts` — espejo de `concesion_dominada()` y `rol_dominado()`. `puede()`: `@/shared/lib/permisos`.
- `entities/cuadro-de-cotizaciones.ts` — «Quién crea y quién ve» (glosario): `celdaDelCuadro()` (en un origen suma lo de «Todos los
  orígenes», como la base) y `cambiosDelCuadro()` (mínimos y en orden: quitar privadas, cambiar `ver`, dar privadas). Escribe con
  `otorgar`/`revocar` en secuencia (`use-cuadro.ts`): `PT409` en la primera, `AvisoDeConflicto`; después, «Se guardó sólo una parte».
- `entities/vista.ts` — `RUTA_DE_PANTALLA`: un listado que guarda vistas se suma ahí (la columna `pantalla` es texto, sin migración).
- `infra/invitaciones.ts` — **la excepción del cliente admin**: `conAdminDeAuth()` comprueba `equipo.usuarios.gestionar` y entrega
  sólo `auth.admin`. Crear rol o invitar no es idempotente.
- **«Visto»** (`features/vistos/`): marcas `ultimo`, `visto`, `nuevo` (`null` si no se sabe: nada en negrita sin saber); una lectura
  por pantalla (`useVistos`, tandas de 100 a `vistos_de`). La E/S se pide al usarse (`composicion-vistos.client`, sólo con «Vistos» encendido); no son Server Actions (el
  router las corre de a una). Se registra uno por apertura.
- Desde `src/app`, una pantalla ajena usa `pantallas/marcas-de-visto`, `visto-de-la-ficha` o `preferencia-de-la-ayuda`, nunca
  `client.ts` (su barril cuesta ≈ 50 KB).
- **Modo Live**: `entities/live.ts` (`AJUSTES_POR_DEFECTO_DEL_LIVE`, espejo de `_live_ajustes_validos()`),
  `live-combinar.ts` (`combinarAjustesDelLive()`: por campo, lo propio, si no lo del rol principal, si no lo por defecto; con «Ver como»,
  sin lo propio), `live-permisos.ts` (`permisosDelLive()`: recorta lo que dibujan las pantallas; RLS, RPC y actions usan los reales),
  `live-pantallas.ts` (`AREAS_DEL_LIVE`). Lo de una persona guarda sólo lo que pisa (`HEREDADO`; vacío borra la fila).
- **Ventana de cámara** (glosario): `entities/ventana-de-camara.ts` (espejo de `preferencias_live_ventana_valida`; `ventanaDesde()`
  tolerante) y `features/ventana-de-camara/` (`<PuertaDeLaVentana>`: Live + 1024 px → `diferido()`; `useCamara` apaga las pistas al
  desmontarse). **No** viaja en `ProveedorPreferencias`; logo y redes entran por props del layout.
- Tocar la fila de una persona abre «Cambiar sus roles» (`alAbrirPersona()`); la cabecera de un rol no hace nada (su «⋯»
  lleva «Eliminar el rol…»).

## Tablas

`perfiles` (el avatar o su fallo **no mueven `actualizado_en`**), `equipo_bajas` (`terminada_en` nulo = en curso), `roles`, `permisos`
(catálogo fijo), `roles_permisos`, `usuarios_roles`, `preferencias_usuario`, `vistas_guardadas`, `visitados`, `vistos` (job
`vistos-purgar`), `live_ajustes_roles` y `live_ajustes_personas` (sólo por RPC, con versión). Baja por lotes: job `equipo-bajas` cada
minuto. RPC: `mi_sesion(p_perspectiva)`, `tiene_permiso`, `origenes_con_alcance`, `personas_dominadas(ids)` (≤ 101), `rbac_*`,
`equipo_bloquear`, `equipo_dar_de_baja`, `equipo_lista()` (definer), `live_*` (`live.configurar`, `PT409`).

## No se rompe

- Permisos = unión de los roles; sin deny ni herencia; el catálogo sólo cambia por migración.
- Dominancia: nadie otorga, asigna ni quita lo que no tiene, ni bloquea, da de baja o cambia los roles de quien tiene permisos que él no
  cubre (el rol `dueno` sí). La decide cada RPC empezando por `_dominancia_tomar()` (perfil `for update`, roles `for share`;
  `scripts/carreras/dominancia.mjs`); la UI la muestra antes y, si `personas_dominadas()` falla, apaga igual.
- `rbac_guardian()`: al commit queda ≥ 1 persona operativa cuyos roles **sumados** dan `equipo.roles.gestionar` y
  `equipo.usuarios.gestionar`; el rol `dueno` conserva todos los de `equipo`. Su mensaje llega tal cual.
- Toda edición de un rol manda `roles.actualizado_en` (`PT409`). Bloquear y dar de baja usan el estado de la cuenta como precondición.
- La perspectiva es sólo UI: `sesion.permisos` = míos ∩ rol elegido; RLS, RPC y `actionClient` usan los reales. Sólo con
  `equipo.roles.gestionar` real.
- Invitar: `auth.admin.createUser` con `app_metadata.invitado = true`; el rol lo asigna `rbac_asignar_rol` con la sesión de quien invita;
  si falla, la cuenta se borra. Un solo enlace vigente por persona; generarlo exige dominar sus roles.
- Dar de baja manda al limbo los leads sin asesor vigente; vista previa y baja cuentan igual. Bloquear no toca datos.
- La baja va en dos tiempos: apaga la cuenta y corre un lote de 5.000; el job termina el resto. Mientras dura, `_bajas_en_curso()` entra
  a la visibilidad de leads; los lotes usan `skip locked`; compartir o transferir **a** quien se da de baja toma su perfil `for share`.
- Una cuenta bloqueada o dada de baja nunca se queda adentro: al ingresar, al canjear un enlace y en cada pantalla (`requerirSesion()`).
- El ingreso no revela si un correo existe; el texto de un aviso sale del catálogo, no de la URL.
- Vista guardada = parámetros de URL, de fila propia, sin RPC ni versión; mismo nombre reemplaza; tope 20 por pantalla.
- `tablero` «Sin rol» usa el filtro de `equipo_lista()` (`rutaDeLasPersonasSinRol()`).

## Ojo

- `auth_registro_permitido()` es un trigger **diferido al cierre** (un `BEFORE INSERT` rechaza a las invitadas); con registro cerrado
  Auth falla sin detalle: la app mira `registroDisponible()` antes.
- La invitación vence con `otp_expiry` (1 h local, 24 h en la nube); abierto el enlace sin contraseña, Auth sólo deja uno de recuperación.
- `equipo.roles.ver` se cumple sólo en `niveles_con_uso()`; `equipo.usuarios.ver`, en la policy de `equipo_bajas` y en `equipo_lista()`.
- Las policies llaman `(select tiene_permiso('…'))` como InitPlan: no cambies su firma; nombrar una columna de la fila la corre por fila.
- `_bajas_en_curso()` sólo responde a una cuenta activa o a los jobs.
- Una persona bloqueada no lee `perfiles`: su estado sale de `mi_sesion()`. `perfiles.rol` no existe a propósito.
- Ventana de cámara: la barra ignora el popover (portal, llega por React); la píldora guarda sólo `x`, `y` (su ancho no vale).
- `DropdownMenuLabel` sólo vale dentro de un grupo. Correos de Auth: `token_hash` (`supabase/templates/`; en la nube, a mano).
