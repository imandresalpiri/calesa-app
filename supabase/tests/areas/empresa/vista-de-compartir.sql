-- La vista por defecto de compartir (docs/GLOSARIO.md › «Vista por defecto de compartir»): la de la empresa en `ajustes_empresa.compartir_vista`,
-- escrita por `empresa_guardar_vista_de_compartir()`, y la de cada persona en `preferencias_usuario` (clave `compartir.vista`).
-- Corre en PGlite (`pnpm db:probar`, después de la lista fija). Cada bloque arma su terreno (sus personas, sin la dueña de otro archivo) y revierte.
--
-- Qué asegura:
--   V1. Permiso: sin empresa.ajustes.gestionar, 42501 y nada cambia; con el permiso, cambia; una cuenta bloqueada, el 42501 de assert_activo.
--   V2. Guarda: el valor, la versión nueva (la que devuelve) y actualizado_por.
--   V3. Versión: la de antes de otro guardado da PT409 con quién y cuándo («desde otra ventana» si fue la misma persona); sin versión, el aviso
--       de recargar; nada cambia.
--   V4. Valores: una vista que no existe o nula da 22023 con hint vista.
--   V5. Separación: empresa_guardar_ajustes() no la acepta.
--   V6. Definición: prosecdef, search_path vacío, execute para authenticated y no para anon ni PUBLIC.
--   V7. Lectura: authenticated la lee; la de fábrica es imagen.
--   V8. La preferencia: compartir.vista admite "imagen", "texto" y "pdf"; otro valor viola su check.

-- Una persona activa con un rol propio y esas claves (todos los orígenes).
create or replace function pg_temp.evc_persona(p_claves text[], p_nombre text default '') returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid(); v_rol uuid; c text;
begin
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  update public.perfiles set nombre = p_nombre, invitacion_aceptada_en = now() where id = v_id;
  -- El primero en una base vacía nace dueño: sólo el rol de la prueba.
  delete from public.usuarios_roles where usuario_id = v_id;
  insert into public.roles (clave, nombre) values ('evc_' || substr(v_id::text, 1, 8), 'EVC ' || substr(v_id::text, 1, 8)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (v_id, v_rol, true);
  foreach c in array p_claves loop
    insert into public.roles_permisos (rol_id, permiso_clave, alcance) values (v_rol, c, 'todos');
  end loop;
  return v_id;
end $f$;

-- Corre un SQL como esa persona (authenticated) y devuelve su resultado, o {error, mensaje, hint} si falla.
create or replace function pg_temp.evc_corre(p_quien uuid, p_sql text) returns jsonb language plpgsql as $f$
declare v jsonb; v_e text; v_m text; v_h text;
begin
  perform set_config('request.jwt.claim.sub', p_quien::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_quien, 'role', 'authenticated')::text, true);
  set local role authenticated;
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

-- La llamada a la RPC, como texto para evc_corre.
create or replace function pg_temp.evc_guardar(p_vista text, p_version timestamptz) returns text language sql as $f$
  select format('select to_jsonb(public.empresa_guardar_vista_de_compartir(%s, %s))',
    coalesce(quote_literal(p_vista), 'null'), coalesce(quote_literal(p_version) || '::timestamptz', 'null'))
$f$;

-- Da ese error (sqlstate y mensaje exactos; el hint, si se pide).
create or replace function pg_temp.evc_da_error(p_que text, p_r jsonb, p_estado text, p_mensaje text, p_hint text default null) returns void language plpgsql as $f$
begin
  if p_r ->> 'error' is distinct from p_estado or p_r ->> 'mensaje' is distinct from p_mensaje
     or (p_hint is not null and p_r ->> 'hint' is distinct from p_hint) then
    raise exception '%: debía dar % «%» (hint %) y dio %', p_que, p_estado, p_mensaje, p_hint, p_r;
  end if;
end $f$;

-- La vista, la versión y quién la cambió, tal como están.
create or replace function pg_temp.evc_fila() returns jsonb language sql as $f$
  select jsonb_build_object('compartir_vista', e.compartir_vista, 'actualizado_en', e.actualizado_en, 'actualizado_por', e.actualizado_por)
  from public.ajustes_empresa e where e.id = 1
$f$;

create or replace function pg_temp.evc_version() returns timestamptz language sql as $f$
  select e.actualizado_en from public.ajustes_empresa e where e.id = 1
$f$;

-- @test vista de compartir: sólo empresa.ajustes.gestionar la cambia; sin la clave o con la cuenta bloqueada no (V1)
begin;
do $$
declare
  antes jsonb := pg_temp.evc_fila(); v_ver timestamptz := pg_temp.evc_version();
  sin_clave uuid; gestor uuid; bloqueada uuid; r jsonb;
begin
  sin_clave := pg_temp.evc_persona(array['cotizaciones.ver', 'empresa.tipos_cambio.gestionar']);
  gestor := pg_temp.evc_persona(array['empresa.ajustes.gestionar']);
  bloqueada := pg_temp.evc_persona(array['empresa.ajustes.gestionar']);
  update public.perfiles set bloqueado = true where id = bloqueada;

  perform pg_temp.evc_da_error('sin la clave', pg_temp.evc_corre(sin_clave, pg_temp.evc_guardar('texto', v_ver)),
    '42501', 'No tienes el permiso «empresa.ajustes.gestionar».');
  perform pg_temp.evc_da_error('una cuenta bloqueada', pg_temp.evc_corre(bloqueada, pg_temp.evc_guardar('texto', v_ver)),
    '42501', 'Tu cuenta está bloqueada o dada de baja.');
  if pg_temp.evc_fila() is distinct from antes then raise exception 'sin el permiso la fila cambió: % → %', antes, pg_temp.evc_fila(); end if;

  r := pg_temp.evc_corre(gestor, pg_temp.evc_guardar('texto', v_ver));
  if r ? 'error' then raise exception 'con la clave debía guardar y dio %', r; end if;
  if pg_temp.evc_fila() ->> 'compartir_vista' is distinct from 'texto' then
    raise exception 'con la clave no quedó guardada: %', pg_temp.evc_fila();
  end if;
end $$;
rollback;

-- @test vista de compartir: quien gestiona los ajustes la guarda, la versión se mueve y la devuelve, con actualizado_por (V2)
begin;
do $$
declare
  gestor uuid := pg_temp.evc_persona(array['empresa.ajustes.gestionar']);
  v_ver timestamptz := pg_temp.evc_version(); r jsonb; f jsonb;
begin
  r := pg_temp.evc_corre(gestor, pg_temp.evc_guardar('pdf', v_ver));
  if r ? 'error' then raise exception 'quien gestiona no pudo guardar: %', r; end if;
  f := pg_temp.evc_fila();
  if f ->> 'compartir_vista' is distinct from 'pdf' then raise exception 'la vista no es pdf: %', f; end if;
  if (f ->> 'actualizado_en')::timestamptz is not distinct from v_ver then raise exception 'la versión no se movió: %', f; end if;
  if (r #>> '{}')::timestamptz is distinct from (f ->> 'actualizado_en')::timestamptz then
    raise exception 'devolvió % y la versión es %', r, f ->> 'actualizado_en';
  end if;
  if (f ->> 'actualizado_por')::uuid is distinct from gestor then raise exception 'actualizado_por no es quien guardó: %', f; end if;
end $$;
rollback;

-- @test vista de compartir: con una versión vieja da PT409 con quién y cuándo, «desde otra ventana» si fue la misma persona; sin versión pide recargar (V3)
begin;
do $$
declare
  ana uuid := pg_temp.evc_persona(array['empresa.ajustes.gestionar'], 'Ana Prueba');
  teo uuid := pg_temp.evc_persona(array['empresa.ajustes.gestionar'], '  ');
  v_vieja timestamptz := pg_temp.evc_version(); r jsonb; despues jsonb;
begin
  r := pg_temp.evc_corre(ana, pg_temp.evc_guardar('texto', v_vieja));
  if r ? 'error' then raise exception 'el primer guardado falló: %', r; end if;
  despues := pg_temp.evc_fila();

  -- Otra persona con la versión de antes: el nombre de quien cambió y cuándo (recién: «hace un momento»).
  perform pg_temp.evc_da_error('teo con la versión vieja', pg_temp.evc_corre(teo, pg_temp.evc_guardar('pdf', v_vieja)),
    'PT409', 'Ana Prueba cambió los ajustes de la empresa hace un momento.');
  -- La misma persona desde otra ventana.
  perform pg_temp.evc_da_error('ana con la versión vieja', pg_temp.evc_corre(ana, pg_temp.evc_guardar('pdf', v_vieja)),
    'PT409', 'Cambiaste los ajustes de la empresa hace un momento desde otra ventana. Recarga para seguir desde ahí.');
  perform pg_temp.evc_da_error('sin versión', pg_temp.evc_corre(ana, pg_temp.evc_guardar('pdf', null)),
    'P0001', 'Falta la versión que tenías en pantalla. Recarga e intenta de nuevo.');
  if pg_temp.evc_fila() is distinct from despues then raise exception 'un guardado rechazado cambió la fila: % → %', despues, pg_temp.evc_fila(); end if;

  -- Quien cambió sin nombre: «Otra persona». En una transacción la versión no se mueve dos veces (now()): se pone a mano quién cambió.
  update public.ajustes_empresa set actualizado_por = teo where id = 1;
  perform pg_temp.evc_da_error('ana tras teo sin nombre', pg_temp.evc_corre(ana, pg_temp.evc_guardar('imagen', v_vieja)),
    'PT409', 'Otra persona cambió los ajustes de la empresa hace un momento.');
end $$;
rollback;

-- @test vista de compartir: una vista que no existe o nula da 22023 con hint vista, y nada cambia (V4)
begin;
do $$
declare
  gestor uuid := pg_temp.evc_persona(array['empresa.ajustes.gestionar']);
  antes jsonb := pg_temp.evc_fila(); v_ver timestamptz := pg_temp.evc_version();
begin
  perform pg_temp.evc_da_error('video', pg_temp.evc_corre(gestor, pg_temp.evc_guardar('video', v_ver)),
    '22023', 'Elige imagen, texto o PDF.', 'vista');
  perform pg_temp.evc_da_error('nula', pg_temp.evc_corre(gestor, pg_temp.evc_guardar(null, v_ver)),
    '22023', 'Elige imagen, texto o PDF.', 'vista');
  if pg_temp.evc_fila() is distinct from antes then raise exception 'un valor rechazado cambió la fila: % → %', antes, pg_temp.evc_fila(); end if;
end $$;
rollback;

-- @test vista de compartir: empresa_guardar_ajustes no la acepta (V5)
begin;
do $$
declare
  gestor uuid := pg_temp.evc_persona(array['empresa.ajustes.gestionar']);
  antes jsonb := pg_temp.evc_fila(); v_ver timestamptz := pg_temp.evc_version();
begin
  perform pg_temp.evc_da_error('la RPC de Empresa con la vista', pg_temp.evc_corre(gestor,
      format('select to_jsonb(public.empresa_guardar_ajustes(%L::jsonb, %L::timestamptz))', '{"compartir_vista": "texto"}', v_ver)),
    'P0001', 'El dato «compartir_vista» no se cambia desde los ajustes de la empresa.');
  if pg_temp.evc_fila() is distinct from antes then raise exception 'la fila cambió: % → %', antes, pg_temp.evc_fila(); end if;
end $$;
rollback;

-- @test vista de compartir: la RPC lleva prosecdef con search_path vacío, execute para authenticated y no para anon ni PUBLIC (V6)
do $$
declare v_p record;
begin
  select p.prosecdef, p.proconfig,
         has_function_privilege('authenticated', p.oid, 'execute') as auth_ejecuta,
         has_function_privilege('anon', p.oid, 'execute') as anon_ejecuta,
         exists (select 1 from aclexplode(p.proacl) a where a.grantee = 0 and a.privilege_type = 'EXECUTE') as public_ejecuta
    into v_p
    from pg_proc p where p.oid = 'public.empresa_guardar_vista_de_compartir(text, timestamptz)'::regprocedure;
  if not v_p.prosecdef then raise exception 'la RPC no lleva prosecdef'; end if;
  if v_p.proconfig is distinct from array['search_path=""'] then raise exception 'la RPC no fija search_path vacío: %', v_p.proconfig; end if;
  if not v_p.auth_ejecuta then raise exception 'authenticated no puede ejecutar la RPC'; end if;
  if v_p.anon_ejecuta then raise exception 'anon puede ejecutar la RPC'; end if;
  if v_p.public_ejecuta then raise exception 'PUBLIC puede ejecutar la RPC'; end if;
end $$;

-- @test vista de compartir: authenticated la lee y la de fábrica es imagen (V7)
begin;
do $$
declare r jsonb;
begin
  r := pg_temp.evc_corre(pg_temp.evc_persona(array['leads.ver']),
    'select to_jsonb(e.compartir_vista) from public.ajustes_empresa e where e.id = 1');
  if r #>> '{}' is distinct from 'imagen' then raise exception 'authenticated debía leer imagen y leyó %', r; end if;
end $$;
rollback;

-- @test vista de compartir: la preferencia compartir.vista admite imagen, texto y pdf, y otro valor viola su check (V8)
begin;
do $$
declare
  gestor uuid := pg_temp.evc_persona(array['leads.ver']);
  v_estado text; v_restriccion text; v text;
begin
  foreach v in array array['"imagen"', '"texto"', '"pdf"'] loop
    insert into public.preferencias_usuario (usuario_id, clave, valor) values (gestor, 'compartir.vista', v::jsonb)
      on conflict (usuario_id, clave) do update set valor = excluded.valor;
  end loop;
  begin
    update public.preferencias_usuario set valor = '"video"' where usuario_id = gestor and clave = 'compartir.vista';
    raise exception 'la preferencia aceptó "video"';
  exception when check_violation then
    get stacked diagnostics v_estado = returned_sqlstate, v_restriccion = constraint_name;
    if v_restriccion <> 'preferencias_compartir_vista_valida' then raise exception 'violó % y no el check de la vista', v_restriccion; end if;
  end;
  begin
    update public.preferencias_usuario set valor = 'true' where usuario_id = gestor and clave = 'compartir.vista';
    raise exception 'la preferencia aceptó true';
  exception when check_violation then null;
  end;
end $$;
rollback;
