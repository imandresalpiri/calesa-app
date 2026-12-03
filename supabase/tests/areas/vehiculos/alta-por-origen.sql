-- El alta de vehículo de cada origen (`vehiculos_alta_por_origen`): su acomodo y su campo que abre activo, cada uno con su versión, sólo por
-- `vehiculo_alta_acomodo_guardar()` y `vehiculo_alta_campo_activo_guardar()` con `origenes.gestionar` en ese origen.
-- No depende de otro archivo (`SOLO=areas/vehiculos/alta-por-origen.sql`).
--
-- Qué asegura:
--   AO1. Todo origen tiene su fila y uno nuevo la recibe del trigger.
--   AO2. Guardar el acomodo mueve su versión (y no la del campo activo); guardar el mismo no la mueve; nulo vuelve el de fábrica.
--   AO3. Con la versión vieja, PT409 que nombra a quien lo cambió; quien lo cambió desde otra ventana lo lee en segunda persona.
--   AO4. `origenes.gestionar` en otro origen no alcanza (42501); en el suyo, sí.
--   AO5. Un acomodo sin el título, con tarjetas que se pisan, con un lado que no existe o de más de 32 KB: 22023 con hint `acomodo`; el
--        `check` también lo frena.
--   AO6. El campo activo acepta un común, un campo activo del origen, `traer_de_la_subasta` en uno de subasta y nulo o en blanco (el de
--        fábrica); rechaza (22023, hint `campo`)
--        un campo apagado, una clave que no existe, un común de subasta y `traer_de_la_subasta` en uno manual.
--   AO7. `authenticated` no escribe la tabla (42501) y `anon` no la lee.
--   AO8. `traer_de_la_subasta` es una clave reservada: no se crea como campo de un origen.

create or replace function pg_temp.ao_persona(p_nombre text, p_claves text[], p_origen uuid) returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid(); v_rol uuid; c text;
begin
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  update public.perfiles set nombre = p_nombre where id = v_id;
  insert into public.roles (clave, nombre) values ('ao_' || substr(v_id::text, 1, 8), 'AO ' || substr(v_id::text, 1, 8)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (v_id, v_rol, true);
  foreach c in array p_claves loop
    insert into public.roles_permisos (rol_id, permiso_clave, origen_id, alcance) values (v_rol, c, p_origen, 'todos');
  end loop;
  return v_id;
end $f$;

create or replace function pg_temp.ao_origen(p_tipo public.tipo_origen) returns uuid language plpgsql as $f$
declare v_id uuid; v_sufijo text := substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);
begin
  insert into public.origenes (clave, nombre, tipo) values ('ao_' || v_sufijo, 'AO origen ' || v_sufijo, p_tipo) returning id into v_id;
  return v_id;
end $f$;

create or replace function pg_temp.ao_como(p_quien uuid) returns void language plpgsql as $f$
begin
  perform set_config('request.jwt.claim.sub', p_quien::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  set local role authenticated;
end $f$;

-- Guarda el acomodo como `p_quien`: la versión nueva (texto) o `sqlstate|hint|mensaje`.
create or replace function pg_temp.ao_acomodo(p_quien uuid, p_origen uuid, p_acomodo jsonb, p_version timestamptz) returns text
language plpgsql as $f$
declare v timestamptz; v_e text; v_h text; v_m text;
begin
  perform pg_temp.ao_como(p_quien);
  begin
    v := public.vehiculo_alta_acomodo_guardar(p_origen, p_acomodo, p_version);
  exception when others then
    get stacked diagnostics v_e = returned_sqlstate, v_h = pg_exception_hint, v_m = message_text;
    reset role;
    return v_e || '|' || coalesce(v_h, '') || '|' || v_m;
  end;
  reset role;
  return v::text;
end $f$;

create or replace function pg_temp.ao_campo(p_quien uuid, p_origen uuid, p_campo text, p_version timestamptz) returns text
language plpgsql as $f$
declare v timestamptz; v_e text; v_h text; v_m text;
begin
  perform pg_temp.ao_como(p_quien);
  begin
    v := public.vehiculo_alta_campo_activo_guardar(p_origen, p_campo, p_version);
  exception when others then
    get stacked diagnostics v_e = returned_sqlstate, v_h = pg_exception_hint, v_m = message_text;
    reset role;
    return v_e || '|' || coalesce(v_h, '') || '|' || v_m;
  end;
  reset role;
  return v::text;
end $f$;

-- Un acomodo que sirve: el título y la marca en una tarjeta, el precio en otra a su derecha.
create or replace function pg_temp.ao_bueno() returns jsonb language sql as $f$
  select '{"version": 1, "tarjetas": [
    {"id": "grupo-principales", "titulo": null, "nota": null, "columna": 1, "fila": 1, "ancho": 6, "alto": 1,
     "campos": [{"clave": "titulo", "ancho": "entera"}, {"clave": "marca", "ancho": "mitad"}]},
    {"id": "grupo-precio", "titulo": "Lo que cuesta", "nota": "", "columna": 7, "fila": 1, "ancho": 6, "alto": 1,
     "campos": [{"clave": "precio", "ancho": "mitad"}]}]}'::jsonb;
$f$;

create or replace function pg_temp.ao_version(p_origen uuid) returns timestamptz language sql as $f$
  select acomodo_actualizado_en from public.vehiculos_alta_por_origen where origen_id = p_origen;
$f$;

create or replace function pg_temp.ao_version_del_campo(p_origen uuid) returns timestamptz language sql as $f$
  select campo_activo_actualizado_en from public.vehiculos_alta_por_origen where origen_id = p_origen;
$f$;

-- @test alta por origen: cada origen tiene su fila y uno nuevo la recibe (AO1)
begin;
do $$
declare o uuid;
begin
  if exists (select 1 from public.origenes x where not exists (select 1 from public.vehiculos_alta_por_origen a where a.origen_id = x.id)) then
    raise exception 'AO1: un origen quedó sin su fila del alta';
  end if;
  o := pg_temp.ao_origen('manual');
  if not exists (select 1 from public.vehiculos_alta_por_origen a where a.origen_id = o and a.acomodo is null and a.campo_activo is null) then
    raise exception 'AO1: el origen nuevo no recibió su fila de fábrica';
  end if;
end $$;
rollback;

-- @test alta por origen: guardar mueve la versión del acomodo, el mismo no, nulo vuelve el de fábrica (AO2)
begin;
do $$
declare o uuid; ana uuid; v0 timestamptz; c0 timestamptz; v1 text; v2 text; v3 text;
begin
  perform pg_temp.ao_persona('Dueña', array[]::text[], null);   -- con `SOLO=`, la primera cuenta nace dueña
  o := pg_temp.ao_origen('manual');
  ana := pg_temp.ao_persona('Ana', array['origenes.gestionar'], o);
  v0 := pg_temp.ao_version(o);
  c0 := pg_temp.ao_version_del_campo(o);
  v1 := pg_temp.ao_acomodo(ana, o, pg_temp.ao_bueno(), v0);
  if v1 like '%|%' then raise exception 'AO2: no guardó: %', v1; end if;
  if v1::timestamptz <= v0 then raise exception 'AO2: la versión no avanzó'; end if;
  if pg_temp.ao_version_del_campo(o) is distinct from c0 then raise exception 'AO2: movió la versión del campo activo'; end if;
  if (select acomodo from public.vehiculos_alta_por_origen where origen_id = o) is distinct from pg_temp.ao_bueno() then
    raise exception 'AO2: no quedó el acomodo guardado';
  end if;
  if (select acomodo_actualizado_por from public.vehiculos_alta_por_origen where origen_id = o) is distinct from ana then
    raise exception 'AO2: no anotó quién lo cambió';
  end if;
  v2 := pg_temp.ao_acomodo(ana, o, pg_temp.ao_bueno(), v1::timestamptz);
  if v2 is distinct from v1 then raise exception 'AO2: el mismo acomodo movió la versión: % → %', v1, v2; end if;
  v3 := pg_temp.ao_acomodo(ana, o, null, v2::timestamptz);
  if v3 like '%|%' or (select acomodo from public.vehiculos_alta_por_origen where origen_id = o) is not null then
    raise exception 'AO2: nulo no volvió el de fábrica: %', v3;
  end if;
end $$;
rollback;

-- @test alta por origen: con la versión vieja, PT409 con quién (AO3)
begin;
do $$
declare o uuid; ana uuid; beto uuid; v0 timestamptz; r text;
begin
  perform pg_temp.ao_persona('Dueña', array[]::text[], null);
  o := pg_temp.ao_origen('manual');
  ana := pg_temp.ao_persona('Ana', array['origenes.gestionar'], o);
  beto := pg_temp.ao_persona('Beto', array['origenes.gestionar'], o);
  v0 := pg_temp.ao_version(o);
  r := pg_temp.ao_acomodo(ana, o, pg_temp.ao_bueno(), v0);
  if r like '%|%' then raise exception 'AO3: Ana no guardó: %', r; end if;
  r := pg_temp.ao_acomodo(beto, o, null, v0);
  if split_part(r, '|', 1) <> 'PT409' or split_part(r, '|', 3) not like 'Ana cambió el acomodo del alta hace %' then
    raise exception 'AO3: Beto con la versión vieja: %', r;
  end if;
  r := pg_temp.ao_acomodo(ana, o, null, v0);
  if split_part(r, '|', 1) <> 'PT409' or split_part(r, '|', 3) not like 'Cambiaste el acomodo del alta hace % desde otra ventana.%' then
    raise exception 'AO3: Ana con la versión vieja: %', r;
  end if;
  r := pg_temp.ao_campo(beto, o, 'marca', pg_temp.ao_version_del_campo(o));
  if r like '%|%' then raise exception 'AO3: guardar el acomodo trabó el campo activo: %', r; end if;
  r := pg_temp.ao_campo(ana, o, 'vin', pg_temp.ao_version_del_campo(o) - interval '1 second');
  if split_part(r, '|', 1) <> 'PT409' or split_part(r, '|', 3) not like 'Beto cambió el campo que abre activo hace %' then
    raise exception 'AO3: el campo activo con la versión vieja: %', r;
  end if;
end $$;
rollback;

-- @test alta por origen: el permiso es del origen (AO4)
begin;
do $$
declare o uuid; otro uuid; ana uuid; sin uuid; r text;
begin
  perform pg_temp.ao_persona('Dueña', array[]::text[], null);
  o := pg_temp.ao_origen('manual');
  otro := pg_temp.ao_origen('manual');
  ana := pg_temp.ao_persona('Ana', array['origenes.gestionar'], o);
  sin := pg_temp.ao_persona('Sin', array['vehiculos.ver', 'vehiculos.crear'], o);
  r := pg_temp.ao_acomodo(ana, otro, pg_temp.ao_bueno(), pg_temp.ao_version(otro));
  if split_part(r, '|', 1) <> '42501' then raise exception 'AO4: Ana guardó el acomodo de otro origen: %', r; end if;
  r := pg_temp.ao_campo(ana, otro, 'marca', pg_temp.ao_version_del_campo(otro));
  if split_part(r, '|', 1) <> '42501' then raise exception 'AO4: Ana guardó el campo activo de otro origen: %', r; end if;
  r := pg_temp.ao_acomodo(sin, o, pg_temp.ao_bueno(), pg_temp.ao_version(o));
  if split_part(r, '|', 1) <> '42501' then raise exception 'AO4: quien sólo crea guardó el acomodo: %', r; end if;
  r := pg_temp.ao_acomodo(ana, o, pg_temp.ao_bueno(), pg_temp.ao_version(o));
  if r like '%|%' then raise exception 'AO4: Ana no guardó en su origen: %', r; end if;
end $$;
rollback;

-- @test alta por origen: la forma del acomodo (AO5)
begin;
do $$
declare o uuid; ana uuid; r text; sin_titulo jsonb; pisadas jsonb; pesado jsonb; v_e text;
begin
  perform pg_temp.ao_persona('Dueña', array[]::text[], null);
  o := pg_temp.ao_origen('manual');
  ana := pg_temp.ao_persona('Ana', array['origenes.gestionar'], o);
  sin_titulo := jsonb_set(pg_temp.ao_bueno(), '{tarjetas,0,campos}', '[{"clave": "marca", "ancho": "entera"}]');
  pisadas := jsonb_set(pg_temp.ao_bueno(), '{tarjetas,1,columna}', '6');
  pesado := pg_temp.ao_bueno() || jsonb_build_object('relleno', repeat('a', 33000));
  r := pg_temp.ao_acomodo(ana, o, sin_titulo, pg_temp.ao_version(o));
  if r is distinct from '22023|acomodo|El título tiene que estar en el formulario.' then raise exception 'AO5 sin título: %', r; end if;
  r := pg_temp.ao_acomodo(ana, o, pisadas, pg_temp.ao_version(o));
  if split_part(r, '|', 1) <> '22023' or split_part(r, '|', 2) <> 'acomodo' or split_part(r, '|', 3) not like 'Dos tarjetas se pisan:%' then
    raise exception 'AO5 pisadas: %', r;
  end if;
  r := pg_temp.ao_acomodo(ana, o, pesado, pg_temp.ao_version(o));
  if r is distinct from '22023|acomodo|El acomodo pasa de 32 KB: quita tarjetas o acorta sus textos.' then raise exception 'AO5 pesado: %', r; end if;
  -- Un campo que no va arriba ni abajo se rechaza con su frase; «abajo» se guarda.
  r := pg_temp.ao_acomodo(ana, o, jsonb_set(pg_temp.ao_bueno(), '{tarjetas,0,campos,0,alineacion}', '"medio"'), pg_temp.ao_version(o));
  if r is distinct from '22023|acomodo|El campo «titulo» va arriba o abajo: elige una de las dos.' then raise exception 'AO5 lado: %', r; end if;
  r := pg_temp.ao_acomodo(ana, o, jsonb_set(pg_temp.ao_bueno(), '{tarjetas,0,campos,0,alineacion}', '"abajo"'), pg_temp.ao_version(o));
  if r like '%|%' or (select acomodo #>> '{tarjetas,0,campos,0,alineacion}' from public.vehiculos_alta_por_origen where origen_id = o)
                     is distinct from 'abajo' then
    raise exception 'AO5 abajo: %', r;
  end if;
  begin
    update public.vehiculos_alta_por_origen set acomodo = sin_titulo where origen_id = o;
    raise exception 'AO5: el check dejó un acomodo sin título';
  exception when check_violation then null;
  end;
  -- «Nuevo lead» sigue pidiendo nombre y teléfono (el envoltorio de siempre).
  if public._alta_acomodo_motivo(pg_temp.ao_bueno()) is distinct from 'Nombre y teléfono tienen que estar en el formulario.' then
    raise exception 'AO5: _alta_acomodo_motivo cambió de conducta';
  end if;
end $$;
rollback;

-- @test alta por origen: qué campo puede abrir activo (AO6)
begin;
do $$
declare manual uuid; subasta uuid; ana uuid; c record; r text;
begin
  perform pg_temp.ao_persona('Dueña', array[]::text[], null);
  manual := pg_temp.ao_origen('manual');
  subasta := pg_temp.ao_origen('subasta');
  ana := pg_temp.ao_persona('Ana', array['origenes.gestionar'], null);
  insert into public.origenes_campos (origen_id, clave, etiqueta, tipo, activo) values
    (manual, 'ao_color', 'Color', 'texto', true), (manual, 'ao_viejo', 'Viejo', 'texto', false);
  for c in select * from (values (manual, 'titulo'), (manual, 'acepta_permuta'), (manual, 'ao_color'), (subasta, 'traer_de_la_subasta'),
                                 (subasta, 'url_origen'), (manual, null), (manual, '')) t (origen, campo) loop
    r := pg_temp.ao_campo(ana, c.origen, c.campo, pg_temp.ao_version_del_campo(c.origen));
    if r like '%|%' then raise exception 'AO6: % debía aceptarse: %', coalesce(c.campo, 'nulo'), r; end if;
  end loop;
  for c in select * from (values (manual, 'ao_viejo'), (manual, 'no_existe'), (manual, 'lote'), (manual, 'traer_de_la_subasta'),
                                 (subasta, 'ao_color')) t (origen, campo) loop
    r := pg_temp.ao_campo(ana, c.origen, c.campo, pg_temp.ao_version_del_campo(c.origen));
    if r is distinct from '22023|campo|Ese campo ya no está en el alta de este origen.' then
      raise exception 'AO6: % debía rechazarse: %', c.campo, r;
    end if;
  end loop;
end $$;
rollback;

-- @test alta por origen: nadie escribe la tabla a mano (AO7)
begin;
do $$
declare o uuid; ana uuid; v_e text;
begin
  perform pg_temp.ao_persona('Dueña', array[]::text[], null);
  o := pg_temp.ao_origen('manual');
  ana := pg_temp.ao_persona('Ana', array['origenes.gestionar'], null);
  perform pg_temp.ao_como(ana);
  begin
    update public.vehiculos_alta_por_origen set campo_activo = 'marca' where origen_id = o;
    v_e := 'ok';
  exception when others then v_e := sqlstate;
  end;
  if v_e <> '42501' then reset role; raise exception 'AO7: authenticated hizo update: %', v_e; end if;
  begin
    insert into public.vehiculos_alta_por_origen (origen_id) values (gen_random_uuid());
    v_e := 'ok';
  exception when others then v_e := sqlstate;
  end;
  if v_e <> '42501' then reset role; raise exception 'AO7: authenticated hizo insert: %', v_e; end if;
  if not exists (select 1 from public.vehiculos_alta_por_origen where origen_id = o) then
    reset role; raise exception 'AO7: authenticated no lee la fila';
  end if;
  reset role;
  if has_table_privilege('anon', 'public.vehiculos_alta_por_origen', 'select') then raise exception 'AO7: anon lee la tabla'; end if;
end $$;
rollback;

-- @test alta por origen: traer_de_la_subasta es una clave reservada (AO8)
begin;
do $$
begin
  if not public._origen_clave_reservada('traer_de_la_subasta') then raise exception 'AO8: traer_de_la_subasta no está reservada'; end if;
  if public._origen_clave_reservada('color') then raise exception 'AO8: color quedó reservada'; end if;
end $$;
rollback;
