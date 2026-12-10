-- `cotizaciones_buscar()` dentro de un lead (`p_lead` y 2 o más caracteres): la ruta propia que usan la lupa del bloque «Cotizaciones» de la ficha del lead y
-- `/cotizaciones?lead=<id>&q=<término>`. No depende de otro archivo (`SOLO=areas/cotizaciones/buscar-en-un-lead.sql`). El costo con volumen,
-- `medir-ficha-del-lead-buscar.sql`.
--
-- Qué asegura:
--   BL1. El número, con y sin #, encuentra la suya dentro del lead; el de una cotización de otro lead, nada.
--   BL2. El título de la cotización y el título, el VIN y el lote de su vehículo, con 2 caracteres, sin tildes ni mayúsculas; lo de otro lead no aparece.
--   BL3. Una privada ajena no aparece (ni por título ni por número); la pública del mismo título, sí.
--   BL4. Sin lead, 2 caracteres siguen sin buscar; con lead, 1 tampoco.
--   BL5. La página: de a `p_tamano` + 1 (el «hay más»), de la más nueva a la más vieja, `acotada` falso, y el cursor sigue sin repetir.
--   BL6. El patrón (`_patron_de_la_ficha`): `%` y `_` se buscan tal cual, se corta a 60 y lo que queda en blanco no busca.

create temp sequence bl_telefono;

create or replace function pg_temp.bl_busca(p_quien uuid, p_texto text, p_lead uuid, p_tamano int default 100, p_en timestamptz default null,
                                            p_id uuid default null)
  returns table (id uuid, numero bigint, creado_en timestamptz, acotada boolean) language plpgsql as $f$
begin
  perform set_config('request.jwt.claim.sub', p_quien::text, true), set_config('request.jwt.claim.role', 'authenticated', true),
          set_config('request.jwt.claims', json_build_object('sub', p_quien, 'role', 'authenticated')::text, true);
  set local role authenticated;
  return query select b.id, b.numero, b.creado_en, b.acotada
                 from public.cotizaciones_buscar(p_texto, p_tamano, null, null, false, null, p_lead, p_en, p_id) b;
  reset role;
exception when others then
  reset role;
  raise;
end $f$;

create or replace function pg_temp.bl_ids(p_quien uuid, p_texto text, p_lead uuid) returns uuid[] language sql as $f$
  select coalesce(array_agg(x.id order by x.creado_en desc, x.id desc), '{}') from pg_temp.bl_busca(p_quien, p_texto, p_lead) x
$f$;

-- La primera cuenta nace dueña (con todos los permisos, también el de las privadas ajenas): existe antes que cualquier persona de la prueba.
create or replace function pg_temp.bl_persona(p_nombre text, p_concesiones jsonb) returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid(); v_rol uuid; c jsonb;
begin
  if not exists (select 1 from public.usuarios_roles ur join public.roles r on r.id = ur.rol_id where r.clave = 'dueno') then
    insert into auth.users (id, email, raw_app_meta_data) values (gen_random_uuid(), gen_random_uuid() || '@ejemplo.com', '{"invitado": true}');
  end if;
  insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
  values (v_id, v_id || '@ejemplo.com', '{"invitado": true}', jsonb_build_object('nombre', p_nombre));
  update public.perfiles set nombre = p_nombre where id = v_id;
  insert into public.roles (clave, nombre) values ('bl_' || substr(v_id::text, 1, 8), 'BL ' || substr(v_id::text, 1, 8)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (v_id, v_rol, true);
  for c in select * from jsonb_array_elements(p_concesiones) loop
    insert into public.roles_permisos (rol_id, permiso_clave, origen_id, alcance)
    values (v_rol, c ->> 'clave', nullif(c ->> 'origen', '')::uuid, coalesce(c ->> 'alcance', 'todos')::public.alcance_permiso);
  end loop;
  return v_id;
end $f$;

-- Quien ve cotizaciones, leads y vehículos de todos los orígenes, sin el permiso de las privadas ajenas.
create or replace function pg_temp.bl_mira() returns uuid language sql as $f$
  select pg_temp.bl_persona('Mira Lupa', jsonb_build_array(jsonb_build_object('clave', 'cotizaciones.ver'), jsonb_build_object('clave', 'leads.ver'),
                                                          jsonb_build_object('clave', 'vehiculos.ver')))
$f$;

-- Un origen con su fórmula publicada vacía, un lead y un vehículo con título, VIN y lote propios (con la marca `p_marca`).
create or replace function pg_temp.bl_terreno(p_marca text, p_mira uuid) returns jsonb language plpgsql as $f$
declare o uuid; f uuid; l uuid; v uuid; v_vin text := '1HGCM82633A' || lpad(nextval('pg_temp.bl_telefono')::text, 6, '0');
begin
  insert into public.origenes (clave, nombre) values ('bl_' || substr(gen_random_uuid()::text, 1, 8), 'BL origen ' || substr(gen_random_uuid()::text, 1, 8)) returning id into o;
  insert into public.formulas (origen_id, version, estado, definicion, params, diseno, visibilidad) values (o, 1, 'publicada', '{"nodos": []}', '{}', '{}', '{}') returning id into f;
  insert into public.leads (nombre, telefono_principal, creado_por, origen_lead_id, atributos)
  values ('Cliente ' || p_marca, '7219' || lpad(nextval('pg_temp.bl_telefono')::text, 4, '0'), p_mira, (select id from public.origenes_lead where clave = 'web'), '{}')
  returning id into l;
  insert into public.vehiculos (origen_id, titulo, marca, vin, lote) values (o, 'Auto ' || p_marca, 'toyota', v_vin, 'LOT' || upper(p_marca) || '1') returning id into v;
  return jsonb_build_object('o', o, 'f', f, 'l', l, 'v', v, 'vin', v_vin);
end $f$;

create or replace function pg_temp.bl_cot(t jsonb, p_creador uuid, p_titulo text, p_creado timestamptz default now(), p_con_vehiculo boolean default false,
                                          p_privada boolean default false) returns uuid language plpgsql as $f$
declare c uuid;
begin
  insert into public.cotizaciones (origen_id, lead_id, vehiculo_id, creado_por, formula_id, titulo, valores, fuentes, tipos_cambio, totales, total_base, clase, version,
                                   privada, creado_en)
  values ((t ->> 'o')::uuid, (t ->> 'l')::uuid, case when p_con_vehiculo then (t ->> 'v')::uuid end, p_creador, (t ->> 'f')::uuid, p_titulo,
          '{}', '{}', '{}', '{}', 10, 'preventa', 1, p_privada, p_creado)
  returning id into c;
  return c;
end $f$;

-- @test cotizaciones_buscar en un lead: BL1 el número, con y sin #, dentro del lead
begin;
do $$
declare mira uuid := pg_temp.bl_mira(); t jsonb := pg_temp.bl_terreno('numerox', mira); u jsonb := pg_temp.bl_terreno('numeroy', mira);
  c1 uuid; c2 uuid; c3 uuid; v_n bigint; v_otro bigint;
begin
  c1 := pg_temp.bl_cot(t, mira, 'Primera', now() - interval '3 minutes');
  c2 := pg_temp.bl_cot(t, mira, 'Segunda', now() - interval '2 minutes');
  c3 := pg_temp.bl_cot(u, mira, 'Tercera', now() - interval '1 minute');
  select c.numero into v_n from public.cotizaciones c where c.id = c1;
  select c.numero into v_otro from public.cotizaciones c where c.id = c3;
  if pg_temp.bl_ids(mira, v_n::text, (t ->> 'l')::uuid) is distinct from array[c1] then
    raise exception 'BL1: el número % no da la suya: %', v_n, pg_temp.bl_ids(mira, v_n::text, (t ->> 'l')::uuid);
  end if;
  if pg_temp.bl_ids(mira, '#' || v_n::text, (t ->> 'l')::uuid) is distinct from array[c1] then raise exception 'BL1: #número no da la suya'; end if;
  if pg_temp.bl_ids(mira, v_otro::text, (t ->> 'l')::uuid) <> '{}' then raise exception 'BL1: el número de otro lead aparece en este'; end if;
  if pg_temp.bl_ids(mira, v_otro::text, (u ->> 'l')::uuid) is distinct from array[c3] then raise exception 'BL1: el número no da la suya en su lead'; end if;
  perform c2;
end $$;
rollback;

-- @test cotizaciones_buscar en un lead: BL2 título y vehículo (título, VIN, lote) con 2 caracteres, sin tildes; lo de otro lead no aparece
begin;
do $$
declare mira uuid := pg_temp.bl_mira(); t jsonb := pg_temp.bl_terreno('kqwzv', mira); u jsonb := pg_temp.bl_terreno('kqwzw', mira);
  c1 uuid; c2 uuid; c3 uuid; l uuid := (t ->> 'l')::uuid;
begin
  c1 := pg_temp.bl_cot(t, mira, 'Camión rojo', now() - interval '3 minutes');
  c2 := pg_temp.bl_cot(t, mira, 'Furgón', now() - interval '2 minutes', true);
  c3 := pg_temp.bl_cot(u, mira, 'Camión rojo', now() - interval '1 minute', true);
  if pg_temp.bl_ids(mira, 'camion', l) is distinct from array[c1] then raise exception 'BL2: el título sin tildes: %', pg_temp.bl_ids(mira, 'camion', l); end if;
  if pg_temp.bl_ids(mira, 'CAMIÓN', l) is distinct from array[c1] then raise exception 'BL2: el título en mayúsculas'; end if;
  if pg_temp.bl_ids(mira, 'jo', l) is distinct from array[c1] then raise exception 'BL2: 2 caracteres del título: %', pg_temp.bl_ids(mira, 'jo', l); end if;
  -- El vehículo de c2: título, un pedazo del VIN y el lote.
  if pg_temp.bl_ids(mira, 'auto kqwzv', l) is distinct from array[c2] then raise exception 'BL2: el título del vehículo: %', pg_temp.bl_ids(mira, 'auto kqwzv', l); end if;
  if pg_temp.bl_ids(mira, right(t ->> 'vin', 4), l) is distinct from array[c2] then raise exception 'BL2: el VIN del vehículo'; end if;
  if pg_temp.bl_ids(mira, 'lotkqwzv', l) is distinct from array[c2] then raise exception 'BL2: el lote del vehículo'; end if;
  -- c3 tiene el mismo título y su vehículo coincide con «kqwz», pero es de otro lead.
  if pg_temp.bl_ids(mira, 'kqwz', l) is distinct from array[c2] then raise exception 'BL2: aparece lo de otro lead: %', pg_temp.bl_ids(mira, 'kqwz', l); end if;
  if pg_temp.bl_ids(mira, 'zzqq', l) <> '{}' then raise exception 'BL2: lo que no coincide con nada da algo'; end if;
  perform c3;
end $$;
rollback;

-- @test cotizaciones_buscar en un lead: BL3 una privada ajena no aparece; la pública del mismo título, sí
begin;
do $$
declare mira uuid := pg_temp.bl_mira(); ana uuid := pg_temp.bl_persona('Ana Lupa', '[{"clave": "cotizaciones.ver"}]');
  t jsonb := pg_temp.bl_terreno('privx', mira); l uuid := (t ->> 'l')::uuid; c_pub uuid; c_priv uuid; v_n bigint;
begin
  c_pub := pg_temp.bl_cot(t, mira, 'Oferta secreta', now() - interval '2 minutes');
  c_priv := pg_temp.bl_cot(t, ana, 'Oferta secreta', now() - interval '1 minute', false, true);
  select c.numero into v_n from public.cotizaciones c where c.id = c_priv;
  if pg_temp.bl_ids(mira, 'secreta', l) is distinct from array[c_pub] then raise exception 'BL3: la privada ajena aparece por título: %', pg_temp.bl_ids(mira, 'secreta', l); end if;
  if pg_temp.bl_ids(mira, v_n::text, l) <> '{}' then raise exception 'BL3: la privada ajena aparece por número'; end if;
  if pg_temp.bl_ids(ana, 'secreta', l) is distinct from array[c_priv, c_pub] then raise exception 'BL3: la autora no ve la suya: %', pg_temp.bl_ids(ana, 'secreta', l); end if;
end $$;
rollback;

-- @test cotizaciones_buscar en un lead: BL4 sin lead 2 caracteres no buscan; con lead, 1 tampoco
begin;
do $$
declare mira uuid := pg_temp.bl_mira(); t jsonb := pg_temp.bl_terreno('cortox', mira); l uuid := (t ->> 'l')::uuid;
begin
  perform pg_temp.bl_cot(t, mira, 'Camioneta');
  if pg_temp.bl_ids(mira, 'ca', null) <> '{}' then raise exception 'BL4: sin lead, 2 caracteres buscan'; end if;
  if pg_temp.bl_ids(mira, 'c', l) <> '{}' then raise exception 'BL4: con lead, 1 carácter busca'; end if;
  if pg_temp.bl_ids(mira, ' c ', l) <> '{}' then raise exception 'BL4: con lead, 1 carácter con espacios busca'; end if;
  if cardinality(pg_temp.bl_ids(mira, 'ca', l)) <> 1 then raise exception 'BL4: con lead, 2 caracteres no buscan'; end if;
end $$;
rollback;

-- @test cotizaciones_buscar en un lead: BL5 la página: p_tamano + 1, de la más nueva, acotada falso, y el cursor sigue
begin;
do $$
declare mira uuid := pg_temp.bl_mira(); t jsonb := pg_temp.bl_terreno('paginax', mira); l uuid := (t ->> 'l')::uuid;
  v_todas uuid[] := '{}'; v_primera uuid[]; v_resto uuid[]; v_acotada boolean; c record; i int;
begin
  for i in 1 .. 13 loop
    v_todas := pg_temp.bl_cot(t, mira, 'Repuesto ' || i, now() - make_interval(mins => i)) || v_todas;
  end loop;
  -- `v_todas` va de la más vieja a la más nueva: se da vuelta.
  v_todas := array(select x from unnest(v_todas) with ordinality u (x, o) order by o desc);
  select array_agg(x.id order by x.creado_en desc, x.id desc), bool_or(x.acotada) into v_primera, v_acotada from pg_temp.bl_busca(mira, 'repuesto', l, 10) x;
  if v_primera is distinct from v_todas[1:11] then raise exception 'BL5: la primera página no es de 11, de la más nueva: %', cardinality(v_primera); end if;
  if v_acotada then raise exception 'BL5: acotada en la ruta del lead'; end if;
  select b.creado_en as en, b.id into c from pg_temp.bl_busca(mira, 'repuesto', l, 10) b order by b.creado_en desc, b.id desc offset 9 limit 1;
  select array_agg(x.id order by x.creado_en desc, x.id desc) into v_resto from pg_temp.bl_busca(mira, 'repuesto', l, 10, c.en, c.id) x;
  if v_resto is distinct from v_todas[11:13] then raise exception 'BL5: el cursor no sigue donde quedó: %', v_resto; end if;
end $$;
rollback;

-- @test cotizaciones_buscar en un lead: BL6 el patrón: % y _ tal cual, el corte a 60 y lo que queda en blanco
begin;
do $$
declare mira uuid := pg_temp.bl_mira(); t jsonb := pg_temp.bl_terreno('patronx', mira); l uuid := (t ->> 'l')::uuid; c_pct uuid; c_sub uuid;
begin
  c_pct := pg_temp.bl_cot(t, mira, 'Rebaja 50% hoy', now() - interval '4 minutes');
  perform pg_temp.bl_cot(t, mira, 'Rebaja 50 hoy', now() - interval '3 minutes');
  c_sub := pg_temp.bl_cot(t, mira, 'Pieza a_b', now() - interval '2 minutes');
  perform pg_temp.bl_cot(t, mira, 'Pieza axb', now() - interval '1 minute');
  if pg_temp.bl_ids(mira, '50%', l) is distinct from array[c_pct] then raise exception 'BL6: el %% es un comodín: %', pg_temp.bl_ids(mira, '50%', l); end if;
  if pg_temp.bl_ids(mira, 'a_b', l) is distinct from array[c_sub] then raise exception 'BL6: el _ es un comodín: %', pg_temp.bl_ids(mira, 'a_b', l); end if;
  if public._patron_de_la_ficha(repeat('a', 70)) is distinct from '%' || repeat('a', 60) || '%' then raise exception 'BL6: no corta a 60'; end if;
  if public._patron_de_la_ficha(e' \t ') is not null or public._patron_de_la_ficha(null) is not null then raise exception 'BL6: lo que queda en blanco busca'; end if;
end $$;
rollback;
