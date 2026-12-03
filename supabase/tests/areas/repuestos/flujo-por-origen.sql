-- El flujo de repuestos de cada origen en uso. No depende de otro archivo (`SOLO=areas/repuestos/flujo-por-origen.sql`). Cada bloque abre su
-- transacción y la revierte.
--
-- Qué asegura:
--   F1. Un proyecto toma el flujo del origen de su vehículo, o «Sin vehículo»; su ítem nace en la inicial de ese flujo y `cambiar_fase` lo mueve sólo
--       por él (una fase de otro origen o de «Sin vehículo» se rechaza). `flujo_id` no se escribe desde la app.
--   F2. Con el origen apagado o sin fases no se crea, con su motivo y su `detail`; repetir con el mismo id devuelve el creado; quien no ve el vehículo
--       no se entera.
--   F3. Vehículo que cambia de origen, va a la papelera o se purga: el proyecto conserva su flujo y sus ítems, su fase.
--   F4. El listado de un origen apagado muestra sus abiertos y no sus cerrados; un abierto sigue sumando ítems y se mueve.
--   F5. `repuestos_flujos_visibles`: los encendidos, los apagados con abiertos o stock y «Sin vehículo» al final; sin `repuestos.ver`, vacía.
--   F6. `puede_configurar_flujo`: flujos.configurar en ese origen para su logística y sus repuestos, repuestos.configurar sólo para «Sin vehículo».

create or replace function pg_temp.rfo_persona(p_concesiones text[]) returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid(); v_rol uuid; c text;
begin
  -- Sin cuentas previas la primera queda dueña: se crea una antes.
  if not exists (select 1 from auth.users) then
    insert into auth.users (id, email, raw_app_meta_data) values (gen_random_uuid(), 'relleno-rfo@ejemplo.com', '{"invitado": true}');
  end if;
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  insert into public.roles (clave, nombre) values ('rfo_' || substr(v_id::text, 1, 8), 'rfo ' || substr(v_id::text, 1, 8)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (v_id, v_rol, true);
  foreach c in array p_concesiones loop
    insert into public.roles_permisos (rol_id, permiso_clave, origen_id) values (v_rol, split_part(c, '@', 1), nullif(split_part(c, '@', 2), '')::uuid);
  end loop;
  return v_id;
end $f$;

-- Un origen encendido con su flujo de repuestos: rfo pedido (inicial) → rfo llegó. Devuelve {o, rep, f1, f2, v}.
create or replace function pg_temp.rfo_origen() returns jsonb language plpgsql as $f$
declare s text := substr(replace(gen_random_uuid()::text, '-', ''), 1, 8); o uuid; rep uuid; f1 uuid; f2 uuid; v uuid;
begin
  insert into public.origenes (clave, nombre, tipo, usa_repuestos) values ('rfo_' || s, 'rfo ' || s, 'manual', true) returning id into o;
  select id into rep from public.flujos where origen_repuestos_id = o;
  insert into public.fases (flujo_id, nombre, orden, es_inicial) values (rep, 'rfo pedido', 10, true) returning id into f1;
  insert into public.fases (flujo_id, nombre, orden) values (rep, 'rfo llegó', 20) returning id into f2;
  insert into public.fases_transiciones (flujo_id, de_fase_id, a_fase_id) values (rep, f1, f2);
  insert into public.vehiculos (origen_id, titulo) values (o, 'rfo vehículo') returning id into v;
  return jsonb_build_object('o', o, 'rep', rep, 'f1', f1, 'f2', f2, 'v', v, 'nombre', 'rfo ' || s);
end $f$;

create or replace function pg_temp.rfo_corre(p_quien uuid, p_sql text) returns jsonb language plpgsql as $f$
declare v jsonb; v_m text; v_e text; v_h text; v_d text;
begin
  perform set_config('request.jwt.claim.sub', p_quien::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  set local role authenticated;
  begin
    execute p_sql into v;
  exception when others then
    get stacked diagnostics v_m = message_text, v_e = returned_sqlstate, v_h = pg_exception_hint, v_d = pg_exception_detail;
    reset role;
    return jsonb_build_object('error', v_e, 'mensaje', v_m, 'hint', nullif(v_h, ''), 'detalle', nullif(v_d, ''));
  end;
  reset role;
  return coalesce(v, '{}'::jsonb);
end $f$;

create or replace function pg_temp.rfo_ok(p_que text, p_r jsonb) returns jsonb language plpgsql as $f$
begin
  if p_r ? 'error' then raise exception '%: debía pasar y dio %', p_que, p_r; end if;
  return p_r;
end $f$;

create or replace function pg_temp.rfo_es(p_que text, p_r jsonb, p_estado text, p_hint text, p_detalle text default null, p_mensaje text default null) returns void language plpgsql as $f$
begin
  if p_r ->> 'error' is distinct from p_estado or p_r ->> 'hint' is distinct from p_hint or (p_detalle is not null and p_r ->> 'detalle' is distinct from p_detalle)
     or (p_mensaje is not null and p_r ->> 'mensaje' is distinct from p_mensaje) then
    raise exception '%: debía dar % (hint %, detalle %) y dio %', p_que, p_estado, p_hint, p_detalle, p_r;
  end if;
end $f$;

create or replace function pg_temp.rfo_crear(p_quien uuid, p_id uuid, p_vehiculo uuid) returns jsonb language sql as $f$
  select pg_temp.rfo_corre(p_quien, format('select public.repuesto_proyecto_crear(%L, %L)', p_id,
    case when p_vehiculo is null then '{"vehiculo_etiqueta": "rfo externo"}'::jsonb else jsonb_build_object('vehiculo_id', p_vehiculo) end));
$f$;

create or replace function pg_temp.rfo_item(p_quien uuid, p_proyecto uuid, p_id uuid) returns jsonb language sql as $f$
  select pg_temp.rfo_corre(p_quien, format('select public.repuesto_item_crear(%L, %L, %L)', p_id, p_proyecto, '{"descripcion": "rfo ítem"}'::jsonb));
$f$;

create or replace function pg_temp.rfo_mover(p_quien uuid, p_item uuid, p_a uuid) returns jsonb language sql as $f$
  select pg_temp.rfo_corre(p_quien, format('select to_jsonb(public.cambiar_fase(null, %L, %L, null, (select i.fase_id from public.repuestos_items i where i.id = %L)))', p_item, p_a, p_item));
$f$;

-- @test repuestos por origen: el proyecto toma el flujo de su origen y sus ítems se mueven sólo por él (F1)
begin;
do $$
declare
  a jsonb := pg_temp.rfo_origen(); b jsonb := pg_temp.rfo_origen(); p uuid := gen_random_uuid(); e uuid := gen_random_uuid(); i uuid := gen_random_uuid();
  sin uuid := (select id from public.flujos where ambito = 'repuestos' and origen_repuestos_id is null); fs uuid;
  yo uuid := pg_temp.rfo_persona(array['repuestos.ver', 'repuestos.editar', 'repuestos.mover', 'vehiculos.ver', 'logistica.ver']); r jsonb;
begin
  insert into public.fases (flujo_id, nombre, orden) values (sin, 'rfo suelta', 1000) returning id into fs;
  perform pg_temp.rfo_ok('F1 proyecto', pg_temp.rfo_crear(yo, p, (a ->> 'v')::uuid));
  perform pg_temp.rfo_ok('F1 externo', pg_temp.rfo_crear(yo, e, null));
  if (select flujo_id from public.repuestos_proyectos where id = p) is distinct from (a ->> 'rep')::uuid
     or (select flujo_id from public.repuestos_proyectos where id = e) is distinct from sin then
    raise exception 'F1: cada proyecto debía tomar el flujo de su origen o el de «Sin vehículo»';
  end if;
  perform pg_temp.rfo_ok('F1 ítem', pg_temp.rfo_item(yo, p, i));
  if (select fase_id from public.repuestos_items where id = i) is distinct from (a ->> 'f1')::uuid
     or (select flujo_id from public.historial_fases where repuesto_id = i) is distinct from (a ->> 'rep')::uuid then
    raise exception 'F1: el ítem debía nacer en la inicial del flujo de su origen';
  end if;
  r := pg_temp.rfo_mover(yo, i, (b ->> 'f1')::uuid);
  if r ->> 'error' is distinct from '23514' or r ->> 'mensaje' not like '%La fase destino no pertenece a este flujo.%' then raise exception 'F1: moverlo a una fase de otro origen debía rechazarse y dio %', r; end if;
  r := pg_temp.rfo_mover(yo, i, fs);
  if r ->> 'error' is distinct from '23514' or r ->> 'mensaje' not like '%La fase destino no pertenece a este flujo.%' then raise exception 'F1: moverlo a una fase de «Sin vehículo» debía rechazarse y dio %', r; end if;
  if (select fase_id from public.repuestos_items where id = i) is distinct from (a ->> 'f1')::uuid then raise exception 'F1: un rechazo movió el ítem'; end if;
  perform pg_temp.rfo_ok('F1 mover', pg_temp.rfo_mover(yo, i, (a ->> 'f2')::uuid));
  if (select fase_id from public.repuestos_items where id = i) is distinct from (a ->> 'f2')::uuid then raise exception 'F1: el ítem no se movió por el flujo de su origen'; end if;
  perform pg_temp.rfo_es('F1 escribir flujo_id', pg_temp.rfo_corre(yo, format('update public.repuestos_proyectos set flujo_id = %L where id = %L returning to_jsonb(id)', b ->> 'rep', p)), '42501', null);
end $$;
rollback;

-- @test repuestos por origen: con el origen apagado o sin fases no se crea, con su motivo; repetir devuelve el creado; quien no ve el vehículo no se entera (F2)
begin;
do $$
declare
  a jsonb := pg_temp.rfo_origen(); b jsonb := pg_temp.rfo_origen(); p uuid := gen_random_uuid();
  yo uuid := pg_temp.rfo_persona(array['repuestos.ver', 'repuestos.editar', 'vehiculos.ver', 'logistica.ver']);
  ciego uuid := pg_temp.rfo_persona(array['repuestos.ver', 'repuestos.editar']);
begin
  perform pg_temp.rfo_ok('F2 encendido', pg_temp.rfo_crear(yo, p, (a ->> 'v')::uuid));
  update public.origenes set usa_repuestos = false where id in ((a ->> 'o')::uuid, (b ->> 'o')::uuid);
  perform pg_temp.rfo_es('F2 apagado', pg_temp.rfo_crear(yo, gen_random_uuid(), (b ->> 'v')::uuid), '23514', 'vehiculo_id', 'origen_sin_repuestos:' || (b ->> 'o'),
    format('«%s» no usa repuestos: no se puede crear un proyecto para sus vehículos.', b ->> 'nombre'));
  perform pg_temp.rfo_ok('F2 repetido con el origen ya apagado', pg_temp.rfo_crear(yo, p, (a ->> 'v')::uuid));
  if pg_temp.rfo_crear(ciego, gen_random_uuid(), (b ->> 'v')::uuid) ->> 'error' is distinct from '42501' then raise exception 'F2: quien no ve el vehículo debía recibir 42501'; end if;
  update public.origenes set usa_repuestos = true where id = (b ->> 'o')::uuid;
  update public.fases set activa = false, es_inicial = false where flujo_id = (b ->> 'rep')::uuid;
  perform pg_temp.rfo_es('F2 sin fases', pg_temp.rfo_crear(yo, gen_random_uuid(), (b ->> 'v')::uuid), '23514', 'vehiculo_id', 'origen_sin_fases:' || (b ->> 'o'),
    format('El flujo de repuestos de «%s» no tiene fases.', b ->> 'nombre'));
  if exists (select 1 from public.repuestos_proyectos where vehiculo_id = (b ->> 'v')::uuid) then raise exception 'F2: un rechazo creó el proyecto'; end if;
  perform pg_temp.rfo_ok('F2 externo', pg_temp.rfo_crear(yo, gen_random_uuid(), null));
end $$;
rollback;

-- @test repuestos por origen: si el vehículo cambia de origen, va a la papelera o se purga, el proyecto conserva su flujo y sus ítems su fase (F3)
begin;
do $$
declare
  a jsonb := pg_temp.rfo_origen(); b jsonb := pg_temp.rfo_origen(); p uuid := gen_random_uuid(); i uuid := gen_random_uuid(); v uuid := (a ->> 'v')::uuid; paso text;
  yo uuid := pg_temp.rfo_persona(array['repuestos.ver', 'repuestos.editar', 'repuestos.mover', 'vehiculos.ver', 'logistica.ver']);
begin
  perform pg_temp.rfo_ok('F3 proyecto', pg_temp.rfo_crear(yo, p, v));
  perform pg_temp.rfo_ok('F3 ítem', pg_temp.rfo_item(yo, p, i));
  foreach paso in array array['origen', 'papelera', 'purga'] loop
    if paso = 'origen' then update public.vehiculos set origen_id = (b ->> 'o')::uuid where id = v;
    elsif paso = 'papelera' then update public.vehiculos set eliminado_en = now() where id = v;
    else update public.repuestos_proyectos set vehiculo_id = null, vehiculo_etiqueta = 'rfo purgado' where id = p;
    end if;
    if (select flujo_id from public.repuestos_proyectos where id = p) is distinct from (a ->> 'rep')::uuid
       or (select fase_id from public.repuestos_items where id = i) is distinct from (a ->> 'f1')::uuid then
      raise exception 'F3: tras «%» el proyecto o su ítem cambió de flujo', paso;
    end if;
  end loop;
  perform pg_temp.rfo_ok('F3 sigue moviéndose por su flujo', pg_temp.rfo_mover(yo, i, (a ->> 'f2')::uuid));
end $$;
rollback;

-- @test repuestos por origen: apagado, se listan sus abiertos y no sus cerrados, y un abierto sigue sumando y moviendo ítems (F4)
begin;
do $$
declare
  a jsonb := pg_temp.rfo_origen(); p uuid := gen_random_uuid(); c uuid := gen_random_uuid(); i uuid := gen_random_uuid(); v2 uuid; ids uuid[]; estado text; r jsonb;
  yo uuid := pg_temp.rfo_persona(array['repuestos.ver', 'repuestos.editar', 'repuestos.mover', 'vehiculos.ver', 'logistica.ver']);
begin
  insert into public.vehiculos (origen_id, titulo) values ((a ->> 'o')::uuid, 'rfo dos') returning id into v2;
  perform pg_temp.rfo_ok('F4 abierto', pg_temp.rfo_crear(yo, p, (a ->> 'v')::uuid));
  perform pg_temp.rfo_ok('F4 cerrado', pg_temp.rfo_crear(yo, c, v2));
  update public.repuestos_proyectos set cerrado_en = now() where id = c;
  foreach estado in array array['encendido', 'apagado'] loop
    update public.origenes set usa_repuestos = (estado = 'encendido') where id = (a ->> 'o')::uuid;
    r := pg_temp.rfo_ok('F4 listar', pg_temp.rfo_corre(yo, 'select jsonb_agg(l.id) from public.repuestos_proyectos_listar(null, 100, null, null) l'));
    ids := array(select x::uuid from jsonb_array_elements_text(r) x);
    if not p = any (ids) or (c = any (ids)) is distinct from (estado = 'encendido') then raise exception 'F4 %: debía listar el abierto y el cerrado sólo encendido', estado; end if;
    r := pg_temp.rfo_ok('F4 listar cerrados', pg_temp.rfo_corre(yo, 'select coalesce(jsonb_agg(l.id), ''[]'') from public.repuestos_proyectos_listar(null, 100, null, ''cerrados'') l'));
    ids := array(select x::uuid from jsonb_array_elements_text(r) x);
    if (c = any (ids)) is distinct from (estado = 'encendido') then raise exception 'F4 %: los cerrados no son los esperados', estado; end if;
  end loop;
  perform pg_temp.rfo_ok('F4 ítem con el origen apagado', pg_temp.rfo_item(yo, p, i));
  perform pg_temp.rfo_ok('F4 mover con el origen apagado', pg_temp.rfo_mover(yo, i, (a ->> 'f2')::uuid));
end $$;
rollback;

-- @test repuestos por origen: repuestos_flujos_visibles trae los encendidos, los apagados con abiertos o stock y «Sin vehículo» al final (F5)
begin;
do $$
declare
  a jsonb := pg_temp.rfo_origen(); b jsonb := pg_temp.rfo_origen(); c jsonb := pg_temp.rfo_origen(); r jsonb; n int;
  yo uuid := pg_temp.rfo_persona(array['repuestos.ver']); sin_permiso uuid := pg_temp.rfo_persona(array['vehiculos.ver']);
  consulta constant text := 'select coalesce(jsonb_agg(to_jsonb(x)), ''[]'') from public.repuestos_flujos_visibles() x';
begin
  insert into public.repuestos_proyectos (vehiculo_id) values ((b ->> 'v')::uuid);
  update public.origenes set usa_repuestos = false where id in ((b ->> 'o')::uuid, (c ->> 'o')::uuid);
  r := pg_temp.rfo_ok('F5', pg_temp.rfo_corre(yo, consulta));
  n := jsonb_array_length(r);
  if not exists (select 1 from jsonb_array_elements(r) x where x ->> 'origen_id' = a ->> 'o' and (x ->> 'usa_repuestos')::boolean and not (x ->> 'tiene_abiertos')::boolean and x ->> 'nombre' = a ->> 'nombre')
     or not exists (select 1 from jsonb_array_elements(r) x where x ->> 'origen_id' = b ->> 'o' and not (x ->> 'usa_repuestos')::boolean and (x ->> 'tiene_abiertos')::boolean)
     or exists (select 1 from jsonb_array_elements(r) x where x ->> 'origen_id' = c ->> 'o') then
    raise exception 'F5: debía traer el encendido y el apagado con abiertos, no el apagado sin abiertos: %', r;
  end if;
  if r -> (n - 1) ->> 'origen_id' is not null or r -> (n - 1) ->> 'nombre' <> 'Sin vehículo' then raise exception 'F5: «Sin vehículo» debía ir al final: %', r -> (n - 1); end if;
  update public.repuestos_proyectos set eliminado_en = now() where vehiculo_id = (b ->> 'v')::uuid;
  r := pg_temp.rfo_ok('F5 sin abiertos', pg_temp.rfo_corre(yo, consulta));
  if exists (select 1 from jsonb_array_elements(r) x where x ->> 'origen_id' = b ->> 'o') then raise exception 'F5: sin abiertos, el apagado no debía verse'; end if;
  -- Un apagado cuyo único proyecto está cerrado pero guarda stock: se ofrece, sin abiertos.
  insert into public.repuestos_proyectos (vehiculo_id, cerrado_en) values ((c ->> 'v')::uuid, now());
  insert into public.repuestos_items (proyecto_id, descripcion, stock_cantidad, en_stock_desde)
    select p.id, 'rfo stock', 1, now() from public.repuestos_proyectos p where p.vehiculo_id = (c ->> 'v')::uuid;
  r := pg_temp.rfo_ok('F5 con stock', pg_temp.rfo_corre(yo, consulta));
  if not exists (select 1 from jsonb_array_elements(r) x where x ->> 'origen_id' = c ->> 'o' and not (x ->> 'tiene_abiertos')::boolean and not (x ->> 'usa_repuestos')::boolean) then
    raise exception 'F5: el apagado con stock debía verse: %', r;
  end if;
  if pg_temp.rfo_corre(sin_permiso, consulta) <> '[]'::jsonb then raise exception 'F5: sin repuestos.ver debía venir vacía'; end if;
end $$;
rollback;

-- @test repuestos por origen: quién configura cada flujo, por clave, flujo y origen (F6)
begin;
do $$
declare
  a jsonb := pg_temp.rfo_origen(); b jsonb := pg_temp.rfo_origen(); sin uuid := (select id from public.flujos where ambito = 'repuestos' and origen_repuestos_id is null);
  la uuid := (select id from public.flujos where origen_id = (a ->> 'o')::uuid); lb uuid := (select id from public.flujos where origen_id = (b ->> 'o')::uuid);
  quien uuid; c record; r jsonb;
begin
  -- Por fila: la concesión y qué puede configurar, en orden: logística de A, repuestos de A, logística de B, repuestos de B, sin vehículo.
  for c in select * from (values
    ('flujos.configurar@' || (a ->> 'o'), array[true, true, false, false, false]),
    ('flujos.configurar', array[true, true, true, true, false]),
    ('repuestos.configurar', array[false, false, false, false, true]),
    ('origenes.gestionar', array[false, false, false, false, false]),
    ('repuestos.editar', array[false, false, false, false, false])) t(concesion, espera) loop
    quien := pg_temp.rfo_persona(array[c.concesion]);
    r := pg_temp.rfo_corre(quien, format('select jsonb_agg(public.puede_configurar_flujo(f) order by n) from unnest(%L::uuid[]) with ordinality u(f, n)',
      array[la, (a ->> 'rep')::uuid, lb, (b ->> 'rep')::uuid, sin]));
    if r is distinct from to_jsonb(c.espera) then raise exception 'F6 con %: debía dar % y dio %', c.concesion, c.espera, r; end if;
  end loop;
end $$;
rollback;
