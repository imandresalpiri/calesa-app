-- El logo del menú lateral (docs/GLOSARIO.md › «Logo del menú lateral»): `ajustes_empresa.menu_logo` (nulo = Principal, 'oscuro' o el id de una variante) y
-- `menu_mostrar`, escritos por `empresa_guardar_menu_lateral()`, leídos ya resueltos por `web.ajustes_acceso()` y vaciados por `logo_variante_quitar()`.
-- Corre en PGlite (`pnpm db:probar`, después de la lista fija). Cada bloque arma su terreno (sus personas y variantes) y revierte.
--
-- Qué asegura:
--   M1. Permiso: sin empresa.ajustes.gestionar, 42501 y nada cambia; con el permiso, cambia; una cuenta bloqueada, el 42501 de assert_activo.
--   M2. Guarda: el logo, lo que se muestra, la versión nueva (la que devuelve) y actualizado_por.
--   M3. Versión: la de antes de otro guardado da PT409 con quién y cuándo («desde otra ventana» si fue la misma persona); sin versión, el aviso de recargar;
--       nada cambia.
--   M4. Valores: un «mostrar» inválido o nulo da 22023 con hint mostrar; un logo con otra forma, una variante que no existe o «Para fondo oscuro» sin archivo
--       dan 22023 con hint logo; el id en mayúsculas se guarda en minúsculas; nada cambia con un rechazo.
--   M5. Separación: empresa_guardar_ajustes() no acepta menu_logo ni menu_mostrar.
--   M6. Definición: prosecdef, search_path vacío, execute para authenticated y no para anon ni PUBLIC; web.ajustes_acceso sigue con execute para anon.
--   M7. Lectura (anon y authenticated): de fábrica, sin ruta y logo_y_nombre; con 'oscuro', la ruta oscura; con una variante, su ruta; 'oscuro' sin archivo, nula.
--   M8. Quitar: quitar la variante elegida la vuelve nula y mueve la versión; quitar otra no la toca.
--   M9. Usos: logo_variante_usos dice menu_lateral sólo de la elegida.

-- Una persona activa con un rol propio y esas claves (todos los orígenes).
create or replace function pg_temp.eml_persona(p_claves text[], p_nombre text default '') returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid(); v_rol uuid; c text;
begin
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  update public.perfiles set nombre = p_nombre, invitacion_aceptada_en = now() where id = v_id;
  -- El primero en una base vacía nace dueño: sólo el rol de la prueba.
  delete from public.usuarios_roles where usuario_id = v_id;
  insert into public.roles (clave, nombre) values ('eml_' || substr(v_id::text, 1, 8), 'EML ' || substr(v_id::text, 1, 8)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (v_id, v_rol, true);
  foreach c in array p_claves loop
    insert into public.roles_permisos (rol_id, permiso_clave, alcance) values (v_rol, c, 'todos');
  end loop;
  return v_id;
end $f$;

-- Corre un SQL como esa persona (authenticated) o, sin persona, como anon; devuelve su resultado, o {error, mensaje, hint} si falla.
create or replace function pg_temp.eml_corre(p_quien uuid, p_sql text) returns jsonb language plpgsql as $f$
declare v jsonb; v_e text; v_m text; v_h text;
begin
  if p_quien is null then
    perform set_config('request.jwt.claim.sub', '', true);
    perform set_config('request.jwt.claim.role', 'anon', true);
    perform set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
    set local role anon;
  else
    perform set_config('request.jwt.claim.sub', p_quien::text, true);
    perform set_config('request.jwt.claim.role', 'authenticated', true);
    perform set_config('request.jwt.claims', json_build_object('sub', p_quien, 'role', 'authenticated')::text, true);
    set local role authenticated;
  end if;
  begin
    execute p_sql into v;
  exception when others then
    get stacked diagnostics v_m = message_text, v_h = pg_exception_hint;
    v_e := sqlstate;
    reset role;
    return jsonb_build_object('error', v_e, 'mensaje', v_m, 'hint', nullif(v_h, ''));
  end;
  reset role;
  return v;
end $f$;

-- La llamada a la RPC, como texto para eml_corre.
create or replace function pg_temp.eml_guardar(p_logo text, p_mostrar text, p_version timestamptz) returns text language sql as $f$
  select format('select to_jsonb(public.empresa_guardar_menu_lateral(%s, %s, %s))',
    coalesce(quote_literal(p_logo), 'null'), coalesce(quote_literal(p_mostrar), 'null'),
    coalesce(quote_literal(p_version) || '::timestamptz', 'null'))
$f$;

-- Lo que lee el shell, como objeto.
create or replace function pg_temp.eml_acceso(p_quien uuid) returns jsonb language sql as $f$
  select pg_temp.eml_corre(p_quien, 'select to_jsonb(a) from web.ajustes_acceso() a')
$f$;

-- Da ese error (sqlstate y mensaje exactos; el hint, si se pide).
create or replace function pg_temp.eml_da_error(p_que text, p_r jsonb, p_estado text, p_mensaje text, p_hint text default null) returns void language plpgsql as $f$
begin
  if p_r ->> 'error' is distinct from p_estado or p_r ->> 'mensaje' is distinct from p_mensaje
     or (p_hint is not null and p_r ->> 'hint' is distinct from p_hint) then
    raise exception '%: debía dar % «%» (hint %) y dio %', p_que, p_estado, p_mensaje, p_hint, p_r;
  end if;
end $f$;

-- El logo, lo que se muestra, la versión y quién la cambió, tal como están.
create or replace function pg_temp.eml_fila() returns jsonb language sql as $f$
  select jsonb_build_object('menu_logo', e.menu_logo, 'menu_mostrar', e.menu_mostrar, 'actualizado_en', e.actualizado_en,
                            'actualizado_por', e.actualizado_por)
  from public.ajustes_empresa e where e.id = 1
$f$;

create or replace function pg_temp.eml_version() returns timestamptz language sql as $f$
  select e.actualizado_en from public.ajustes_empresa e where e.id = 1
$f$;

-- Una variante propia con archivo.
create or replace function pg_temp.eml_variante(p_n int) returns uuid language sql as $f$
  insert into public.logos_empresa (id, nombre, ruta, tipo, ancho, alto, orden)
  values (gen_random_uuid(), 'EML ' || p_n, 'logos/' || lpad(to_hex(p_n), 64, 'e') || '.png', 'png', 100, 50, 200 + p_n)
  returning id;
$f$;

-- @test menú lateral: sólo empresa.ajustes.gestionar lo cambia; sin la clave o con la cuenta bloqueada no (M1)
begin;
do $$
declare
  antes jsonb := pg_temp.eml_fila(); v_ver timestamptz := pg_temp.eml_version();
  sin_clave uuid; gestor uuid; bloqueada uuid; r jsonb;
begin
  sin_clave := pg_temp.eml_persona(array['cotizaciones.ver', 'empresa.tipos_cambio.gestionar']);
  gestor := pg_temp.eml_persona(array['empresa.ajustes.gestionar']);
  bloqueada := pg_temp.eml_persona(array['empresa.ajustes.gestionar']);
  update public.perfiles set bloqueado = true where id = bloqueada;

  perform pg_temp.eml_da_error('sin la clave', pg_temp.eml_corre(sin_clave, pg_temp.eml_guardar(null, 'solo_nombre', v_ver)),
    '42501', 'No tienes el permiso «empresa.ajustes.gestionar».');
  perform pg_temp.eml_da_error('una cuenta bloqueada', pg_temp.eml_corre(bloqueada, pg_temp.eml_guardar(null, 'solo_nombre', v_ver)),
    '42501', 'Tu cuenta está bloqueada o dada de baja.');
  if pg_temp.eml_fila() is distinct from antes then raise exception 'sin el permiso la fila cambió: % → %', antes, pg_temp.eml_fila(); end if;

  r := pg_temp.eml_corre(gestor, pg_temp.eml_guardar(null, 'solo_nombre', v_ver));
  if r ? 'error' then raise exception 'con la clave debía guardar y dio %', r; end if;
  if jsonb_path_query_first(pg_temp.eml_fila(), '$.menu_mostrar') is distinct from '"solo_nombre"'::jsonb then
    raise exception 'con la clave no quedó guardado: %', pg_temp.eml_fila();
  end if;
end $$;
rollback;

-- @test menú lateral: quien gestiona los ajustes guarda el logo y lo que se muestra; la versión se mueve y la devuelve, con actualizado_por (M2)
begin;
do $$
declare
  gestor uuid := pg_temp.eml_persona(array['empresa.ajustes.gestionar']);
  v_var uuid := pg_temp.eml_variante(1);
  v_ver timestamptz := pg_temp.eml_version(); r jsonb; f jsonb;
begin
  r := pg_temp.eml_corre(gestor, pg_temp.eml_guardar(v_var::text, 'solo_logo', v_ver));
  if r ? 'error' then raise exception 'quien gestiona no pudo guardar: %', r; end if;
  f := pg_temp.eml_fila();
  if jsonb_path_query_first(f, '$.menu_logo') is distinct from to_jsonb(v_var::text) then raise exception 'el logo no es la variante: %', f; end if;
  if jsonb_path_query_first(f, '$.menu_mostrar') is distinct from '"solo_logo"'::jsonb then raise exception 'no quedó solo_logo: %', f; end if;
  if (f ->> 'actualizado_en')::timestamptz is not distinct from v_ver then raise exception 'la versión no se movió: %', f; end if;
  if (r #>> '{}')::timestamptz is distinct from (f ->> 'actualizado_en')::timestamptz then
    raise exception 'devolvió % y la versión es %', r, f ->> 'actualizado_en';
  end if;
  if (f ->> 'actualizado_por')::uuid is distinct from gestor then raise exception 'actualizado_por no es quien guardó: %', f; end if;
end $$;
rollback;

-- @test menú lateral: con una versión vieja da PT409 con quién y cuándo, «desde otra ventana» si fue la misma persona; sin versión pide recargar (M3)
begin;
do $$
declare
  ana uuid := pg_temp.eml_persona(array['empresa.ajustes.gestionar'], 'Ana Prueba');
  teo uuid := pg_temp.eml_persona(array['empresa.ajustes.gestionar'], '  ');
  v_vieja timestamptz := pg_temp.eml_version(); r jsonb; despues jsonb;
begin
  r := pg_temp.eml_corre(ana, pg_temp.eml_guardar(null, 'solo_nombre', v_vieja));
  if r ? 'error' then raise exception 'el primer guardado falló: %', r; end if;
  despues := pg_temp.eml_fila();

  perform pg_temp.eml_da_error('teo con la versión vieja', pg_temp.eml_corre(teo, pg_temp.eml_guardar(null, 'solo_logo', v_vieja)),
    'PT409', 'Ana Prueba cambió los ajustes de la empresa hace un momento.');
  perform pg_temp.eml_da_error('ana con la versión vieja', pg_temp.eml_corre(ana, pg_temp.eml_guardar(null, 'solo_logo', v_vieja)),
    'PT409', 'Cambiaste los ajustes de la empresa hace un momento desde otra ventana. Recarga para seguir desde ahí.');
  perform pg_temp.eml_da_error('sin versión', pg_temp.eml_corre(ana, pg_temp.eml_guardar(null, 'solo_logo', null)),
    'P0001', 'Falta la versión que tenías en pantalla. Recarga e intenta de nuevo.');
  if pg_temp.eml_fila() is distinct from despues then raise exception 'un guardado rechazado cambió la fila: % → %', despues, pg_temp.eml_fila(); end if;

  -- Quien cambió sin nombre: «Otra persona». En una transacción la versión no se mueve dos veces (now()): se pone a mano quién cambió.
  update public.ajustes_empresa set actualizado_por = teo where id = 1;
  perform pg_temp.eml_da_error('ana tras teo sin nombre', pg_temp.eml_corre(ana, pg_temp.eml_guardar(null, 'logo_y_nombre', v_vieja)),
    'PT409', 'Otra persona cambió los ajustes de la empresa hace un momento.');
end $$;
rollback;

-- @test menú lateral: lo que se muestra fuera de la lista, un logo con otra forma, una variante que no existe y «Para fondo oscuro» sin archivo dan 22023 (M4)
begin;
do $$
declare
  gestor uuid := pg_temp.eml_persona(array['empresa.ajustes.gestionar']);
  v_var uuid := pg_temp.eml_variante(2);
  antes jsonb; v_ver timestamptz; r jsonb;
begin
  update public.ajustes_empresa set logo_oscuro_ruta = null where id = 1;
  antes := pg_temp.eml_fila(); v_ver := pg_temp.eml_version();

  perform pg_temp.eml_da_error('mostrar inválido', pg_temp.eml_corre(gestor, pg_temp.eml_guardar(null, 'solo_icono', v_ver)),
    '22023', 'Elige qué se ve en el menú lateral.', 'mostrar');
  perform pg_temp.eml_da_error('mostrar nulo', pg_temp.eml_corre(gestor, pg_temp.eml_guardar(null, null, v_ver)),
    '22023', 'Elige qué se ve en el menú lateral.', 'mostrar');
  perform pg_temp.eml_da_error('logo con otra forma', pg_temp.eml_corre(gestor, pg_temp.eml_guardar('principal', 'solo_logo', v_ver)),
    '22023', 'Ese logo no es válido.', 'logo');
  perform pg_temp.eml_da_error('variante que no existe', pg_temp.eml_corre(gestor, pg_temp.eml_guardar(gen_random_uuid()::text, 'solo_logo', v_ver)),
    '22023', 'Ese logo ya no existe.', 'logo');
  perform pg_temp.eml_da_error('oscuro sin archivo', pg_temp.eml_corre(gestor, pg_temp.eml_guardar('oscuro', 'solo_logo', v_ver)),
    '22023', 'Sube el logo para fondo oscuro en Identidad.', 'logo');
  if pg_temp.eml_fila() is distinct from antes then raise exception 'un valor rechazado cambió la fila: % → %', antes, pg_temp.eml_fila(); end if;

  -- El id en mayúsculas y con espacios se guarda limpio; un texto vacío es el Principal.
  r := pg_temp.eml_corre(gestor, pg_temp.eml_guardar('  ' || upper(v_var::text) || ' ', 'solo_logo', v_ver));
  if r ? 'error' then raise exception 'el id en mayúsculas no se guardó: %', r; end if;
  if jsonb_path_query_first(pg_temp.eml_fila(), '$.menu_logo') is distinct from to_jsonb(v_var::text) then
    raise exception 'el id no quedó en minúsculas: %', pg_temp.eml_fila();
  end if;
end $$;
rollback;

-- @test menú lateral: empresa_guardar_ajustes no acepta menu_logo ni menu_mostrar (M5)
begin;
do $$
declare
  gestor uuid := pg_temp.eml_persona(array['empresa.ajustes.gestionar']);
  antes jsonb := pg_temp.eml_fila(); v_ver timestamptz := pg_temp.eml_version();
begin
  perform pg_temp.eml_da_error('la RPC de Empresa con el logo del menú', pg_temp.eml_corre(gestor,
      format('select to_jsonb(public.empresa_guardar_ajustes(%L::jsonb, %L::timestamptz))', '{"menu_logo": "oscuro"}', v_ver)),
    'P0001', 'El dato «menu_logo» no se cambia desde los ajustes de la empresa.');
  perform pg_temp.eml_da_error('la RPC de Empresa con lo que muestra el menú', pg_temp.eml_corre(gestor,
      format('select to_jsonb(public.empresa_guardar_ajustes(%L::jsonb, %L::timestamptz))', '{"menu_mostrar": "solo_logo"}', v_ver)),
    'P0001', 'El dato «menu_mostrar» no se cambia desde los ajustes de la empresa.');
  if pg_temp.eml_fila() is distinct from antes then raise exception 'la fila cambió: % → %', antes, pg_temp.eml_fila(); end if;
end $$;
rollback;

-- @test menú lateral: la RPC lleva prosecdef con search_path vacío, execute para authenticated y no para anon ni PUBLIC; ajustes_acceso sigue para anon (M6)
do $$
declare v_p record;
begin
  select p.prosecdef, p.proconfig,
         has_function_privilege('authenticated', p.oid, 'execute') as auth_ejecuta,
         has_function_privilege('anon', p.oid, 'execute') as anon_ejecuta,
         exists (select 1 from aclexplode(p.proacl) a where a.grantee = 0 and a.privilege_type = 'EXECUTE') as public_ejecuta
    into v_p
    from pg_proc p where p.oid = 'public.empresa_guardar_menu_lateral(text, text, timestamptz)'::regprocedure;
  if not v_p.prosecdef then raise exception 'la RPC no lleva prosecdef'; end if;
  if v_p.proconfig is distinct from array['search_path=""'] then raise exception 'la RPC no fija search_path vacío: %', v_p.proconfig; end if;
  if not v_p.auth_ejecuta then raise exception 'authenticated no puede ejecutar la RPC'; end if;
  if v_p.anon_ejecuta then raise exception 'anon puede ejecutar la RPC'; end if;
  if v_p.public_ejecuta then raise exception 'PUBLIC puede ejecutar la RPC'; end if;

  select p.prosecdef, p.proconfig,
         has_function_privilege('anon', p.oid, 'execute') as anon_ejecuta,
         has_function_privilege('authenticated', p.oid, 'execute') as auth_ejecuta,
         exists (select 1 from aclexplode(p.proacl) a where a.grantee = 0 and a.privilege_type = 'EXECUTE') as public_ejecuta
    into v_p
    from pg_proc p where p.oid = 'web.ajustes_acceso()'::regprocedure;
  if not v_p.prosecdef or v_p.proconfig is distinct from array['search_path=""'] then raise exception 'ajustes_acceso perdió definer o search_path: %', v_p; end if;
  if not v_p.anon_ejecuta or not v_p.auth_ejecuta then raise exception 'ajustes_acceso perdió el execute de anon o authenticated: %', v_p; end if;
  if v_p.public_ejecuta then raise exception 'PUBLIC puede ejecutar ajustes_acceso'; end if;
end $$;

-- @test menú lateral: ajustes_acceso lo da resuelto, igual a anon y a authenticated: de fábrica, la oscura, una variante y la oscura sin archivo (M7)
begin;
do $$
declare
  quien uuid := pg_temp.eml_persona(array['leads.ver']);
  v_var uuid := pg_temp.eml_variante(3);
  v_otra uuid := pg_temp.eml_variante(4);
  v_ruta text := (select l.ruta from public.logos_empresa l where l.id = v_otra);
  r jsonb; c record;
begin
  update public.ajustes_empresa set menu_logo = null, menu_mostrar = 'logo_y_nombre', logo_oscuro_ruta = 'logos/oscuro-eml.png' where id = 1;
  for c in select * from (values (null::uuid, 'anon'), (quien, 'authenticated')) t(persona, rol) loop
    r := pg_temp.eml_acceso(c.persona);
    if jsonb_path_query_first(r, '$.menu_logo_ruta') is distinct from 'null'::jsonb
       or jsonb_path_query_first(r, '$.menu_mostrar') is distinct from '"logo_y_nombre"'::jsonb then
      raise exception '% de fábrica leyó %', c.rol, r;
    end if;
  end loop;

  update public.ajustes_empresa set menu_logo = 'oscuro', menu_mostrar = 'solo_logo' where id = 1;
  for c in select * from (values (null::uuid, 'anon'), (quien, 'authenticated')) t(persona, rol) loop
    r := pg_temp.eml_acceso(c.persona);
    if jsonb_path_query_first(r, '$.menu_logo_ruta') is distinct from '"logos/oscuro-eml.png"'::jsonb
       or jsonb_path_query_first(r, '$.menu_mostrar') is distinct from '"solo_logo"'::jsonb then
      raise exception '% con la oscura leyó %', c.rol, r;
    end if;
  end loop;

  update public.ajustes_empresa set menu_logo = v_var::text where id = 1;
  for c in select * from (values (null::uuid, 'anon'), (quien, 'authenticated')) t(persona, rol) loop
    r := pg_temp.eml_acceso(c.persona);
    if jsonb_path_query_first(r, '$.menu_logo_ruta') is distinct from
       to_jsonb((select l.ruta from public.logos_empresa l where l.id = v_var)) then
      raise exception '% con la variante leyó %', c.rol, r;
    end if;
    if jsonb_path_query_first(r, '$.menu_logo_ruta') = to_jsonb(v_ruta) then raise exception '% leyó la ruta de otra variante: %', c.rol, r; end if;
  end loop;

  -- «Para fondo oscuro» vaciada en Identidad: nula, y vale el Principal.
  update public.ajustes_empresa set menu_logo = 'oscuro', logo_oscuro_ruta = null where id = 1;
  for c in select * from (values (null::uuid, 'anon'), (quien, 'authenticated')) t(persona, rol) loop
    r := pg_temp.eml_acceso(c.persona);
    if jsonb_path_query_first(r, '$.menu_logo_ruta') is distinct from 'null'::jsonb then raise exception '% con la oscura vaciada leyó %', c.rol, r; end if;
  end loop;
end $$;
rollback;

-- @test menú lateral: quitar la variante elegida la vuelve nula y mueve la versión; quitar otra no la toca (M8)
begin;
do $$
declare
  gestor uuid := pg_temp.eml_persona(array['empresa.ajustes.gestionar']);
  v_elegida uuid := pg_temp.eml_variante(5);
  v_otra uuid := pg_temp.eml_variante(6);
  v_vieja timestamptz := '2026-01-01 00:00:00+00'; r jsonb; f jsonb;
begin
  -- La elegida con una versión de antes (sin el trigger, que la pondría en now()): quitar tiene que moverla.
  alter table public.ajustes_empresa disable trigger trg_actualizado_en;
  update public.ajustes_empresa set menu_logo = v_elegida::text, actualizado_en = v_vieja, actualizado_por = null where id = 1;
  alter table public.ajustes_empresa enable trigger trg_actualizado_en;

  r := pg_temp.eml_corre(gestor, format('select public.logo_variante_quitar(%L, %L)', v_otra,
    (select l.actualizado_en from public.logos_empresa l where l.id = v_otra)));
  if r ? 'error' then raise exception 'quitar la otra falló: %', r; end if;
  f := pg_temp.eml_fila();
  if jsonb_path_query_first(f, '$.menu_logo') is distinct from to_jsonb(v_elegida::text)
     or (f ->> 'actualizado_en')::timestamptz is distinct from v_vieja then
    raise exception 'quitar otra variante tocó el menú: %', f;
  end if;

  r := pg_temp.eml_corre(gestor, format('select public.logo_variante_quitar(%L, %L)', v_elegida,
    (select l.actualizado_en from public.logos_empresa l where l.id = v_elegida)));
  if r ? 'error' then raise exception 'quitar la elegida falló: %', r; end if;
  f := pg_temp.eml_fila();
  if jsonb_path_query_first(f, '$.menu_logo') is distinct from 'null'::jsonb then raise exception 'el menú sigue con la quitada: %', f; end if;
  if (f ->> 'actualizado_en')::timestamptz is not distinct from v_vieja then raise exception 'quitar no movió la versión: %', f; end if;
  if (f ->> 'actualizado_por')::uuid is distinct from gestor then raise exception 'actualizado_por no es quien quitó: %', f; end if;
end $$;
rollback;

-- @test menú lateral: logo_variante_usos dice menu_lateral sólo de la variante elegida (M9)
begin;
do $$
declare
  gestor uuid := pg_temp.eml_persona(array['empresa.ajustes.gestionar']);
  v_elegida uuid := pg_temp.eml_variante(7);
  v_otra uuid := pg_temp.eml_variante(8);
begin
  update public.ajustes_empresa set menu_logo = v_elegida::text where id = 1;
  if jsonb_path_query_first(pg_temp.eml_corre(gestor, format('select public.logo_variante_usos(%L)', v_elegida)), '$.menu_lateral')
     is distinct from 'true'::jsonb then
    raise exception 'la elegida no dice menu_lateral';
  end if;
  if jsonb_path_query_first(pg_temp.eml_corre(gestor, format('select public.logo_variante_usos(%L)', v_otra)), '$.menu_lateral')
     is distinct from 'false'::jsonb then
    raise exception 'la otra dice menu_lateral';
  end if;
  update public.ajustes_empresa set menu_logo = 'oscuro' where id = 1;
  if jsonb_path_query_first(pg_temp.eml_corre(gestor, format('select public.logo_variante_usos(%L)', v_elegida)), '$.menu_lateral')
     is distinct from 'false'::jsonb then
    raise exception 'la elegida sigue diciendo menu_lateral con la oscura';
  end if;
end $$;
rollback;
