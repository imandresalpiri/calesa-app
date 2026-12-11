-- La lista de «Agregar vehículos» de una declaración (T917): `declaracion_vehiculos_para_elegir()`. No depende de otro archivo (`SOLO=areas/aduana/para-elegir.sql`).
-- Los ayudantes son copia de `composicion.sql`. Cada bloque abre su transacción y la revierte.
--
-- Qué asegura:
--   E1. Sin buscar, sólo los de fases que permiten aduana, por (fase_desde desc, id desc); con «sólo sin declaración» quedan fuera los de otra declaración y
--       siguen los de la propia; sin ella salen con el número de la otra.
--   E2. Por cursor (desde, id): dos páginas sin repetir ni saltar; hay_mas dice si queda otra; el tope se acota a 20; un cursor a medias, 22023 cursor.
--   E3. Buscando, todos los del origen por título, VIN o lote (también los de una fase sin aduana, con permite_aduana falso); `%` y `_` se toman literales.
--   E4. Corre como quien llama: sin logistica.ver del origen o sin vehiculos.ver, vacío; anon no la ejecuta.
--   E5. Con alcance «propios», sólo los que creó (sin buscar y buscando); al buscar no salen las subastas no ganadas.

-- La primera cuenta de una base vacía queda dueña (con `SOLO=`): una de relleno antes, para que ninguna de la prueba lo sea.
create or replace function pg_temp.adpe_persona(p_concesiones text[], p_alcance text default 'todos') returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid(); v_rol uuid; c text;
begin
  if not exists (select 1 from auth.users) then
    insert into auth.users (id, email, raw_app_meta_data) values (gen_random_uuid(), 'relleno-adu@ejemplo.com', '{"invitado": true}');
  end if;
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  insert into public.roles (clave, nombre) values ('adu_' || substr(v_id::text, 1, 8), 'adu ' || substr(v_id::text, 1, 8)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (v_id, v_rol, true);
  foreach c in array p_concesiones loop
    insert into public.roles_permisos (rol_id, permiso_clave, origen_id, alcance)
    values (v_rol, split_part(c, '@', 1), nullif(split_part(c, '@', 2), '')::uuid, p_alcance::public.alcance_permiso);
  end loop;
  return v_id;
end $f$;

-- Un origen `manual` con la regla `aduana` encendida, una fase que permite aduana (con v1, v2, v3) y otra que no (con v4); otro origen, sin la regla aduana, con w.
create or replace function pg_temp.adpe_terreno() returns jsonb language plpgsql as $f$
declare o uuid; o2 uuid; fl uuid; fa uuid; fb uuid; v1 uuid; v2 uuid; v3 uuid; v4 uuid; w uuid; s text := substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);
begin
  insert into public.origenes (clave, nombre, tipo) values ('adu_' || s, 'adu origen ' || s, 'manual') returning id into o;
  insert into public.origenes (clave, nombre, tipo) values ('adu2_' || s, 'adu origen 2 ' || s, 'manual') returning id into o2;
  select id into fl from public.flujos where origen_id = o;
  insert into public.flujos_reglas (flujo_id, regla, activa) values (fl, 'aduana', true)
    on conflict (flujo_id, regla) do update set activa = true;
  insert into public.fases (flujo_id, nombre, orden, es_inicial, permite_aduana) values (fl, 'adu en aduana', 1, true, true) returning id into fa;
  insert into public.fases (flujo_id, nombre, orden, permite_aduana) values (fl, 'adu sin aduana', 2, false) returning id into fb;
  insert into public.vehiculos (origen_id, titulo, fase_id) values (o, 'adu v1', fa) returning id into v1;
  insert into public.vehiculos (origen_id, titulo, fase_id) values (o, 'adu v2', fa) returning id into v2;
  insert into public.vehiculos (origen_id, titulo, fase_id) values (o, 'adu v3', fa) returning id into v3;
  insert into public.vehiculos (origen_id, titulo, fase_id) values (o, 'adu v4', fb) returning id into v4;
  insert into public.vehiculos (origen_id, titulo) values (o2, 'adu w') returning id into w;
  return jsonb_build_object('o', o, 'o2', o2, 'flujo', fl, 'fase', fa, 'fase_no', fb, 'v1', v1, 'v2', v2, 'v3', v3, 'v4', v4, 'w', w);
end $f$;

-- Corre `p_sql` como `p_quien` (authenticated): el jsonb que devuelve, o `{error, mensaje, hint}`.
create or replace function pg_temp.adpe_corre(p_quien uuid, p_sql text) returns jsonb language plpgsql as $f$
declare v jsonb; v_m text; v_e text; v_h text;
begin
  perform set_config('request.jwt.claim.sub', p_quien::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  set local role authenticated;
  begin
    execute p_sql into v;
  exception when others then
    get stacked diagnostics v_m = message_text, v_e = returned_sqlstate, v_h = pg_exception_hint;
    reset role;
    return jsonb_build_object('error', v_e, 'mensaje', v_m, 'hint', nullif(v_h, ''));
  end;
  reset role;
  return coalesce(v, '{}'::jsonb);
end $f$;

create or replace function pg_temp.adpe_lista(p_quien uuid, p_declaracion uuid, p_origen uuid, p_extra text default '') returns jsonb language plpgsql as $f$
begin
  return pg_temp.adpe_corre(p_quien, format('select public.declaracion_vehiculos_para_elegir(%L, %L%s)', p_declaracion, p_origen, p_extra));
end $f$;

create or replace function pg_temp.adpe_ids(p jsonb) returns uuid[] language sql as $f$
  select coalesce(array_agg((x.v ->> 'id')::uuid order by x.k), '{}') from jsonb_array_elements(p -> 'vehiculos') with ordinality as x(v, k);
$f$;

-- v1 es el que entró antes a su fase y v3 el último; v2 va en la declaración propia y v3 en otra.
create or replace function pg_temp.adpe_escena() returns jsonb language plpgsql as $f$
declare t jsonb := pg_temp.adpe_terreno(); mia uuid; otra uuid;
begin
  update public.vehiculos set fase_desde = now() - interval '3 days', vin = 'ADVN0000000000001', lote = 'ADU-LOTE-1' where id = (t ->> 'v1')::uuid;
  update public.vehiculos set fase_desde = now() - interval '2 days' where id = (t ->> 'v2')::uuid;
  update public.vehiculos set fase_desde = now() - interval '1 day' where id = (t ->> 'v3')::uuid;
  insert into public.declaraciones_aduana (numero) values ('ADU-MIA') returning id into mia;
  insert into public.declaraciones_aduana (numero) values ('ADU-OTRA') returning id into otra;
  insert into public.declaraciones_vehiculos (declaracion_id, vehiculo_id) values (mia, (t ->> 'v2')::uuid), (otra, (t ->> 'v3')::uuid);
  return t || jsonb_build_object('mia', mia, 'otra', otra,
    'quien', pg_temp.adpe_persona(array['logistica.aduana.gestionar', 'logistica.ver@' || (t ->> 'o'), 'vehiculos.ver@' || (t ->> 'o')]));
end $f$;

-- @test E1 sin buscar: fases de aduana, orden y «sólo sin declaración»
begin;
do $$
declare t jsonb := pg_temp.adpe_escena(); r jsonb; v1 uuid := (t ->> 'v1')::uuid; v2 uuid := (t ->> 'v2')::uuid; v3 uuid := (t ->> 'v3')::uuid;
begin
  r := pg_temp.adpe_lista((t ->> 'quien')::uuid, (t ->> 'mia')::uuid, (t ->> 'o')::uuid);
  assert pg_temp.adpe_ids(r) = array[v2, v1], 'sólo sin declaración: ' || r::text;
  assert r -> 'vehiculos' -> 0 ->> 'declaracion_id' = t ->> 'mia', 'el de la propia dice cuál: ' || r::text;
  assert (r ->> 'hay_mas') = 'false', r::text;
  r := pg_temp.adpe_lista((t ->> 'quien')::uuid, (t ->> 'mia')::uuid, (t ->> 'o')::uuid, ', p_solo_sin_declaracion := false');
  assert pg_temp.adpe_ids(r) = array[v3, v2, v1], 'con todos: ' || r::text;
  assert r -> 'vehiculos' -> 0 ->> 'declaracion' = 'ADU-OTRA', r::text;
  assert (r -> 'vehiculos' -> 2 -> 'declaracion') = 'null'::jsonb, r::text;
  assert r -> 'vehiculos' -> 2 ->> 'fase' = 'adu en aduana' and (r -> 'vehiculos' -> 2 ->> 'permite_aduana') = 'true', r::text;
end $$;
rollback;

-- @test E2 el cursor, el tope y el cursor a medias
begin;
do $$
declare t jsonb := pg_temp.adpe_escena(); r jsonb; r2 jsonb; ultima jsonb; v1 uuid := (t ->> 'v1')::uuid; v2 uuid := (t ->> 'v2')::uuid; v3 uuid := (t ->> 'v3')::uuid;
begin
  r := pg_temp.adpe_lista((t ->> 'quien')::uuid, (t ->> 'mia')::uuid, (t ->> 'o')::uuid, ', p_solo_sin_declaracion := false, p_tope := 2');
  assert pg_temp.adpe_ids(r) = array[v3, v2] and (r ->> 'hay_mas') = 'true', r::text;
  ultima := r -> 'vehiculos' -> 1;
  r2 := pg_temp.adpe_lista((t ->> 'quien')::uuid, (t ->> 'mia')::uuid, (t ->> 'o')::uuid,
    format(', p_solo_sin_declaracion := false, p_tope := 2, p_desde := %L, p_id := %L', ultima ->> 'desde', ultima ->> 'id'));
  assert pg_temp.adpe_ids(r2) = array[v1] and (r2 ->> 'hay_mas') = 'false', r2::text;
  insert into public.vehiculos (origen_id, titulo, fase_id) select (t ->> 'o')::uuid, 'adu más ' || n, (t ->> 'fase')::uuid from generate_series(1, 25) n;
  r := pg_temp.adpe_lista((t ->> 'quien')::uuid, (t ->> 'mia')::uuid, (t ->> 'o')::uuid, ', p_tope := 1000');
  assert jsonb_array_length(r -> 'vehiculos') = 20 and (r ->> 'hay_mas') = 'true', 'tope: ' || jsonb_array_length(r -> 'vehiculos');
  r := pg_temp.adpe_lista((t ->> 'quien')::uuid, (t ->> 'mia')::uuid, (t ->> 'o')::uuid, format(', p_desde := %L', now()));
  assert r ->> 'error' = '22023' and r ->> 'hint' = 'cursor', r::text;
end $$;
rollback;

-- @test E3 buscar por título, VIN o lote, también fuera de las fases de aduana
begin;
do $$
declare t jsonb := pg_temp.adpe_escena(); r jsonb; v1 uuid := (t ->> 'v1')::uuid; v4 uuid := (t ->> 'v4')::uuid;
begin
  r := pg_temp.adpe_lista((t ->> 'quien')::uuid, (t ->> 'mia')::uuid, (t ->> 'o')::uuid, ', p_buscar := ''vn000''');
  assert pg_temp.adpe_ids(r) = array[v1], 'por VIN: ' || r::text;
  r := pg_temp.adpe_lista((t ->> 'quien')::uuid, (t ->> 'mia')::uuid, (t ->> 'o')::uuid, ', p_buscar := ''lote-1''');
  assert pg_temp.adpe_ids(r) = array[v1], 'por lote: ' || r::text;
  r := pg_temp.adpe_lista((t ->> 'quien')::uuid, (t ->> 'mia')::uuid, (t ->> 'o')::uuid, ', p_buscar := ''adu v4''');
  assert pg_temp.adpe_ids(r) = array[v4] and (r -> 'vehiculos' -> 0 ->> 'permite_aduana') = 'false', 'sin aduana: ' || r::text;
  r := pg_temp.adpe_lista((t ->> 'quien')::uuid, (t ->> 'mia')::uuid, (t ->> 'o')::uuid, ', p_buscar := ''adu v3''');
  assert pg_temp.adpe_ids(r) = '{}', 'el de otra declaración, fuera: ' || r::text;
  r := pg_temp.adpe_lista((t ->> 'quien')::uuid, (t ->> 'mia')::uuid, (t ->> 'o')::uuid, ', p_buscar := ''adu_v%''');
  assert pg_temp.adpe_ids(r) = '{}', 'los comodines son literales: ' || r::text;
end $$;
rollback;

-- @test E4 como quien llama: sin las claves, vacío; anon no la ejecuta
begin;
do $$
declare t jsonb := pg_temp.adpe_escena(); r jsonb; sin_logistica uuid; sin_vehiculos uuid;
begin
  sin_logistica := pg_temp.adpe_persona(array['logistica.aduana.gestionar', 'vehiculos.ver@' || (t ->> 'o')]);
  sin_vehiculos := pg_temp.adpe_persona(array['logistica.aduana.gestionar', 'logistica.ver@' || (t ->> 'o')]);
  r := pg_temp.adpe_lista(sin_logistica, (t ->> 'mia')::uuid, (t ->> 'o')::uuid);
  assert pg_temp.adpe_ids(r) = '{}' and (r ->> 'hay_mas') = 'false', r::text;
  r := pg_temp.adpe_lista(sin_vehiculos, (t ->> 'mia')::uuid, (t ->> 'o')::uuid);
  assert pg_temp.adpe_ids(r) = '{}', r::text;
  assert not has_function_privilege('anon', 'public.declaracion_vehiculos_para_elegir(uuid, uuid, text, boolean, timestamptz, uuid, integer)', 'execute');
  assert (select not p.prosecdef from pg_proc p where p.oid = 'public.declaracion_vehiculos_para_elegir(uuid, uuid, text, boolean, timestamptz, uuid, integer)'::regprocedure),
    'es de lectura y corre como quien la llama';
end $$;
rollback;

-- @test E5 con alcance propios: sólo lo que creó quien llama, sin buscar y buscando; una subasta no ganada no sale
begin;
do $$
declare t jsonb := pg_temp.adpe_escena(); r jsonb; yo uuid;
begin
  yo := pg_temp.adpe_persona(array['logistica.aduana.gestionar', 'logistica.ver@' || (t ->> 'o'), 'vehiculos.ver@' || (t ->> 'o')], 'propios');
  r := pg_temp.adpe_lista(yo, (t ->> 'mia')::uuid, (t ->> 'o')::uuid);
  assert pg_temp.adpe_ids(r) = '{}', r::text;
  r := pg_temp.adpe_lista(yo, (t ->> 'mia')::uuid, (t ->> 'o')::uuid, ', ''adu''');
  assert pg_temp.adpe_ids(r) = '{}', r::text;
  update public.vehiculos set creado_por = yo where id = (t ->> 'v1')::uuid;
  r := pg_temp.adpe_lista(yo, (t ->> 'mia')::uuid, (t ->> 'o')::uuid);
  assert pg_temp.adpe_ids(r) = array[(t ->> 'v1')::uuid], r::text;
  r := pg_temp.adpe_lista(yo, (t ->> 'mia')::uuid, (t ->> 'o')::uuid, ', ''adu''');
  assert pg_temp.adpe_ids(r) = array[(t ->> 'v1')::uuid], r::text;
  -- Sin los triggers: la situación se deriva de la subasta de la fase, y aquí sólo importa el valor.
  set local session_replication_role = replica;
  update public.vehiculos set situacion = 'no_ganada' where id = (t ->> 'v1')::uuid;
  set local session_replication_role = origin;
  r := pg_temp.adpe_lista(yo, (t ->> 'mia')::uuid, (t ->> 'o')::uuid, ', ''adu''');
  assert pg_temp.adpe_ids(r) = '{}', 'una subasta no ganada no sale al buscar: ' || r::text;
end $$;
rollback;
