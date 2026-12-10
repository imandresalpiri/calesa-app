-- La búsqueda en el bloque «Vehículos» de la ficha del lead (`docs/GLOSARIO.md` › «Búsqueda en un bloque»): `lead_relacionados(…, p_texto)` y
-- `lead_relacionados_pagina(…, p_texto)`. No depende de otro archivo (`SOLO=areas/vehiculos/relacionados-del-lead-buscar.sql`); lo de siempre está en
-- `relacionados-lead.sql`.
--
-- Qué asegura:
--   RB1. Se encuentra por título (sin tildes ni mayúsculas), por un pedazo del VIN y por el lote, en los tres grupos.
--   RB2. Lo que quien mira no ve no aparece ni se cuenta: con el VIN de un vehículo oculto, `leidos` y `ocultos` son 0 y su id no está.
--   RB3. La ventana con término es de 11 (el conteo llega a «10+»), sin ocultos.
--   RB4. Con 1 carácter, la lectura es la de siempre.
--   RB5. «Ver todos» con término trae sólo lo que coincide, por cursor, y un oculto tampoco aparece.

create temp sequence rb_telefono;
create temp sequence rb_n;

-- Una persona con un rol propio: {clave: alcance}.
create or replace function pg_temp.rb_persona(p_permisos jsonb) returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid(); v_rol uuid; c record;
begin
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  insert into public.roles (clave, nombre) values ('rb_' || substr(v_id::text, 1, 8), 'RB ' || substr(v_id::text, 1, 8)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (v_id, v_rol, true);
  for c in select * from jsonb_each_text(p_permisos) loop
    insert into public.roles_permisos (rol_id, permiso_clave, alcance) values (v_rol, c.key, c.value::public.alcance_permiso);
  end loop;
  return v_id;
end $f$;

create or replace function pg_temp.rb_lead(p_nombre text, p_creador uuid) returns uuid language plpgsql as $f$
declare l uuid;
begin
  insert into public.leads (nombre, telefono_principal, creado_por, origen_lead_id, atributos)
  values (p_nombre, '7392' || lpad(nextval('pg_temp.rb_telefono')::text, 5, '0'), p_creador, (select id from public.origenes_lead where clave = 'web'), '{}')
  returning id into l;
  return l;
end $f$;

create or replace function pg_temp.rb_vehiculo(p_origen uuid, p_lead uuid, p_creador uuid, p_titulo text,
                                               p_vin text default null, p_lote text default null) returns uuid language plpgsql as $f$
declare v uuid;
begin
  insert into public.vehiculos (origen_id, titulo, vin, lote, lead_id, creado_por)
  values (p_origen, p_titulo, p_vin, p_lote, p_lead, p_creador) returning id into v;
  return v;
end $f$;

create or replace function pg_temp.rb_interes(p_vehiculo uuid, p_lead uuid, p_hace interval) returns void language sql as $f$
  insert into public.vehiculos_interesados (vehiculo_id, lead_id, nota, creado_en) values (p_vehiculo, p_lead, null, now() - p_hace)
$f$;

create or replace function pg_temp.rb_cot(p_formula uuid, p_origen uuid, p_vehiculo uuid, p_lead uuid, p_creador uuid, p_hace interval) returns uuid
language plpgsql as $f$
declare c uuid;
begin
  insert into public.cotizaciones (origen_id, lead_id, vehiculo_id, creado_por, formula_id, valores, fuentes, tipos_cambio, totales, total_base, estado, creado_en)
  values (p_origen, p_lead, p_vehiculo, p_creador, p_formula, '{}', '{}', '{}', '{}', 0, 'activa', now() - p_hace)
  returning id into c;
  return c;
end $f$;

-- Corre una sentencia que devuelve jsonb como esa persona, con el rol de la app.
create or replace function pg_temp.rb_json(p_quien uuid, p_sql text) returns jsonb language plpgsql as $f$
declare r jsonb;
begin
  perform set_config('request.jwt.claim.sub', p_quien::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_quien, 'role', 'authenticated')::text, true);
  set local role authenticated;
  execute p_sql into r;
  reset role;
  return r;
end $f$;

create or replace function pg_temp.rb_resumen(p_quien uuid, p_lead uuid, p_texto text) returns jsonb language sql as $f$
  select pg_temp.rb_json(p_quien, format('select public.lead_relacionados(%L, 3, %L)', p_lead, p_texto))
$f$;

create or replace function pg_temp.rb_ids(p_filas jsonb) returns uuid[] language sql as $f$
  select coalesce(array_agg((f ->> 'id')::uuid order by (f ->> 'id')::uuid), '{}') from jsonb_array_elements(p_filas) f
$f$;

-- Un grupo del resumen como (leidos, ocultos, ids): para comparar de una vez.
create or replace function pg_temp.rb_grupo(p_r jsonb, p_grupo text) returns text language sql as $f$
  select format('%s/%s %s', p_r #>> array[p_grupo, 'leidos'], p_r #>> array[p_grupo, 'ocultos'], pg_temp.rb_ids(p_r #> array[p_grupo, 'filas']))
$f$;

-- El terreno. La dueña de prueba primero (la primera cuenta nace dueña).
--   a (asesora «propios»: cartera de L), b (otra asesora), g (todo «todos»), s (leads «todos», vehículos y cotizaciones «propios»: de los vehículos de L
--   sólo ve el suyo).
--   L: el lead de a. v1 «Camión Volvo» (de a: VIN YV2RT40A1KB778811, lote LOTE-778), vb «Sedán Toyota» (de b) y vs «Pickup Nissan» (de s): los tres
--   vinculados, interesados y cotizados.
create or replace function pg_temp.rb_terreno() returns jsonb language plpgsql as $f$
declare o uuid; f uuid; a uuid; b uuid; g uuid; s uuid; l uuid; v1 uuid; vb uuid; vs uuid; v_def jsonb; v uuid; n int := 0;
begin
  perform pg_temp.rb_persona('{"vehiculos.ver": "todos"}');
  a := pg_temp.rb_persona('{"vehiculos.ver": "propios", "vehiculos.editar": "propios", "leads.ver": "propios", "leads.editar": "propios", "cotizaciones.ver": "propios"}');
  b := pg_temp.rb_persona('{"vehiculos.ver": "propios", "leads.ver": "propios", "leads.editar": "propios", "cotizaciones.ver": "propios"}');
  g := pg_temp.rb_persona('{"vehiculos.ver": "todos", "vehiculos.editar": "todos", "leads.ver": "todos", "leads.editar": "todos", "cotizaciones.ver": "todos"}');
  s := pg_temp.rb_persona('{"vehiculos.ver": "propios", "leads.ver": "todos", "leads.editar": "todos", "cotizaciones.ver": "propios"}');
  insert into public.origenes (clave, nombre) values ('rb_' || substr(gen_random_uuid()::text, 1, 8), 'RB origen ' || substr(gen_random_uuid()::text, 1, 8)) returning id into o;
  v_def := jsonb_build_object('nodos', jsonb_build_array(
    jsonb_build_object('id', 'tc', 'tipo', 'tipo_cambio', 'clave', 'oficial', 'etiqueta', 'TC', 'formato', 'raw'),
    jsonb_build_object('id', 'total', 'tipo', 'calculo', 'op', 'suma', 'de', jsonb_build_array('tc'), 'etiqueta', 'Total', 'salida', 'total', 'bucket', 'origen')),
    'buckets', jsonb_build_object('origen', 'tc'));
  insert into public.formulas (origen_id, version, estado, definicion, params, diseno, visibilidad, publicado_en)
  values (o, 1, 'publicada', v_def, '{}', '{"secciones": [{"id": "s1", "titulo": "Uno", "items": [{"tipo": "celda", "nodo": "tc"}]}]}',
          '{"tc": {"ver": "todos", "editar": "todos"}, "total": {"ver": "todos", "editar": null}}', now() - interval '10 days') returning id into f;
  l := pg_temp.rb_lead('RB lead L', a);
  v1 := pg_temp.rb_vehiculo(o, l, a, 'RB Camión Volvo', 'YV2RT40A1KB778811', 'LOTE-778');
  vb := pg_temp.rb_vehiculo(o, l, b, 'RB Sedán Toyota', 'JTDBR32E720099917');
  vs := pg_temp.rb_vehiculo(o, l, s, 'RB Pickup Nissan', '3N6AD33A5KK000117');
  foreach v in array array[v1, vb, vs] loop
    n := n + 1;
    perform pg_temp.rb_interes(v, l, n * interval '1 day');
    perform pg_temp.rb_cot(f, o, v, l, (array[a, b, s])[n], n * interval '1 day');
  end loop;
  return jsonb_build_object('o', o, 'f', f, 'a', a, 'b', b, 'g', g, 's', s, 'l', l, 'v1', v1, 'vb', vb, 'vs', vs);
end $f$;

-- @test lead_relacionados con término: por título sin tildes, por un pedazo del VIN y por el lote, en los tres grupos (RB1)
begin;
do $$
declare t jsonb := pg_temp.rb_terreno(); g uuid := (t ->> 'g')::uuid; l uuid := (t ->> 'l')::uuid; v1 text := t ->> 'v1'; vs text := t ->> 'vs';
  r jsonb; texto text; grupo text;
begin
  foreach texto in array array['camion', 'CAMIÓN volvo', 'kb7788', 'lote-77'] loop
    r := pg_temp.rb_resumen(g, l, texto);
    foreach grupo in array array['vinculados', 'interesados', 'cotizados'] loop
      if pg_temp.rb_grupo(r, grupo) is distinct from format('1/0 {%s}', v1) then
        raise exception 'RB1: «%» en % debía dar sólo el camión y dio %', texto, grupo, pg_temp.rb_grupo(r, grupo);
      end if;
    end loop;
  end loop;
  r := pg_temp.rb_resumen(g, l, '3n6ad');
  if pg_temp.rb_grupo(r, 'vinculados') is distinct from format('1/0 {%s}', vs) then
    raise exception 'RB1: un pedazo del VIN de la pickup debía darla y dio %', pg_temp.rb_grupo(r, 'vinculados');
  end if;
  r := pg_temp.rb_resumen(g, l, 'rb ');
  if (r #>> '{interesados,leidos}')::int <> 3 or jsonb_array_length(r #> '{interesados,filas}') <> 3 then
    raise exception 'RB1: «rb» está en los tres títulos y dio %', pg_temp.rb_grupo(r, 'interesados');
  end if;
  r := pg_temp.rb_resumen(g, l, 'ningun vehiculo asi');
  if pg_temp.rb_grupo(r, 'vinculados') <> '0/0 {}' or pg_temp.rb_grupo(r, 'cotizados') <> '0/0 {}' then
    raise exception 'RB1: un texto sin coincidencias debía dar grupos vacíos y dio %', r;
  end if;
end $$;
reset role;
rollback;

-- @test lead_relacionados con término: lo que quien mira no ve no aparece ni se cuenta, ni con su VIN exacto (RB2)
begin;
do $$
declare t jsonb := pg_temp.rb_terreno(); s uuid := (t ->> 's')::uuid; l uuid := (t ->> 'l')::uuid; r jsonb; grupo text;
begin
  -- Sin término, la supervisora ve 1 de 3 y 2 ocultos (lo de siempre).
  r := pg_temp.rb_resumen(s, l, null);
  if (r #>> '{vinculados,leidos}')::int <> 3 or (r #>> '{vinculados,ocultos}')::int <> 2 then
    raise exception 'RB2: sin término la supervisora debía ver 1 de 3 y dio %', pg_temp.rb_grupo(r, 'vinculados');
  end if;
  foreach grupo in array array['vinculados', 'interesados', 'cotizados'] loop
    r := pg_temp.rb_resumen(s, l, 'YV2RT40A1KB778811');
    if pg_temp.rb_grupo(r, grupo) <> '0/0 {}' then
      raise exception 'RB2: el VIN del camión, que no ve, en % debía dar 0/0 y dio %', grupo, pg_temp.rb_grupo(r, grupo);
    end if;
    if position(t ->> 'v1' in r::text) > 0 then raise exception 'RB2: el resumen nombra el camión que no ve'; end if;
    r := pg_temp.rb_resumen(s, l, 'rb');
    if pg_temp.rb_grupo(r, grupo) is distinct from format('1/0 {%s}', t ->> 'vs') then
      raise exception 'RB2: «rb» en % debía dar sólo su pickup, sin ocultos, y dio %', grupo, pg_temp.rb_grupo(r, grupo);
    end if;
  end loop;
end $$;
reset role;
rollback;

-- @test lead_relacionados con término: la ventana es de 11 y no cuenta ocultos (RB3)
begin;
do $$
declare t jsonb := pg_temp.rb_terreno(); a uuid := (t ->> 'a')::uuid; b uuid := (t ->> 'b')::uuid; l uuid := (t ->> 'l')::uuid; lb uuid; r jsonb; v uuid; n int;
begin
  lb := pg_temp.rb_lead('RB lead lb', b);
  for n in 1..14 loop
    -- 12 furgones de a (los ve) y 2 de b con un lead de b (no los ve), todos interesantes para L.
    v := pg_temp.rb_vehiculo((t ->> 'o')::uuid, case when n <= 12 then null else lb end, case when n <= 12 then a else b end, 'RB Furgón ' || n);
    perform pg_temp.rb_interes(v, l, n * interval '1 minute');
  end loop;
  r := pg_temp.rb_resumen(a, l, 'furgon');
  if (r #>> '{interesados,leidos}')::int <> 11 or (r #>> '{interesados,ocultos}')::int <> 0 or jsonb_array_length(r #> '{interesados,filas}') <> 3 then
    raise exception 'RB3: debía leer 11 (10+) sin ocultos y 3 filas, y dio %', pg_temp.rb_grupo(r, 'interesados');
  end if;
  -- Sin término, la ventana de siempre cuenta los dos que no ve.
  r := pg_temp.rb_resumen(a, l, null);
  if (r #>> '{interesados,leidos}')::int <> 17 or (r #>> '{interesados,ocultos}')::int <> 2 then
    raise exception 'RB3: sin término debía leer 17 con 2 ocultos y dio %', pg_temp.rb_grupo(r, 'interesados');
  end if;
end $$;
reset role;
rollback;

-- @test lead_relacionados con 1 carácter: la lectura de siempre (RB4)
begin;
do $$
declare t jsonb := pg_temp.rb_terreno(); l uuid := (t ->> 'l')::uuid; quien uuid;
begin
  foreach quien in array array[(t ->> 'g')::uuid, (t ->> 's')::uuid] loop
    if pg_temp.rb_resumen(quien, l, 'c') is distinct from pg_temp.rb_resumen(quien, l, null)
       or pg_temp.rb_resumen(quien, l, '  ') is distinct from pg_temp.rb_resumen(quien, l, null) then
      raise exception 'RB4: con 1 carácter o espacios la lectura debía ser la de siempre';
    end if;
  end loop;
end $$;
reset role;
rollback;

-- @test lead_relacionados_pagina con término: sólo lo que coincide, por cursor, y un oculto tampoco (RB5)
begin;
do $$
declare t jsonb := pg_temp.rb_terreno(); a uuid := (t ->> 'a')::uuid; s uuid := (t ->> 's')::uuid; l uuid := (t ->> 'l')::uuid;
  p jsonb; filas jsonb; todos uuid[] := '{}'; esperados uuid[]; c_en timestamptz; c_id uuid; pasos int := 0; v uuid; n int;
begin
  for n in 1..9 loop
    v := pg_temp.rb_vehiculo((t ->> 'o')::uuid, null, a, case when n % 3 = 0 then 'RB Bus ' else 'RB Furgón ' end || n);
    perform pg_temp.rb_interes(v, l, n * interval '1 minute');
  end loop;
  select array_agg(i.vehiculo_id order by i.creado_en desc, i.vehiculo_id desc) into esperados
    from public.vehiculos_interesados i join public.vehiculos v on v.id = i.vehiculo_id where i.lead_id = l and v.titulo like 'RB Furgón %';
  loop
    pasos := pasos + 1;
    p := pg_temp.rb_json(a, format('select public.lead_relacionados_pagina(%L, ''interesado'', %L, %L, 4, ''FURGON'')', l, c_en, c_id));
    filas := p -> 'filas';
    todos := todos || (select coalesce(array_agg((f ->> 'id')::uuid order by ord), '{}') from jsonb_array_elements(filas) with ordinality x (f, ord) where ord <= 4);
    exit when jsonb_array_length(filas) <= 4 or pasos > 10;
    c_en := (filas -> 3 ->> 'creado_en')::timestamptz;
    c_id := (filas -> 3 ->> 'id')::uuid;
  end loop;
  if todos is distinct from esperados then raise exception 'RB5: las páginas con término dieron % y debía ser %', todos, esperados; end if;
  p := pg_temp.rb_json(s, format('select public.lead_relacionados_pagina(%L, ''vinculado'', null, null, 20, ''YV2RT40A1KB778811'')', l));
  if jsonb_array_length(p -> 'filas') <> 0 or position(t ->> 'v1' in p::text) > 0 then
    raise exception 'RB5: la página de la supervisora con el VIN del camión debía venir vacía y dio %', p;
  end if;
  p := pg_temp.rb_json(s, format('select public.lead_relacionados_pagina(%L, ''cotizado'', null, null, 20, ''pickup'')', l));
  if pg_temp.rb_ids(p -> 'filas') is distinct from array[(t ->> 'vs')::uuid] then
    raise exception 'RB5: los cotizados de la supervisora con «pickup» debían dar su pickup y dieron %', p -> 'filas';
  end if;
end $$;
reset role;
rollback;
