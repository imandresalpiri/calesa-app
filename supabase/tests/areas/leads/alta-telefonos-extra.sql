-- Los teléfonos extra al crear el lead: `crear_lead` recibe `telefonos_extra` dentro de `p_lead` y los guarda por
-- `lead_telefono_guardar` en la misma transacción (el permiso, el tope, los repetidos y, con la regla, el candado y la verificación). Un
-- rechazo es 22023 con `hint` `telefonos_extra.<i>` (desde 0) y no deja nada; sin el permiso, 42501 y ningún lead. No depende de otro
-- archivo (`SOLO=areas/leads/alta-telefonos-extra.sql`).

-- Ayudantes (prefijo ate_). La primera cuenta nace dueña: se crea primero la dueña (ate_duena) y las demás con un rol propio.
create or replace function pg_temp.ate_persona(p_conc text[]) returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid(); v_rol uuid; c text;
begin
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  update public.perfiles set nombre = 'ATE ' || substr(v_id::text, 1, 6), invitacion_aceptada_en = now() where id = v_id;
  delete from public.usuarios_roles where usuario_id = v_id;
  insert into public.roles (clave, nombre) values ('ate_' || substr(v_id::text, 1, 8), 'ATE ' || substr(v_id::text, 1, 8)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (v_id, v_rol, true);
  foreach c in array p_conc loop
    insert into public.roles_permisos (rol_id, permiso_clave, alcance) values (v_rol, split_part(c, ':', 1), split_part(c, ':', 2)::public.alcance_permiso);
  end loop;
  return v_id;
end $f$;

create or replace function pg_temp.ate_duena() returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid();
begin
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  return v_id;
end $f$;

-- Una asesora que edita los teléfonos extra de su cartera, y otro que no.
create or replace function pg_temp.ate_asesora() returns uuid language sql as $f$
  select pg_temp.ate_persona(array['leads.ver:propios', 'leads.crear:todos', 'leads.editar:propios', 'leads.telefonos_extra.editar:propios'])
$f$;
create or replace function pg_temp.ate_sin_extras() returns uuid language sql as $f$
  select pg_temp.ate_persona(array['leads.ver:propios', 'leads.crear:todos', 'leads.editar:propios'])
$f$;

-- Un SQL como esa persona: su jsonb, o {error, mensaje, hint} si falla.
create or replace function pg_temp.ate_corre(p_quien uuid, p_sql text) returns jsonb language plpgsql as $f$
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
    return jsonb_build_object('error', v_e, 'mensaje', v_m, 'hint', v_h);
  end;
  reset role;
  return v;
end $f$;

-- Crear como esa persona con ese principal y esos extras (`null` = sin la clave): la respuesta.
create or replace function pg_temp.ate_crear(p_quien uuid, p_id uuid, p_tel text, p_extras jsonb) returns jsonb language sql as $f$
  select pg_temp.ate_corre(p_quien, format('select public.crear_lead(%L, %L::jsonb)', p_id,
    jsonb_build_object('nombre', 'ATE ' || p_tel, 'telefono_principal', p_tel,
                       'origen_lead_id', (select id from public.origenes_lead where clave = 'web'))
    || case when p_extras is null then '{}'::jsonb else jsonb_build_object('telefonos_extra', p_extras) end))
$f$;

-- Los extras `[{id, telefono}]` con ids nuevos.
create or replace function pg_temp.ate_extras(p_tels text[]) returns jsonb language sql as $f$
  select coalesce(jsonb_agg(jsonb_build_object('id', gen_random_uuid(), 'telefono', t) order by o), '[]'::jsonb)
    from unnest(p_tels) with ordinality u (t, o)
$f$;

create or replace function pg_temp.ate_n_extras(p_lead uuid) returns bigint language sql as $f$
  select count(*) from public.leads_telefonos where lead_id = p_lead
$f$;

-- @test alta con teléfonos extra: entran con el lead, en orden, y el reintento con el mismo id no duplica
begin;
select pg_temp.ate_duena();
do $$
declare ana uuid := pg_temp.ate_asesora(); v uuid := gen_random_uuid(); r jsonb; x jsonb := pg_temp.ate_extras(array['71310002', '71310003']);
begin
  r := pg_temp.ate_crear(ana, v, '71310001', x);
  if r ->> 'resultado' is distinct from 'creado' then raise exception 'con dos extras: %', r; end if;
  if pg_temp.ate_n_extras(v) <> 2
     or not exists (select 1 from public.leads_telefonos where lead_id = v and id = (x -> 0 ->> 'id')::uuid and telefono like '%71310002')
     or not exists (select 1 from public.leads_telefonos where lead_id = v and id = (x -> 1 ->> 'id')::uuid and telefono like '%71310003') then
    raise exception 'no quedaron los dos: %', (select jsonb_agg(to_jsonb(t)) from public.leads_telefonos t where t.lead_id = v);
  end if;
  r := pg_temp.ate_crear(ana, v, '71310001', x);
  if r ->> 'resultado' is distinct from 'creado' or (r -> 'repetido') <> 'true'::jsonb or pg_temp.ate_n_extras(v) <> 2 then
    raise exception 'el reintento: % (%)', r, pg_temp.ate_n_extras(v);
  end if;
  -- Una lista vacía es como no mandarla.
  r := pg_temp.ate_crear(ana, gen_random_uuid(), '71310004', '[]'::jsonb);
  if r ->> 'resultado' is distinct from 'creado' then raise exception 'lista vacía: %', r; end if;
end $$;
rollback;

-- @test alta con teléfonos extra: sin leads.telefonos_extra.editar, 42501 y ningún lead (sin extras, crea)
begin;
select pg_temp.ate_duena();
do $$
declare teo uuid := pg_temp.ate_sin_extras(); v uuid := gen_random_uuid(); r jsonb;
begin
  r := pg_temp.ate_crear(teo, v, '71320001', pg_temp.ate_extras(array['71320002']));
  if r ->> 'error' is distinct from '42501' then raise exception 'sin permiso: %', r; end if;
  if exists (select 1 from public.leads where id = v) then raise exception 'quedó el lead sin permiso'; end if;
  r := pg_temp.ate_crear(teo, v, '71320001', null);
  if r ->> 'resultado' is distinct from 'creado' then raise exception 'sin extras: %', r; end if;
end $$;
rollback;

-- @test alta con teléfonos extra: uno igual al principal, repetido o mal escrito se dice en su fila y no crea nada
begin;
select pg_temp.ate_duena();
do $$
declare ana uuid := pg_temp.ate_asesora(); v uuid := gen_random_uuid(); r jsonb;
begin
  r := pg_temp.ate_crear(ana, v, '71330001', pg_temp.ate_extras(array['71330002', '71330001']));
  if r ->> 'error' is distinct from '22023' or r ->> 'hint' is distinct from 'telefonos_extra.1' then raise exception 'igual al principal: %', r; end if;
  r := pg_temp.ate_crear(ana, v, '71330001', pg_temp.ate_extras(array['71330002', '71330002']));
  if r ->> 'error' is distinct from '22023' or r ->> 'hint' is distinct from 'telefonos_extra.1' then raise exception 'repetido: %', r; end if;
  r := pg_temp.ate_crear(ana, v, '71330001', pg_temp.ate_extras(array['12']));
  if r ->> 'error' is distinct from '22023' or r ->> 'hint' is distinct from 'telefonos_extra.0' then raise exception 'mal escrito: %', r; end if;
  if exists (select 1 from public.leads where id = v) then raise exception 'quedó el lead'; end if;
end $$;
rollback;

-- @test alta con teléfonos extra: la forma (una lista de hasta 20 objetos {id, telefono}; otra clave o un id que no es uuid, 22023)
begin;
select pg_temp.ate_duena();
do $$
declare ana uuid := pg_temp.ate_asesora(); r jsonb;
begin
  r := pg_temp.ate_crear(ana, gen_random_uuid(), '71340001', '{"id": "x"}'::jsonb);
  if r ->> 'error' is distinct from '22023' or r ->> 'hint' is distinct from 'telefonos_extra' then raise exception 'no es lista: %', r; end if;
  r := pg_temp.ate_crear(ana, gen_random_uuid(), '71340001', jsonb_build_array(jsonb_build_object('id', gen_random_uuid(), 'telefono', '71340002', 'etiqueta', 'Casa')));
  if r ->> 'error' is distinct from '22023' or r ->> 'hint' is distinct from 'telefonos_extra' then raise exception 'otra clave: %', r; end if;
  r := pg_temp.ate_crear(ana, gen_random_uuid(), '71340001', '[{"id": "no-es-uuid", "telefono": "71340002"}]'::jsonb);
  if r ->> 'error' is distinct from '22023' or r ->> 'hint' is distinct from 'telefonos_extra' then raise exception 'id malo: %', r; end if;
  r := pg_temp.ate_crear(ana, gen_random_uuid(), '71340001',
    pg_temp.ate_extras(array(select (71340100 + g)::text from generate_series(1, 21) g)));
  if r ->> 'error' is distinct from '22023' or r ->> 'hint' is distinct from 'telefonos_extra' then raise exception 'veintiuno: %', r; end if;
end $$;
rollback;

-- @test alta con teléfonos extra: el tope de la empresa (pasarlo es 22023 en la fila que sobra; con 0, ninguno)
begin;
select pg_temp.ate_duena();
do $$
declare ana uuid := pg_temp.ate_asesora(); v uuid := gen_random_uuid(); r jsonb;
begin
  update public.ajustes_leads set telefonos_extra_maximo = 2 where id = 1;
  r := pg_temp.ate_crear(ana, v, '71350001', pg_temp.ate_extras(array['71350002', '71350003', '71350004']));
  if r ->> 'error' is distinct from '22023' or r ->> 'hint' is distinct from 'telefonos_extra.2' then raise exception 'sobre el tope: %', r; end if;
  if exists (select 1 from public.leads where id = v) then raise exception 'quedó el lead'; end if;
  r := pg_temp.ate_crear(ana, v, '71350001', pg_temp.ate_extras(array['71350002', '71350003']));
  if r ->> 'resultado' is distinct from 'creado' or pg_temp.ate_n_extras(v) <> 2 then raise exception 'en el tope: %', r; end if;
  update public.ajustes_leads set telefonos_extra_maximo = 0 where id = 1;
  r := pg_temp.ate_crear(ana, gen_random_uuid(), '71350005', pg_temp.ate_extras(array['71350006']));
  if r ->> 'error' is distinct from '22023' or r ->> 'hint' is distinct from 'telefonos_extra.0' then raise exception 'con 0: %', r; end if;
end $$;
rollback;

-- @test alta con teléfonos extra: con la regla, un extra vivo en otro lead choca y revierte todo
begin;
select pg_temp.ate_duena();
do $$
declare ana uuid := pg_temp.ate_asesora(); beto uuid := pg_temp.ate_asesora(); v uuid := gen_random_uuid(); r jsonb;
begin
  r := pg_temp.ate_crear(beto, gen_random_uuid(), '71360001', null);
  if r ->> 'resultado' is distinct from 'creado' then raise exception 'el de Beto: %', r; end if;
  update public.ajustes_leads set telefonos_extra_como_principal = true where id = 1;
  r := pg_temp.ate_crear(ana, v, '71360002', pg_temp.ate_extras(array['71360003', '71360001']));
  if r ->> 'error' is distinct from '22023' or r ->> 'hint' is distinct from 'telefonos_extra.1'
     or r ->> 'mensaje' <> 'Ese teléfono extra ya es de otro lead.' then
    raise exception 'el choque: %', r;
  end if;
  if exists (select 1 from public.leads where id = v) or exists (select 1 from public.leads_telefonos where telefono like '%71360003') then
    raise exception 'quedó algo a medias';
  end if;
  -- Sin la regla, el mismo número entra como extra (lo de siempre).
  update public.ajustes_leads set telefonos_extra_como_principal = false where id = 1;
  r := pg_temp.ate_crear(ana, v, '71360002', pg_temp.ate_extras(array['71360003', '71360001']));
  if r ->> 'resultado' is distinct from 'creado' or pg_temp.ate_n_extras(v) <> 2 then raise exception 'sin la regla: %', r; end if;
end $$;
rollback;

-- @test alta con teléfonos extra: al tomar del limbo, uno que el lead ya tiene se dice en su fila, no toma nada y el reintento sin él toma
begin;
select pg_temp.ate_duena();
do $$
declare ana uuid := pg_temp.ate_asesora(); beto uuid := pg_temp.ate_asesora(); la uuid := gen_random_uuid(); v uuid := gen_random_uuid();
        r jsonb; v_tomar text;
begin
  r := pg_temp.ate_crear(ana, la, '71370001', pg_temp.ate_extras(array['71370002']));
  if r ->> 'resultado' is distinct from 'creado' then raise exception 'el de Ana: %', r; end if;
  update public.leads_asesores set revocado_en = now() where lead_id = la;
  v_tomar := 'select public.crear_lead(%L, %L::jsonb)';
  r := pg_temp.ate_corre(beto, format(v_tomar, v, jsonb_build_object('nombre', 'ATE toma', 'telefono_principal', '71370001', 'adoptar', true,
         'origen_lead_id', (select id from public.origenes_lead where clave = 'web'),
         'telefonos_extra', pg_temp.ate_extras(array['71370002', '71370003']))));
  if r ->> 'error' is distinct from '22023' or r ->> 'hint' is distinct from 'telefonos_extra.0'
     or r ->> 'mensaje' <> 'Ese número ya está en este lead.' then
    raise exception 'el repetido al tomar: %', r;
  end if;
  if exists (select 1 from public.leads_asesores where lead_id = la and revocado_en is null) or pg_temp.ate_n_extras(la) <> 1 then
    raise exception 'tomó algo a medias';
  end if;
  r := pg_temp.ate_corre(beto, format(v_tomar, v, jsonb_build_object('nombre', 'ATE toma', 'telefono_principal', '71370001', 'adoptar', true,
         'origen_lead_id', (select id from public.origenes_lead where clave = 'web'),
         'telefonos_extra', pg_temp.ate_extras(array['71370003']))));
  if r ->> 'resultado' is distinct from 'adoptado' or r ->> 'id' is distinct from la::text or pg_temp.ate_n_extras(la) <> 2 then
    raise exception 'el reintento sin el repetido: % (%)', r, pg_temp.ate_n_extras(la);
  end if;
end $$;
rollback;

-- @test alta con teléfonos extra: la importación no los acepta (sus claves son otras)
do $$
begin
  if position('telefonos_extra' in pg_get_functiondef('public._importacion_fila_lead(public.importaciones, integer, jsonb)'::regprocedure)) > 0 then
    raise exception 'la importación nombra los teléfonos extra';
  end if;
end $$;
