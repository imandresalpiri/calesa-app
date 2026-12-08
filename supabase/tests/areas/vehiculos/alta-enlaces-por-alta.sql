-- Los enlaces por alta de cada origen (`vehiculos_alta_por_origen.enlaces_por_alta`): de 1 a 20, 1 de fábrica, con su versión, sólo por
-- `vehiculo_alta_enlaces_guardar()` con `origenes.gestionar` en ese origen.
-- No depende de otro archivo (`SOLO=areas/vehiculos/alta-enlaces-por-alta.sql`).
--
-- Qué asegura:
--   EA1. Todo origen tiene 1 y uno nuevo nace con 1.
--   EA2. Guardar 3 mueve su versión y anota quién (sin mover la del acomodo ni la del campo activo); el mismo valor no la mueve.
--   EA3. Con la versión vieja, PT409 que nombra a quien lo cambió; quien lo cambió desde otra ventana lo lee en segunda persona.
--   EA4. `origenes.gestionar` en otro origen no alcanza (42501); en el suyo, sí.
--   EA5. 0, 21 y nulo: 22023 con hint `enlaces`; el `check` también frena un 0.
--   EA6. `authenticated` no escribe la columna (42501) y `anon` no ejecuta la RPC.

create or replace function pg_temp.ea_persona(p_nombre text, p_claves text[], p_origen uuid) returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid(); v_rol uuid; c text;
begin
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  update public.perfiles set nombre = p_nombre where id = v_id;
  insert into public.roles (clave, nombre) values ('ea_' || substr(v_id::text, 1, 8), 'EA ' || substr(v_id::text, 1, 8)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (v_id, v_rol, true);
  foreach c in array p_claves loop
    insert into public.roles_permisos (rol_id, permiso_clave, origen_id, alcance) values (v_rol, c, p_origen, 'todos');
  end loop;
  return v_id;
end $f$;

create or replace function pg_temp.ea_origen() returns uuid language plpgsql as $f$
declare v_id uuid; v_sufijo text := substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);
begin
  insert into public.origenes (clave, nombre, tipo) values ('ea_' || v_sufijo, 'EA origen ' || v_sufijo, 'subasta') returning id into v_id;
  return v_id;
end $f$;

create or replace function pg_temp.ea_como(p_quien uuid) returns void language plpgsql as $f$
begin
  perform set_config('request.jwt.claim.sub', p_quien::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  set local role authenticated;
end $f$;

-- Guarda los enlaces por alta como `p_quien`: la versión nueva (texto) o `sqlstate|hint|mensaje`.
create or replace function pg_temp.ea_guardar(p_quien uuid, p_origen uuid, p_enlaces integer, p_version timestamptz) returns text
language plpgsql as $f$
declare v timestamptz; v_e text; v_h text; v_m text;
begin
  perform pg_temp.ea_como(p_quien);
  begin
    v := public.vehiculo_alta_enlaces_guardar(p_origen, p_enlaces, p_version);
  exception when others then
    get stacked diagnostics v_e = returned_sqlstate, v_h = pg_exception_hint, v_m = message_text;
    reset role;
    return v_e || '|' || coalesce(v_h, '') || '|' || v_m;
  end;
  reset role;
  return v::text;
end $f$;

create or replace function pg_temp.ea_version(p_origen uuid) returns timestamptz language sql as $f$
  select enlaces_por_alta_actualizado_en from public.vehiculos_alta_por_origen where origen_id = p_origen;
$f$;

create or replace function pg_temp.ea_valor(p_origen uuid) returns smallint language sql as $f$
  select enlaces_por_alta from public.vehiculos_alta_por_origen where origen_id = p_origen;
$f$;

-- @test enlaces por alta: todo origen tiene 1 y uno nuevo nace con 1 (EA1)
begin;
do $$
declare o uuid;
begin
  if exists (select 1 from public.vehiculos_alta_por_origen a where a.enlaces_por_alta <> 1) then
    raise exception 'EA1: un origen no quedó con 1 enlace por alta';
  end if;
  o := pg_temp.ea_origen();
  if pg_temp.ea_valor(o) is distinct from 1::smallint then raise exception 'EA1: el origen nuevo no nació con 1'; end if;
end $$;
rollback;

-- @test enlaces por alta: guardar mueve su versión y no las otras; el mismo valor no la mueve (EA2)
begin;
do $$
declare o uuid; ana uuid; v0 timestamptz; acomodo0 timestamptz; campo0 timestamptz; v1 text; v2 text;
begin
  perform pg_temp.ea_persona('Dueña', array[]::text[], null);   -- con `SOLO=`, la primera cuenta nace dueña
  o := pg_temp.ea_origen();
  ana := pg_temp.ea_persona('Ana', array['origenes.gestionar'], o);
  select enlaces_por_alta_actualizado_en, acomodo_actualizado_en, campo_activo_actualizado_en into v0, acomodo0, campo0
    from public.vehiculos_alta_por_origen where origen_id = o;
  v1 := pg_temp.ea_guardar(ana, o, 3, v0);
  if v1 like '%|%' then raise exception 'EA2: no guardó: %', v1; end if;
  if v1::timestamptz <= v0 then raise exception 'EA2: la versión no avanzó'; end if;
  if pg_temp.ea_valor(o) is distinct from 3::smallint then raise exception 'EA2: no quedó 3'; end if;
  if (select enlaces_por_alta_actualizado_por from public.vehiculos_alta_por_origen where origen_id = o) is distinct from ana then
    raise exception 'EA2: no anotó quién lo cambió';
  end if;
  if (select acomodo_actualizado_en from public.vehiculos_alta_por_origen where origen_id = o) is distinct from acomodo0
     or (select campo_activo_actualizado_en from public.vehiculos_alta_por_origen where origen_id = o) is distinct from campo0 then
    raise exception 'EA2: movió la versión del acomodo o del campo activo';
  end if;
  v2 := pg_temp.ea_guardar(ana, o, 3, v1::timestamptz);
  if v2 is distinct from v1 then raise exception 'EA2: el mismo valor movió la versión: % → %', v1, v2; end if;
end $$;
rollback;

-- @test enlaces por alta: con la versión vieja, PT409 con quién (EA3)
begin;
do $$
declare o uuid; ana uuid; beto uuid; v0 timestamptz; r text;
begin
  perform pg_temp.ea_persona('Dueña', array[]::text[], null);
  o := pg_temp.ea_origen();
  ana := pg_temp.ea_persona('Ana', array['origenes.gestionar'], o);
  beto := pg_temp.ea_persona('Beto', array['origenes.gestionar'], o);
  v0 := pg_temp.ea_version(o);
  r := pg_temp.ea_guardar(ana, o, 5, v0);
  if r like '%|%' then raise exception 'EA3: Ana no guardó: %', r; end if;
  -- `now()` no se mueve dentro de la transacción: la versión vieja es la de ahora menos 1 µs.
  r := pg_temp.ea_guardar(beto, o, 2, pg_temp.ea_version(o) - interval '1 microsecond');
  if split_part(r, '|', 1) <> 'PT409' or split_part(r, '|', 3) not like 'Ana cambió los enlaces por alta hace %' then
    raise exception 'EA3: Beto con la versión vieja: %', r;
  end if;
  r := pg_temp.ea_guardar(ana, o, 2, pg_temp.ea_version(o) - interval '1 microsecond');
  if split_part(r, '|', 1) <> 'PT409' or split_part(r, '|', 3) not like 'Cambiaste los enlaces por alta hace % desde otra ventana.%' then
    raise exception 'EA3: Ana con la versión vieja: %', r;
  end if;
end $$;
rollback;

-- @test enlaces por alta: el permiso es del origen (EA4)
begin;
do $$
declare o uuid; otro uuid; ana uuid; sin uuid; r text;
begin
  perform pg_temp.ea_persona('Dueña', array[]::text[], null);
  o := pg_temp.ea_origen();
  otro := pg_temp.ea_origen();
  ana := pg_temp.ea_persona('Ana', array['origenes.gestionar'], o);
  sin := pg_temp.ea_persona('Sin', array['vehiculos.ver', 'vehiculos.crear'], o);
  r := pg_temp.ea_guardar(ana, otro, 3, pg_temp.ea_version(otro));
  if split_part(r, '|', 1) <> '42501' then raise exception 'EA4: Ana guardó en otro origen: %', r; end if;
  r := pg_temp.ea_guardar(sin, o, 3, pg_temp.ea_version(o));
  if split_part(r, '|', 1) <> '42501' then raise exception 'EA4: quien sólo crea guardó: %', r; end if;
  r := pg_temp.ea_guardar(ana, o, 3, pg_temp.ea_version(o));
  if r like '%|%' then raise exception 'EA4: Ana no guardó en su origen: %', r; end if;
end $$;
rollback;

-- @test enlaces por alta: de 1 a 20 (EA5)
begin;
do $$
declare o uuid; ana uuid; r text; v integer;
begin
  perform pg_temp.ea_persona('Dueña', array[]::text[], null);
  o := pg_temp.ea_origen();
  ana := pg_temp.ea_persona('Ana', array['origenes.gestionar'], o);
  foreach v in array array[0, 21, null] loop
    r := pg_temp.ea_guardar(ana, o, v, pg_temp.ea_version(o));
    if r is distinct from '22023|enlaces|Los enlaces por alta van de 1 a 20.' then
      raise exception 'EA5: % debía rechazarse: %', coalesce(v::text, 'nulo'), r;
    end if;
  end loop;
  r := pg_temp.ea_guardar(ana, o, 20, pg_temp.ea_version(o));
  if r like '%|%' then raise exception 'EA5: 20 debía aceptarse: %', r; end if;
  begin
    update public.vehiculos_alta_por_origen set enlaces_por_alta = 0 where origen_id = o;
    raise exception 'EA5: el check dejó 0 enlaces por alta';
  exception when check_violation then null;
  end;
end $$;
rollback;

-- @test enlaces por alta: nadie escribe la columna a mano (EA6)
begin;
do $$
declare o uuid; ana uuid; v_e text;
begin
  perform pg_temp.ea_persona('Dueña', array[]::text[], null);
  o := pg_temp.ea_origen();
  ana := pg_temp.ea_persona('Ana', array['origenes.gestionar'], null);
  perform pg_temp.ea_como(ana);
  begin
    update public.vehiculos_alta_por_origen set enlaces_por_alta = 5 where origen_id = o;
    v_e := 'ok';
  exception when others then v_e := sqlstate;
  end;
  reset role;
  if v_e <> '42501' then raise exception 'EA6: authenticated hizo update: %', v_e; end if;
  if has_function_privilege('anon', 'public.vehiculo_alta_enlaces_guardar(uuid, integer, timestamptz)', 'execute') then
    raise exception 'EA6: anon ejecuta la RPC';
  end if;
end $$;
rollback;
