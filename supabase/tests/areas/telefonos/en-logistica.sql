-- Los teléfonos del cliente en logística: `logistica.cliente_telefonos.ver` y `logistica_cliente_telefonos()`. No depende de otro archivo
-- (`SOLO=areas/telefonos/en-logistica.sql`). Cada bloque abre su transacción y la revierte.
--
-- Qué asegura:
--   T1. La clave es del módulo logística, por origen y sin alcance; su `aplicado_en` nombra una función que existe; el dueño la tiene en todo
--       origen y ningún rol de ejemplo la trae.
--   T2. Con la clave en el origen y la unidad visible, sobre un vehículo en logística con un lead de otro asesor: nombre y teléfonos sin
--       enmascarar, el principal primero y los extras por (creado_en, id), y nada más del lead.
--   T3. Sin la clave, con la clave en otro origen, sin `logistica.ver` o `vehiculos.ver`, o con «propios» sobre una unidad ajena: null.
--   T4. Fuera de logística (sin fase, fase sin es_logistica, no ganada, en la papelera, inexistente) y al salir de logística: null.
--   T5. Sin lead vinculado: sin_cliente; lead en la papelera o en limbo: no_disponible.
--   T6. `anon` no la ejecuta; `authenticated` sí.
--   T7. Con `logistica.cliente.ver` en el origen (sin la de los teléfonos), lo mismo y además `lead_id`; en otro origen, null.

create or replace function pg_temp.tlg_sin_duena() returns void language plpgsql as $f$
begin
  if not exists (select 1 from auth.users) then
    insert into auth.users (id, email, raw_app_meta_data) values (gen_random_uuid(), 'relleno-tlg@ejemplo.com', '{"invitado": true}');
  end if;
end $f$;

-- Una persona con un rol propio: cada concesión es `clave:alcance` o `clave:alcance:origen`.
create or replace function pg_temp.tlg_persona(p_concesiones text[]) returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid(); v_rol uuid; c text;
begin
  perform pg_temp.tlg_sin_duena();
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  delete from public.usuarios_roles where usuario_id = v_id;
  insert into public.roles (clave, nombre) values ('tlg_' || substr(v_id::text, 1, 8), 'tlg ' || substr(v_id::text, 1, 8)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (v_id, v_rol, true);
  foreach c in array p_concesiones loop
    insert into public.roles_permisos (rol_id, permiso_clave, alcance, origen_id)
    values (v_rol, split_part(c, ':', 1), split_part(c, ':', 2)::public.alcance_permiso, nullif(split_part(c, ':', 3), '')::uuid);
  end loop;
  return v_id;
end $f$;

-- Un origen nuevo (nace con su flujo de vehículos): el id del flujo.
create or replace function pg_temp.tlg_flujo(p_tipo text default 'manual') returns uuid language plpgsql as $f$
declare o uuid; s text := substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);
begin
  insert into public.origenes (clave, nombre, tipo) values ('tlg_' || s, 'tlg origen ' || s, p_tipo::public.tipo_origen) returning id into o;
  return (select id from public.flujos where origen_id = o);
end $f$;

create or replace function pg_temp.tlg_origen_de(p_flujo uuid) returns uuid language sql as $f$
  select origen_id from public.flujos where id = p_flujo;
$f$;

create or replace function pg_temp.tlg_fase(p_flujo uuid, p_nombre text, p_orden int, p_logistica boolean default true) returns uuid language sql as $f$
  insert into public.fases (flujo_id, nombre, orden, es_logistica) values (p_flujo, p_nombre, p_orden, p_logistica) returning id;
$f$;

create or replace function pg_temp.tlg_vehiculo(p_origen uuid, p_fase uuid, p_lead uuid default null, p_creado_por uuid default null) returns uuid
language plpgsql as $f$
declare v uuid;
begin
  insert into public.vehiculos (origen_id, titulo, fase_id, fase_desde, creado_por)
  values (p_origen, 'tlg vehículo', p_fase, case when p_fase is null then null else now() end, p_creado_por) returning id into v;
  if p_lead is not null then
    update public.vehiculos set lead_id = p_lead where id = v;
  end if;
  return v;
end $f$;

-- Un número al azar con el código de Bolivia (dígitos, 11).
create or replace function pg_temp.tlg_numero() returns text language sql as $f$
  select '5917' || lpad((('x' || substr(md5(gen_random_uuid()::text), 1, 7))::bit(28)::int % 10000000)::text, 7, '0');
$f$;

-- Un lead en la cartera de quien lo crea, con su principal.
create or replace function pg_temp.tlg_lead(p_de uuid, p_principal text) returns uuid language sql as $f$
  insert into public.leads (nombre, telefono_principal, creado_por) values ('TLG Cliente', p_principal, p_de) returning id;
$f$;

create or replace function pg_temp.tlg_extra(p_lead uuid, p_numero text, p_etiqueta text, p_hace interval) returns void language sql as $f$
  insert into public.leads_telefonos (lead_id, telefono, etiqueta, creado_en) values (p_lead, p_numero, p_etiqueta, now() - p_hace);
$f$;

-- La RPC como esa persona (authenticated): su jsonb (null si devuelve null) o `{error, mensaje}` si falla.
create or replace function pg_temp.tlg_lee(p_quien uuid, p_vehiculo uuid) returns jsonb language plpgsql as $f$
declare v jsonb; v_m text; v_e text;
begin
  perform set_config('request.jwt.claim.sub', p_quien::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_quien, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin
    execute format('select public.logistica_cliente_telefonos(%L)', p_vehiculo) into v;
  exception when others then
    get stacked diagnostics v_m = message_text, v_e = returned_sqlstate;
    reset role;
    return jsonb_build_object('error', v_e, 'mensaje', v_m);
  end;
  reset role;
  return v;
end $f$;

create or replace function pg_temp.tlg_nulo(p_que text, p_r jsonb) returns void language plpgsql as $f$
begin
  if p_r is not null then
    raise exception '%: debía dar null y dio %', p_que, p_r;
  end if;
end $f$;

create or replace function pg_temp.tlg_estado(p_que text, p_r jsonb, p_estado text) returns void language plpgsql as $f$
begin
  if p_r is null or p_r is distinct from jsonb_build_object('estado', p_estado) then
    raise exception '%: debía dar {estado: %} y dio %', p_que, p_estado, p_r;
  end if;
end $f$;

-- @test telefonos en logística: la clave es de logística, por origen y sin alcance; la tiene el dueño y ningún rol de ejemplo (T1)
begin;
do $$
declare p record;
begin
  select * into p from public.permisos where clave = 'logistica.cliente_telefonos.ver';
  if not found then
    raise exception 'falta la clave en el catálogo';
  end if;
  if p.modulo <> 'logistica' or not p.por_origen or p.con_alcance then
    raise exception 'la clave debía ser de logística, por origen y sin alcance: %', row_to_json(p);
  end if;
  if to_regprocedure('public.' || p.aplicado_en || '(uuid)') is null then
    raise exception 'aplicado_en nombra una función que no existe: %', p.aplicado_en;
  end if;
  if not exists (select 1 from public.roles_permisos rp join public.roles r on r.id = rp.rol_id
                  where r.clave = 'dueno' and rp.permiso_clave = p.clave and rp.origen_id is null and rp.alcance = 'todos') then
    raise exception 'el dueño no tiene la clave en todo origen';
  end if;
  if exists (select 1 from public.roles_permisos rp join public.roles r on r.id = rp.rol_id
              where r.clave in ('asesor', 'logistica', 'repuestos') and rp.permiso_clave = p.clave) then
    raise exception 'un rol de ejemplo trae la clave';
  end if;
end $$;
rollback;

-- @test telefonos en logística: con la clave y la unidad visible, el nombre y los teléfonos sin enmascarar, en orden (T2)
begin;
do $$
declare
  fl uuid := pg_temp.tlg_flujo(); o uuid := pg_temp.tlg_origen_de(fl); f uuid := pg_temp.tlg_fase(fl, 'tlg en camino', 10);
  asesor uuid := pg_temp.tlg_persona(array['leads.ver:propios', 'leads.crear:todos']);
  logi uuid := pg_temp.tlg_persona(array['logistica.ver:todos:' || o, 'vehiculos.ver:todos:' || o, 'logistica.cliente_telefonos.ver:todos:' || o]);
  principal text := pg_temp.tlg_numero(); primero text := pg_temp.tlg_numero(); segundo text := pg_temp.tlg_numero();
  l uuid; v uuid; r jsonb; v_claves text[];
begin
  l := pg_temp.tlg_lead(asesor, principal);
  -- El segundo se crea antes: el orden es por creado_en, no por cómo se insertó.
  perform pg_temp.tlg_extra(l, segundo, null, interval '1 hour');
  perform pg_temp.tlg_extra(l, primero, 'Oficina', interval '2 hours');
  v := pg_temp.tlg_vehiculo(o, f, l);
  r := pg_temp.tlg_lee(logi, v);
  if r is null or r ? 'error' then
    raise exception 'con la clave debía ver los teléfonos y dio %', r;
  end if;
  select array_agg(k order by k) into v_claves from jsonb_object_keys(r) k;
  if v_claves is distinct from array['estado', 'nombre', 'telefonos'] then
    raise exception 'claves de más o de menos: %', v_claves;
  end if;
  if r ->> 'estado' <> 'cliente' or r ->> 'nombre' <> 'TLG Cliente' then
    raise exception 'estado o nombre: %', r;
  end if;
  if jsonb_path_query_array(r, '$.telefonos[*].numero') is distinct from to_jsonb(array[principal, primero, segundo]) then
    raise exception 'los números (sin enmascarar, el principal primero y los extras por creado_en): %', r -> 'telefonos';
  end if;
  if jsonb_path_query_array(r, '$.telefonos[*].principal') is distinct from '[true, false, false]'::jsonb then
    raise exception 'sólo el primero es el principal: %', r -> 'telefonos';
  end if;
  if jsonb_path_query_array(r, '$.telefonos[*].etiqueta') is distinct from '[null, "Oficina", null]'::jsonb then
    raise exception 'las etiquetas: %', r -> 'telefonos';
  end if;
  if exists (select 1 from jsonb_array_elements(r -> 'telefonos') t
              where (select array_agg(k order by k) from jsonb_object_keys(t) k) is distinct from array['etiqueta', 'numero', 'principal']) then
    raise exception 'un teléfono con claves de más o de menos: %', r -> 'telefonos';
  end if;
end $$;
rollback;

-- @test telefonos en logística: sin la clave, con la clave en otro origen o sin ver la unidad, null (T3)
begin;
do $$
declare
  fl uuid := pg_temp.tlg_flujo(); o uuid := pg_temp.tlg_origen_de(fl); f uuid := pg_temp.tlg_fase(fl, 'tlg en camino', 10);
  otro uuid := pg_temp.tlg_origen_de(pg_temp.tlg_flujo());
  asesor uuid := pg_temp.tlg_persona(array['leads.ver:propios', 'leads.crear:todos']);
  sin_clave uuid := pg_temp.tlg_persona(array['logistica.ver:todos:' || o, 'vehiculos.ver:todos:' || o]);
  en_otro uuid := pg_temp.tlg_persona(array['logistica.ver:todos:' || o, 'vehiculos.ver:todos:' || o, 'logistica.cliente_telefonos.ver:todos:' || otro]);
  sin_log uuid := pg_temp.tlg_persona(array['logistica.ver:todos:' || otro, 'vehiculos.ver:todos:' || o, 'logistica.cliente_telefonos.ver:todos:' || o]);
  sin_veh uuid := pg_temp.tlg_persona(array['logistica.ver:todos:' || o, 'logistica.cliente_telefonos.ver:todos:' || o]);
  propios uuid := pg_temp.tlg_persona(array['logistica.ver:propios:' || o, 'vehiculos.ver:todos:' || o, 'logistica.cliente_telefonos.ver:todos:' || o]);
  l uuid; v uuid; v_propio uuid;
begin
  l := pg_temp.tlg_lead(asesor, pg_temp.tlg_numero());
  v := pg_temp.tlg_vehiculo(o, f, l);
  v_propio := pg_temp.tlg_vehiculo(o, f, l, propios);
  perform pg_temp.tlg_nulo('sin la clave', pg_temp.tlg_lee(sin_clave, v));
  perform pg_temp.tlg_nulo('con la clave en otro origen', pg_temp.tlg_lee(en_otro, v));
  perform pg_temp.tlg_nulo('sin logistica.ver en el origen', pg_temp.tlg_lee(sin_log, v));
  perform pg_temp.tlg_nulo('sin vehiculos.ver', pg_temp.tlg_lee(sin_veh, v));
  perform pg_temp.tlg_nulo('con logistica.ver «propios» sobre una unidad ajena', pg_temp.tlg_lee(propios, v));
  -- La suya (la creó) sí la ve: «propios» no es «nada».
  if pg_temp.tlg_lee(propios, v_propio) ->> 'estado' is distinct from 'cliente' then
    raise exception 'con «propios» sobre la suya debía verla: %', pg_temp.tlg_lee(propios, v_propio);
  end if;
end $$;
rollback;

-- @test telefonos en logística: fuera de logística (sin fase, fase sin es_logistica, no ganada, papelera, inexistente) y al salir, null (T4)
begin;
do $$
declare
  -- Un origen de subasta: la no ganada vive en su fase de subasta.
  fl uuid := pg_temp.tlg_flujo('subasta'); o uuid := pg_temp.tlg_origen_de(fl);
  f uuid := pg_temp.tlg_fase(fl, 'tlg en camino', 10); f_no uuid := pg_temp.tlg_fase(fl, 'tlg vitrina', 20, false);
  asesor uuid := pg_temp.tlg_persona(array['leads.ver:propios', 'leads.crear:todos']);
  logi uuid := pg_temp.tlg_persona(array['logistica.ver:todos:' || o, 'vehiculos.ver:todos:' || o, 'logistica.cliente_telefonos.ver:todos:' || o]);
  l uuid; v uuid; v_sin_fase uuid; v_no_log uuid; v_ng uuid; v_papelera uuid; f_sub uuid;
begin
  l := pg_temp.tlg_lead(asesor, pg_temp.tlg_numero());
  v := pg_temp.tlg_vehiculo(o, f, l);
  v_sin_fase := pg_temp.tlg_vehiculo(o, null, l);
  v_no_log := pg_temp.tlg_vehiculo(o, f_no, l);
  -- Una no ganada está en el tramo de subasta: la fase con es_subasta (también de logística: la cadena la mostraría si contara).
  insert into public.fases (flujo_id, nombre, orden, es_logistica, es_subasta) values (fl, 'tlg subasta', 5, true, true) returning id into f_sub;
  insert into public.vehiculos (origen_id, titulo, fase_id, fase_desde, estado_subasta, subasta_resultado, subasta_resuelta_en)
  values (o, 'tlg no ganada', f_sub, now(), 'vendida', 'no_ganada', now()) returning id into v_ng;
  update public.vehiculos set lead_id = l where id = v_ng;
  if (select situacion from public.vehiculos where id = v_ng) <> 'no_ganada' then
    raise exception 'el terreno: la no ganada no quedó no_ganada';
  end if;
  v_papelera := pg_temp.tlg_vehiculo(o, f, l);
  update public.vehiculos set eliminado_en = now(), eliminado_por = logi where id = v_papelera;

  perform pg_temp.tlg_nulo('sin fase', pg_temp.tlg_lee(logi, v_sin_fase));
  perform pg_temp.tlg_nulo('en una fase sin es_logistica', pg_temp.tlg_lee(logi, v_no_log));
  perform pg_temp.tlg_nulo('no ganada', pg_temp.tlg_lee(logi, v_ng));
  perform pg_temp.tlg_nulo('en la papelera', pg_temp.tlg_lee(logi, v_papelera));
  perform pg_temp.tlg_nulo('inexistente', pg_temp.tlg_lee(logi, gen_random_uuid()));
  perform pg_temp.tlg_nulo('sin id', pg_temp.tlg_lee(logi, null));

  -- Sale de logística: antes la ve, después no.
  if pg_temp.tlg_lee(logi, v) ->> 'estado' is distinct from 'cliente' then
    raise exception 'en logística debía verla: %', pg_temp.tlg_lee(logi, v);
  end if;
  update public.vehiculos set fase_id = f_no, fase_desde = now() where id = v;
  perform pg_temp.tlg_nulo('al salir de logística', pg_temp.tlg_lee(logi, v));
end $$;
rollback;

-- @test telefonos en logística: sin lead, sin_cliente; lead en la papelera o en limbo, no_disponible (T5)
begin;
do $$
declare
  fl uuid := pg_temp.tlg_flujo(); o uuid := pg_temp.tlg_origen_de(fl); f uuid := pg_temp.tlg_fase(fl, 'tlg en camino', 10);
  asesor uuid := pg_temp.tlg_persona(array['leads.ver:propios', 'leads.crear:todos']);
  logi uuid := pg_temp.tlg_persona(array['logistica.ver:todos:' || o, 'vehiculos.ver:todos:' || o, 'logistica.cliente_telefonos.ver:todos:' || o]);
  l_papelera uuid; l_limbo uuid; v_sin uuid; v_papelera uuid; v_limbo uuid;
begin
  v_sin := pg_temp.tlg_vehiculo(o, f);
  perform pg_temp.tlg_estado('sin lead vinculado', pg_temp.tlg_lee(logi, v_sin), 'sin_cliente');

  l_papelera := pg_temp.tlg_lead(asesor, pg_temp.tlg_numero());
  v_papelera := pg_temp.tlg_vehiculo(o, f, l_papelera);
  update public.leads set eliminado_en = now() where id = l_papelera;
  perform pg_temp.tlg_estado('lead en la papelera', pg_temp.tlg_lee(logi, v_papelera), 'no_disponible');

  l_limbo := pg_temp.tlg_lead(asesor, pg_temp.tlg_numero());
  v_limbo := pg_temp.tlg_vehiculo(o, f, l_limbo);
  if pg_temp.tlg_lee(logi, v_limbo) ->> 'estado' is distinct from 'cliente' then
    raise exception 'con el lead en una cartera debía verlo: %', pg_temp.tlg_lee(logi, v_limbo);
  end if;
  update public.leads_asesores set revocado_en = now() where lead_id = l_limbo;
  perform pg_temp.tlg_estado('lead en limbo', pg_temp.tlg_lee(logi, v_limbo), 'no_disponible');
end $$;
rollback;

-- @test telefonos en logística: con la clave que abre la ficha, lo mismo y además el lead; en otro origen, null (T7)
begin;
do $$
declare
  fl uuid := pg_temp.tlg_flujo(); o uuid := pg_temp.tlg_origen_de(fl); f uuid := pg_temp.tlg_fase(fl, 'tlg en camino', 10);
  otro uuid := pg_temp.tlg_origen_de(pg_temp.tlg_flujo());
  asesor uuid := pg_temp.tlg_persona(array['leads.ver:propios', 'leads.crear:todos']);
  abre uuid := pg_temp.tlg_persona(array['logistica.ver:todos:' || o, 'vehiculos.ver:todos:' || o, 'logistica.cliente.ver:todos:' || o]);
  en_otro uuid := pg_temp.tlg_persona(array['logistica.ver:todos:' || o, 'vehiculos.ver:todos:' || o, 'logistica.cliente.ver:todos:' || otro]);
  -- Los teléfonos en este origen y la ficha en otro: las claves de siempre, sin el lead.
  mixta uuid := pg_temp.tlg_persona(array['logistica.ver:todos:' || o, 'vehiculos.ver:todos:' || o, 'logistica.cliente_telefonos.ver:todos:' || o,
                                          'logistica.cliente.ver:todos:' || otro]);
  principal text := pg_temp.tlg_numero();
  l uuid; v uuid; r jsonb; v_claves text[];
begin
  l := pg_temp.tlg_lead(asesor, principal);
  v := pg_temp.tlg_vehiculo(o, f, l);
  r := pg_temp.tlg_lee(abre, v);
  select array_agg(k order by k) into v_claves from jsonb_object_keys(r) k;
  if v_claves is distinct from array['estado', 'lead_id', 'nombre', 'telefonos'] or (r ->> 'lead_id')::uuid is distinct from l
     or r #>> '{telefonos,0,numero}' is distinct from principal then
    raise exception 'con logistica.cliente.ver debía traer los teléfonos y el lead: %', r;
  end if;
  perform pg_temp.tlg_nulo('con logistica.cliente.ver en otro origen', pg_temp.tlg_lee(en_otro, v));
  r := pg_temp.tlg_lee(mixta, v);
  if r ->> 'estado' is distinct from 'cliente' or r ? 'lead_id' then
    raise exception 'con la clave de los teléfonos a secas en este origen no va el lead: %', r;
  end if;
  update public.leads set eliminado_en = now() where id = l;
  perform pg_temp.tlg_estado('lead en la papelera, con la clave que abre la ficha', pg_temp.tlg_lee(abre, v), 'no_disponible');
end $$;
rollback;

-- @test telefonos en logística: anon no la ejecuta y authenticated sí (T6)
begin;
do $$
begin
  if has_function_privilege('anon', 'public.logistica_cliente_telefonos(uuid)', 'execute') then
    raise exception 'anon puede ejecutar logistica_cliente_telefonos';
  end if;
  if not has_function_privilege('authenticated', 'public.logistica_cliente_telefonos(uuid)', 'execute') then
    raise exception 'authenticated no puede ejecutar logistica_cliente_telefonos';
  end if;
  if not (select p.prosecdef and p.proconfig @> array['search_path=""'] from pg_proc p where p.oid = 'public.logistica_cliente_telefonos(uuid)'::regprocedure) then
    raise exception 'debía ser «definer» con search_path vacío';
  end if;
end $$;
rollback;
