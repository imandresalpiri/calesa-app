-- La ficha del cliente por trabajo: `logistica.cliente.ver`, `repuestos.cliente.ver` y `lead_ficha_por_trabajo()`. No depende de otro archivo
-- (`SOLO=areas/leads/ficha-por-trabajo.sql`). Cada bloque abre su transacción y la revierte.
--
-- Qué asegura:
--   F1. Las dos claves con su forma; su `aplicado_en` nombra funciones que existen; las tiene el dueño y ningún rol de ejemplo.
--   F2. Con un vehículo del lead en logística: el lead ajeno con claves exactas, los teléfonos sin enmascarar y en orden, y nada «solo la cartera».
--   F3. Por logística, null: sin la clave, en otro origen, sin ver la unidad, «propios» ajeno, fuera de logística y al salir de ella.
--   F4. Con un proyecto de repuestos abierto, lo mismo; cerrado, eliminado, sin `repuestos.ver` o sin la clave, null; al reabrirlo vuelve.
--   F5. Lead en la papelera o en limbo: no_disponible exacto; sin razón, null también entonces.
--   F6. Con este acceso las lecturas de siempre (la ficha, la cartera, los teléfonos, la vista y la tabla) siguen sin dar el lead.
--   F7. Ninguna escritura del lead pasa con este acceso, aun con todas las claves de leads en «propios»; la cartera queda idéntica.
--   F8. `anon` no la ejecuta; `authenticated` sí; «definer» con search_path vacío.

create or replace function pg_temp.lft_sin_duena() returns void language plpgsql as $f$
begin
  if not exists (select 1 from auth.users) then
    insert into auth.users (id, email, raw_app_meta_data) values (gen_random_uuid(), 'relleno-lft@ejemplo.com', '{"invitado": true}');
  end if;
end $f$;

-- Una persona con un rol propio: cada concesión es `clave:alcance` o `clave:alcance:origen`.
create or replace function pg_temp.lft_persona(p_concesiones text[]) returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid(); v_rol uuid; c text;
begin
  perform pg_temp.lft_sin_duena();
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  update public.perfiles set nombre = 'LFT ' || substr(v_id::text, 1, 8) where id = v_id;
  delete from public.usuarios_roles where usuario_id = v_id;
  insert into public.roles (clave, nombre) values ('lft_' || substr(v_id::text, 1, 8), 'lft ' || substr(v_id::text, 1, 8)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (v_id, v_rol, true);
  foreach c in array p_concesiones loop
    insert into public.roles_permisos (rol_id, permiso_clave, alcance, origen_id)
    values (v_rol, split_part(c, ':', 1), split_part(c, ':', 2)::public.alcance_permiso, nullif(split_part(c, ':', 3), '')::uuid);
  end loop;
  return v_id;
end $f$;

-- Quien trabaja en logística en ese origen, con la clave que abre la ficha.
create or replace function pg_temp.lft_de_logistica(p_origen uuid, p_mas text[] default '{}') returns uuid language sql as $f$
  select pg_temp.lft_persona(array['logistica.ver:todos:' || p_origen, 'vehiculos.ver:todos:' || p_origen, 'logistica.cliente.ver:todos:' || p_origen] || p_mas);
$f$;

-- Un origen nuevo (nace con su flujo de vehículos): el id del flujo.
create or replace function pg_temp.lft_flujo(p_tipo text default 'manual') returns uuid language plpgsql as $f$
declare o uuid; s text := substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);
begin
  insert into public.origenes (clave, nombre, tipo) values ('lft_' || s, 'lft origen ' || s, p_tipo::public.tipo_origen) returning id into o;
  return (select id from public.flujos where origen_id = o);
end $f$;

create or replace function pg_temp.lft_origen_de(p_flujo uuid) returns uuid language sql as $f$
  select origen_id from public.flujos where id = p_flujo;
$f$;

create or replace function pg_temp.lft_fase(p_flujo uuid, p_nombre text, p_orden int, p_logistica boolean default true) returns uuid language sql as $f$
  insert into public.fases (flujo_id, nombre, orden, es_logistica) values (p_flujo, p_nombre, p_orden, p_logistica) returning id;
$f$;

create or replace function pg_temp.lft_vehiculo(p_origen uuid, p_fase uuid, p_lead uuid default null, p_creado_por uuid default null) returns uuid
language plpgsql as $f$
declare v uuid;
begin
  insert into public.vehiculos (origen_id, titulo, fase_id, fase_desde, creado_por)
  values (p_origen, 'lft vehículo', p_fase, case when p_fase is null then null else now() end, p_creado_por) returning id into v;
  if p_lead is not null then
    update public.vehiculos set lead_id = p_lead where id = v;
  end if;
  return v;
end $f$;

-- Un proyecto de repuestos abierto con ese lead.
create or replace function pg_temp.lft_proyecto(p_lead uuid) returns uuid language sql as $f$
  insert into public.repuestos_proyectos (vehiculo_etiqueta, lead_id) values ('lft proyecto', p_lead) returning id;
$f$;

-- Un teléfono al azar con el código de Bolivia (dígitos, 11).
create or replace function pg_temp.lft_telefono() returns text language sql as $f$
  select '5917' || lpad((('x' || substr(md5(gen_random_uuid()::text), 1, 7))::bit(28)::int % 10000000)::text, 7, '0');
$f$;

-- Un lead en la cartera de quien lo crea, con su principal.
create or replace function pg_temp.lft_lead(p_de uuid, p_principal text default null) returns uuid language sql as $f$
  insert into public.leads (nombre, telefono_principal, creado_por) values ('LFT Cliente', coalesce(p_principal, pg_temp.lft_telefono()), p_de) returning id;
$f$;

create or replace function pg_temp.lft_como(p_quien uuid) returns void language plpgsql as $f$
begin
  perform set_config('request.jwt.claim.sub', p_quien::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_quien, 'role', 'authenticated')::text, true);
end $f$;

create or replace function pg_temp.lft_sin_sesion() returns void language plpgsql as $f$
begin
  perform set_config('request.jwt.claim.sub', '', true);
  perform set_config('request.jwt.claim.role', '', true);
  perform set_config('request.jwt.claims', '', true);
end $f$;

-- Una consulta de un valor como esa persona (authenticated): su jsonb, o `{error, mensaje}` si falla. Al volver no queda sesión: lo que sigue
-- del terreno lo arma la base.
create or replace function pg_temp.lft_valor(p_quien uuid, p_sql text) returns jsonb language plpgsql as $f$
declare v jsonb; v_m text; v_e text;
begin
  perform pg_temp.lft_como(p_quien);
  set local role authenticated;
  begin
    execute p_sql into v;
  exception when others then
    get stacked diagnostics v_m = message_text, v_e = returned_sqlstate;
    reset role;
    perform pg_temp.lft_sin_sesion();
    return jsonb_build_object('error', v_e, 'mensaje', v_m);
  end;
  reset role;
  perform pg_temp.lft_sin_sesion();
  return v;
end $f$;

create or replace function pg_temp.lft_lee(p_quien uuid, p_lead uuid) returns jsonb language sql as $f$
  select pg_temp.lft_valor(p_quien, format('select public.lead_ficha_por_trabajo(%L)', p_lead));
$f$;

create or replace function pg_temp.lft_nulo(p_que text, p_r jsonb) returns void language plpgsql as $f$
begin
  if p_r is not null then
    raise exception '%: debía dar null y dio %', p_que, p_r;
  end if;
end $f$;

-- La ficha con esa razón.
create or replace function pg_temp.lft_abre(p_que text, p_r jsonb, p_razon text) returns void language plpgsql as $f$
begin
  if (p_r ->> 'estado') is distinct from 'lead' or (p_r ->> 'razon') is distinct from p_razon then
    raise exception '%: debía abrir la ficha por % y dio %', p_que, p_razon, p_r;
  end if;
end $f$;

create or replace function pg_temp.lft_no_disponible(p_que text, p_r jsonb) returns void language plpgsql as $f$
begin
  if p_r is distinct from '{"estado": "no_disponible"}'::jsonb then
    raise exception '%: debía dar sólo {estado: no_disponible} y dio %', p_que, p_r;
  end if;
end $f$;

-- @test ficha por trabajo: las dos claves con su forma; las tiene el dueño y ningún rol de ejemplo (F1)
begin;
do $$
declare p record; v_f text; v_vistas int := 0;
begin
  for p in select pe.*, e.modulo as m, e.por_origen as po, e.aplicado as a
             from (values ('logistica.cliente.ver', 'logistica', true, 'lead_ficha_por_trabajo, logistica_cliente_telefonos'),
                          ('repuestos.cliente.ver', 'repuestos', false, 'lead_ficha_por_trabajo')) e (clave, modulo, por_origen, aplicado)
             join public.permisos pe on pe.clave = e.clave loop
    v_vistas := v_vistas + 1;
    if p.modulo <> p.m or p.por_origen <> p.po or p.con_alcance or p.aplicado_en <> p.a then
      raise exception 'la forma de %: %', p.clave, row_to_json(p);
    end if;
    foreach v_f in array string_to_array(p.aplicado_en, ', ') loop
      if to_regprocedure('public.' || v_f || '(uuid)') is null then
        raise exception 'aplicado_en de % nombra una función que no existe: %', p.clave, v_f;
      end if;
    end loop;
    if not exists (select 1 from public.roles_permisos rp join public.roles r on r.id = rp.rol_id
                    where r.clave = 'dueno' and rp.permiso_clave = p.clave and rp.origen_id is null and rp.alcance = 'todos') then
      raise exception 'el dueño no tiene %', p.clave;
    end if;
    if exists (select 1 from public.roles_permisos rp join public.roles r on r.id = rp.rol_id
                where r.clave in ('asesor', 'logistica', 'repuestos') and rp.permiso_clave = p.clave) then
      raise exception 'un rol de ejemplo trae %', p.clave;
    end if;
  end loop;
  if v_vistas <> 2 then
    raise exception 'faltan claves en el catálogo: % de 2', v_vistas;
  end if;
end $$;
rollback;

-- @test ficha por trabajo: con un vehículo en logística, el lead ajeno con claves exactas y sin lo privado (F2)
begin;
do $$
declare
  fl uuid := pg_temp.lft_flujo(); o uuid := pg_temp.lft_origen_de(fl); f uuid := pg_temp.lft_fase(fl, 'lft en camino', 10);
  asesor uuid := pg_temp.lft_persona(array['leads.ver:propios', 'leads.crear:todos']);
  logi uuid := pg_temp.lft_de_logistica(o);
  principal text := pg_temp.lft_telefono(); primero text := pg_temp.lft_telefono(); segundo text := pg_temp.lft_telefono();
  l uuid; r jsonb; v_claves text[];
begin
  insert into public.leads_campos (clave, etiqueta, tipo, orden, solo_cartera) values
    ('lft_publico', 'LFT público', 'texto', 9001, false), ('lft_privado', 'LFT privado', 'texto', 9002, true);
  l := pg_temp.lft_lead(asesor, principal);
  update public.leads set atributos = '{"lft_publico": "a la vista", "lft_privado": "secreto-lft"}' where id = l;
  -- El segundo se crea antes: el orden es por creado_en, no por cómo se insertó.
  insert into public.leads_telefonos (lead_id, telefono, etiqueta, creado_en) values
    (l, segundo, null, now() - interval '1 hour'), (l, primero, 'Oficina', now() - interval '2 hours');
  perform pg_temp.lft_vehiculo(o, f, l);
  r := pg_temp.lft_lee(logi, l);
  perform pg_temp.lft_abre('con la clave y el vehículo en logística', r, 'logistica');
  select array_agg(k order by k) into v_claves from jsonb_object_keys(r) k;
  if v_claves is distinct from array['atributos', 'creado_en', 'estado', 'id', 'nombre', 'numero_propio', 'numero_propio_creador',
                                     'origen_lead_id', 'razon', 'telefono', 'telefono_cc', 'telefonos', 'tiene_nombre', 'tipo_lead_id'] then
    raise exception 'claves de más o de menos: %', v_claves;
  end if;
  if (r ->> 'id')::uuid <> l or r ->> 'nombre' <> 'LFT Cliente' or r ->> 'telefono' <> principal then
    raise exception 'el lead con su teléfono sin enmascarar: %', r;
  end if;
  if r ->> 'tiene_nombre' is distinct from (select p.nombre from public.perfiles p where p.id = asesor) then
    raise exception 'quién lo tiene: %', r ->> 'tiene_nombre';
  end if;
  if r -> 'atributos' is distinct from '{"lft_publico": "a la vista"}'::jsonb then
    raise exception 'los atributos debían ser sólo los públicos: %', r -> 'atributos';
  end if;
  if jsonb_path_query_array(r, '$.telefonos[*].telefono') is distinct from to_jsonb(array[primero, segundo])
     or jsonb_path_query_array(r, '$.telefonos[*].etiqueta') is distinct from '["Oficina", null]'::jsonb then
    raise exception 'los extras, sin enmascarar y por creado_en: %', r -> 'telefonos';
  end if;
  if exists (select 1 from jsonb_array_elements(r -> 'telefonos') t
              where (select array_agg(k order by k) from jsonb_object_keys(t) k) is distinct from array['etiqueta', 'id', 'telefono']) then
    raise exception 'un teléfono con claves de más o de menos: %', r -> 'telefonos';
  end if;
end $$;
rollback;

-- @test ficha por trabajo: por logística, null sin la clave, sin ver la unidad, fuera de logística y al salir (F3)
begin;
do $$
declare
  fl uuid := pg_temp.lft_flujo('subasta'); o uuid := pg_temp.lft_origen_de(fl);
  f uuid := pg_temp.lft_fase(fl, 'lft en camino', 10); f_no uuid := pg_temp.lft_fase(fl, 'lft vitrina', 20, false); f_sub uuid;
  otro uuid := pg_temp.lft_origen_de(pg_temp.lft_flujo());
  asesor uuid := pg_temp.lft_persona(array['leads.ver:propios', 'leads.crear:todos']);
  logi uuid := pg_temp.lft_de_logistica(o);
  -- Ve la unidad y los teléfonos, pero no abre la ficha.
  sin_clave uuid := pg_temp.lft_persona(array['logistica.ver:todos:' || o, 'vehiculos.ver:todos:' || o, 'logistica.cliente_telefonos.ver:todos:' || o]);
  en_otro uuid := pg_temp.lft_persona(array['logistica.ver:todos', 'vehiculos.ver:todos', 'logistica.cliente.ver:todos:' || otro]);
  sin_log uuid := pg_temp.lft_persona(array['logistica.ver:todos:' || otro, 'vehiculos.ver:todos:' || o, 'logistica.cliente.ver:todos:' || o]);
  sin_veh uuid := pg_temp.lft_persona(array['logistica.ver:todos:' || o, 'logistica.cliente.ver:todos:' || o]);
  propios uuid := pg_temp.lft_persona(array['logistica.ver:propios:' || o, 'vehiculos.ver:todos:' || o, 'logistica.cliente.ver:todos:' || o]);
  l uuid := pg_temp.lft_lead(asesor); l2 uuid; v uuid; x uuid;
begin
  v := pg_temp.lft_vehiculo(o, f, l);
  perform pg_temp.lft_abre('el terreno', pg_temp.lft_lee(logi, l), 'logistica');
  perform pg_temp.lft_nulo('sin la clave (sólo la de los teléfonos)', pg_temp.lft_lee(sin_clave, l));
  perform pg_temp.lft_nulo('con la clave en otro origen', pg_temp.lft_lee(en_otro, l));
  perform pg_temp.lft_nulo('sin logistica.ver en el origen', pg_temp.lft_lee(sin_log, l));
  perform pg_temp.lft_nulo('sin vehiculos.ver', pg_temp.lft_lee(sin_veh, l));
  perform pg_temp.lft_nulo('con logistica.ver «propios» sobre una unidad ajena', pg_temp.lft_lee(propios, l));
  l2 := pg_temp.lft_lead(asesor);
  perform pg_temp.lft_vehiculo(o, f, l2, propios);
  perform pg_temp.lft_abre('con «propios» sobre la suya', pg_temp.lft_lee(propios, l2), 'logistica');

  -- Cada forma de no estar en logística, con un lead propio de ese vehículo.
  l2 := pg_temp.lft_lead(asesor);
  perform pg_temp.lft_nulo('sin ningún vehículo', pg_temp.lft_lee(logi, l2));
  perform pg_temp.lft_vehiculo(o, null, l2);
  perform pg_temp.lft_nulo('sin fase', pg_temp.lft_lee(logi, l2));
  perform pg_temp.lft_vehiculo(o, f_no, l2);
  perform pg_temp.lft_nulo('en una fase sin es_logistica', pg_temp.lft_lee(logi, l2));
  insert into public.fases (flujo_id, nombre, orden, es_logistica, es_subasta) values (fl, 'lft subasta', 5, true, true) returning id into f_sub;
  insert into public.vehiculos (origen_id, titulo, fase_id, fase_desde, estado_subasta, subasta_resultado, subasta_resuelta_en)
  values (o, 'lft no ganada', f_sub, now(), 'vendida', 'no_ganada', now()) returning id into x;
  update public.vehiculos set lead_id = l2 where id = x;
  if (select situacion from public.vehiculos where id = x) <> 'no_ganada' then
    raise exception 'el terreno: la no ganada no quedó no_ganada';
  end if;
  perform pg_temp.lft_nulo('no ganada', pg_temp.lft_lee(logi, l2));
  x := pg_temp.lft_vehiculo(o, f, l2);
  perform pg_temp.lft_abre('antes de la papelera', pg_temp.lft_lee(logi, l2), 'logistica');
  update public.vehiculos set eliminado_en = now(), eliminado_por = logi where id = x;
  perform pg_temp.lft_nulo('el vehículo en la papelera', pg_temp.lft_lee(logi, l2));
  perform pg_temp.lft_nulo('un lead inexistente', pg_temp.lft_lee(logi, gen_random_uuid()));
  perform pg_temp.lft_nulo('sin id', pg_temp.lft_lee(logi, null));

  -- Sale de logística, o se desvincula: el acceso se va solo.
  update public.vehiculos set fase_id = f_no, fase_desde = now() where id = v;
  perform pg_temp.lft_nulo('al salir de logística', pg_temp.lft_lee(logi, l));
  update public.vehiculos set fase_id = f, fase_desde = now() where id = v;
  perform pg_temp.lft_abre('al volver a logística', pg_temp.lft_lee(logi, l), 'logistica');
  update public.vehiculos set lead_id = null where id = v;
  perform pg_temp.lft_nulo('al desvincularlo', pg_temp.lft_lee(logi, l));
end $$;
rollback;

-- @test ficha por trabajo: con un proyecto de repuestos abierto la lee; cerrado, eliminado, sin ver repuestos o sin la clave, null (F4)
begin;
do $$
declare
  fl uuid := pg_temp.lft_flujo(); o uuid := pg_temp.lft_origen_de(fl); f uuid := pg_temp.lft_fase(fl, 'lft en camino', 10);
  asesor uuid := pg_temp.lft_persona(array['leads.ver:propios', 'leads.crear:todos']);
  rep uuid := pg_temp.lft_persona(array['repuestos.ver:todos', 'repuestos.cliente.ver:todos']);
  sin_clave uuid := pg_temp.lft_persona(array['repuestos.ver:todos']);
  sin_ver uuid := pg_temp.lft_persona(array['repuestos.cliente.ver:todos']);
  las_dos uuid := pg_temp.lft_de_logistica(o, array['repuestos.ver:todos', 'repuestos.cliente.ver:todos']);
  l uuid := pg_temp.lft_lead(asesor); p uuid;
begin
  perform pg_temp.lft_nulo('sin proyecto', pg_temp.lft_lee(rep, l));
  p := pg_temp.lft_proyecto(l);
  perform pg_temp.lft_abre('con el proyecto abierto', pg_temp.lft_lee(rep, l), 'repuestos');
  perform pg_temp.lft_nulo('sin la clave', pg_temp.lft_lee(sin_clave, l));
  perform pg_temp.lft_nulo('sin repuestos.ver', pg_temp.lft_lee(sin_ver, l));
  update public.repuestos_proyectos set cerrado_en = now() where id = p;
  perform pg_temp.lft_nulo('cerrado', pg_temp.lft_lee(rep, l));
  update public.repuestos_proyectos set cerrado_en = null where id = p;
  perform pg_temp.lft_abre('reabierto', pg_temp.lft_lee(rep, l), 'repuestos');
  -- Con las dos razones se dice la de logística.
  perform pg_temp.lft_abre('sólo la de repuestos', pg_temp.lft_lee(las_dos, l), 'repuestos');
  perform pg_temp.lft_vehiculo(o, f, l);
  perform pg_temp.lft_abre('las dos razones', pg_temp.lft_lee(las_dos, l), 'logistica');
  -- El vehículo en logística no es razón para quien sólo trabaja repuestos.
  update public.repuestos_proyectos set eliminado_en = now() where id = p;
  perform pg_temp.lft_nulo('eliminado', pg_temp.lft_lee(rep, l));
end $$;
rollback;

-- @test ficha por trabajo: lead en la papelera o en limbo, sólo no_disponible; sin razón, null también (F5)
begin;
do $$
declare
  fl uuid := pg_temp.lft_flujo(); o uuid := pg_temp.lft_origen_de(fl); f uuid := pg_temp.lft_fase(fl, 'lft en camino', 10);
  asesor uuid := pg_temp.lft_persona(array['leads.ver:propios', 'leads.crear:todos']);
  logi uuid := pg_temp.lft_de_logistica(o);
  rep uuid := pg_temp.lft_persona(array['repuestos.ver:todos', 'repuestos.cliente.ver:todos']);
  nadie uuid := pg_temp.lft_persona(array['logistica.ver:todos', 'vehiculos.ver:todos', 'repuestos.ver:todos']);
  l_papelera uuid := pg_temp.lft_lead(asesor); l_limbo uuid := pg_temp.lft_lead(asesor);
begin
  perform pg_temp.lft_vehiculo(o, f, l_papelera);
  perform pg_temp.lft_proyecto(l_papelera);
  perform pg_temp.lft_vehiculo(o, f, l_limbo);
  perform pg_temp.lft_proyecto(l_limbo);
  update public.leads set eliminado_en = now() where id = l_papelera;
  update public.leads_asesores set revocado_en = now() where lead_id = l_limbo;
  perform pg_temp.lft_no_disponible('papelera, por logística', pg_temp.lft_lee(logi, l_papelera));
  perform pg_temp.lft_no_disponible('papelera, por repuestos', pg_temp.lft_lee(rep, l_papelera));
  perform pg_temp.lft_no_disponible('limbo, por logística', pg_temp.lft_lee(logi, l_limbo));
  perform pg_temp.lft_no_disponible('limbo, por repuestos', pg_temp.lft_lee(rep, l_limbo));
  perform pg_temp.lft_nulo('papelera, sin razón', pg_temp.lft_lee(nadie, l_papelera));
  perform pg_temp.lft_nulo('limbo, sin razón', pg_temp.lft_lee(nadie, l_limbo));
end $$;
rollback;

-- @test ficha por trabajo: las lecturas de siempre no se abren con este acceso (F6)
begin;
do $$
declare
  fl uuid := pg_temp.lft_flujo(); o uuid := pg_temp.lft_origen_de(fl); f uuid := pg_temp.lft_fase(fl, 'lft en camino', 10);
  asesor uuid := pg_temp.lft_persona(array['leads.ver:propios', 'leads.crear:todos']);
  -- Una ve leads «propios» (y no tiene éste); la otra, ninguno.
  con_propios uuid := pg_temp.lft_de_logistica(o, array['leads.ver:propios', 'repuestos.ver:todos', 'repuestos.cliente.ver:todos']);
  sin_leads uuid := pg_temp.lft_de_logistica(o, array['repuestos.ver:todos', 'repuestos.cliente.ver:todos']);
  l uuid := pg_temp.lft_lead(asesor); q uuid; s text; r jsonb;
begin
  perform pg_temp.lft_vehiculo(o, f, l);
  perform pg_temp.lft_proyecto(l);
  foreach q in array array[con_propios, sin_leads] loop
    perform pg_temp.lft_abre('el terreno', pg_temp.lft_lee(q, l), 'logistica');
    foreach s in array array['lead_ficha', 'lead_cartera', 'lead_telefonos_leer', 'telefono_lead', 'atributos_lead'] loop
      r := pg_temp.lft_valor(q, format('select to_jsonb(public.%I(%L))', s, l));
      perform pg_temp.lft_nulo(s, r);
    end loop;
    foreach s in array array['leads_vista', 'leads_cartera_vista', 'leads', 'leads_asesores'] loop
      r := pg_temp.lft_valor(q, format('select to_jsonb(count(*)) from (select 1 from public.%I x where x.%I = %L) c', s,
                                       case s when 'leads_asesores' then 'lead_id' else 'id' end, l));
      if r is distinct from '0'::jsonb then
        raise exception '% debía dar cero filas y dio %', s, r;
      end if;
    end loop;
    r := pg_temp.lft_valor(q, format('select to_jsonb(count(*)) from public.lead_telefonos(%L)', l));
    if r is distinct from '0'::jsonb then
      raise exception 'lead_telefonos debía dar cero filas y dio %', r;
    end if;
  end loop;
end $$;
rollback;

-- @test ficha por trabajo: ninguna escritura del lead pasa con este acceso y la cartera queda idéntica (F7)
begin;
do $$
declare
  fl uuid := pg_temp.lft_flujo(); o uuid := pg_temp.lft_origen_de(fl); f uuid := pg_temp.lft_fase(fl, 'lft en camino', 10);
  asesor uuid := pg_temp.lft_persona(array['leads.ver:propios', 'leads.crear:todos']);
  destino uuid := pg_temp.lft_persona(array['leads.ver:propios', 'leads.crear:todos']);
  -- Las dos razones y todas las claves de acción de leads, en «propios».
  quien uuid := pg_temp.lft_de_logistica(o, array['repuestos.ver:todos', 'repuestos.cliente.ver:todos', 'repuestos.editar:todos',
    'vehiculos.editar:todos', 'leads.ver:propios', 'leads.crear:todos', 'leads.editar:propios', 'leads.telefonos_extra.editar:propios',
    'leads.compartir:propios', 'leads.transferir:propios', 'leads.eliminar:propios', 'leads.portal.gestionar:propios']);
  -- Y sin ninguna clave de leads.
  pelado uuid := pg_temp.lft_de_logistica(o, array['repuestos.ver:todos', 'repuestos.cliente.ver:todos', 'repuestos.editar:todos']);
  l uuid := pg_temp.lft_lead(asesor); veh uuid; libre uuid; tipo uuid := (select id from public.tipos_seguimiento order by orden limit 1);
  v_extra uuid; v_proy uuid; antes jsonb; despues jsonb; q uuid; c record; r jsonb; v_n int := 0;
begin
  insert into public.leads_telefonos (lead_id, telefono) values (l, pg_temp.lft_telefono()) returning id into v_extra;
  veh := pg_temp.lft_vehiculo(o, f, l);
  libre := pg_temp.lft_vehiculo(o, f, null, quien);
  v_proy := pg_temp.lft_proyecto(l);
  select jsonb_build_object('lead', to_jsonb(le), 'asesores', (select jsonb_agg(to_jsonb(a) order by a.usuario_id) from public.leads_asesores a where a.lead_id = l),
                            'telefonos', (select jsonb_agg(to_jsonb(t) order by t.id) from public.leads_telefonos t where t.lead_id = l))
    into antes from public.leads le where le.id = l;
  foreach q in array array[quien, pelado] loop
    perform pg_temp.lft_abre('el terreno', pg_temp.lft_lee(q, l), 'logistica');
    for c in select * from (values
      ('lead_guardar', format($q$select public.lead_guardar(%L, now(), '{"nombre": "Otro"}')$q$, l)),
      ('cambiar_telefono_lead', format($q$select to_jsonb(public.cambiar_telefono_lead(%L, now(), '', '78999901'))$q$, l)),
      ('verificar_telefono_de_lead', format($q$select to_jsonb(public.verificar_telefono_de_lead(%L, '', '78999902'))$q$, l)),
      ('verificar_telefono_extra', format($q$select to_jsonb(public.verificar_telefono_extra(%L, '', '78999904'))$q$, l)),
      ('lead_telefono_guardar', format($q$select to_jsonb(public.lead_telefono_guardar(%L, gen_random_uuid(), '', '78999903', null))$q$, l)),
      ('lead_telefono_quitar', format($q$select to_jsonb(public.lead_telefono_quitar(%L, %L))$q$, l, v_extra)),
      ('seguimiento_crear', format($q$select to_jsonb(public.seguimiento_crear(gen_random_uuid(), %L, jsonb_build_object('tipo_id', %L::uuid, 'titulo', 'LFT')))$q$, l, tipo)),
      ('recordatorio_crear', format($q$select to_jsonb(public.recordatorio_crear(gen_random_uuid(), %L, 'Llamar', now() + interval '1 day'))$q$, l)),
      ('oportunidad_crear', format($q$select to_jsonb(public.oportunidad_crear(gen_random_uuid(), %L, '{"titulo": "LFT"}'))$q$, l)),
      ('otorgar_portal', format($q$select to_jsonb(public.otorgar_portal(%L, 'clave-de-lft-1', null))$q$, l)),
      ('revocar_portal', format($q$select to_jsonb(public.revocar_portal(%L)::text)$q$, l)),
      ('portal_desbloquear', format($q$select to_jsonb(public.portal_desbloquear(%L)::text)$q$, l)),
      ('portal_estado', format($q$select to_jsonb(public.portal_estado(%L))$q$, l)),
      ('vehiculo_vincular', format($q$select to_jsonb(public.vehiculo_vincular(%L, (select actualizado_en from public.vehiculos where id = %L), %L))$q$, libre, libre, l)),
      ('vehiculo_interesado_marcar', format($q$select to_jsonb(public.vehiculo_interesado_marcar(%L, %L, null)::text)$q$, libre, l)),
      ('vehiculo_interesado_quitar', format($q$select to_jsonb(public.vehiculo_interesado_quitar(%L, %L)::text)$q$, libre, l)),
      ('lead_compartir', format($q$select to_jsonb(public.lead_compartir(%L, %L))$q$, l, destino)),
      ('lead_compartir consigo', format($q$select to_jsonb(public.lead_compartir(%L, %L))$q$, l, q)),
      ('lead_transferir', format($q$select to_jsonb(public.lead_transferir(%L, %L, %L))$q$, l, destino, asesor)),
      ('lead_revocar_acceso', format($q$select to_jsonb(public.lead_revocar_acceso(%L, %L))$q$, l, asesor)),
      ('lead_salir', format($q$select to_jsonb(public.lead_salir(%L)::text)$q$, l)),
      ('leads_papelera_enviar', format($q$select to_jsonb(public.leads_papelera_enviar(gen_random_uuid(), array[%L::uuid]))$q$, l)),
      ('lead_favorito_poner', format($q$select to_jsonb(public.lead_favorito_poner(%L, true)::text)$q$, l)),
      ('lead_tachado_poner', format($q$select to_jsonb(public.lead_tachado_poner(%L, true)::text)$q$, l)),
      -- Los módulos que guardan un lead: el trigger `lead_visible_al_escribir`.
      ('repuesto_proyecto_crear', format($q$select to_jsonb(public.repuesto_proyecto_crear(gen_random_uuid(), jsonb_build_object('vehiculo_etiqueta', 'LFT otro', 'lead_id', %L::uuid)))$q$, l))
    ) t (que, orden) loop
      r := pg_temp.lft_valor(q, c.orden);
      v_n := v_n + 1;
      if (r ->> 'error') is distinct from '42501' then
        raise exception '% debía dar 42501 y dio %', c.que, coalesce(r::text, 'null');
      end if;
    end loop;
    -- Directo sobre las tablas: se rechaza (sin grant) o no toca ninguna fila.
    for c in select * from (values
      ('leads', format($q$with t as (update public.leads set nombre = 'Otro' where id = %L returning 1) select to_jsonb(count(*)) from t$q$, l)),
      ('leads_asesores', format($q$with t as (insert into public.leads_asesores (lead_id, usuario_id, tipo_acceso) values (%L, %L, 'compartido') returning 1) select to_jsonb(count(*)) from t$q$, l, q)),
      ('leads_telefonos', format($q$with t as (delete from public.leads_telefonos where lead_id = %L returning 1) select to_jsonb(count(*)) from t$q$, l))
    ) t (que, orden) loop
      r := pg_temp.lft_valor(q, c.orden);
      if r is distinct from '0'::jsonb and (r ->> 'error') is distinct from '42501' then
        raise exception 'escribir directo en % debía rechazarse o tocar cero filas y dio %', c.que, coalesce(r::text, 'null');
      end if;
    end loop;
  end loop;
  if v_n < 50 then
    raise exception 'el recorrido se achicó: % llamadas', v_n;
  end if;
  select jsonb_build_object('lead', to_jsonb(le), 'asesores', (select jsonb_agg(to_jsonb(a) order by a.usuario_id) from public.leads_asesores a where a.lead_id = l),
                            'telefonos', (select jsonb_agg(to_jsonb(t) order by t.id) from public.leads_telefonos t where t.lead_id = l))
    into despues from public.leads le where le.id = l;
  if despues is distinct from antes then
    raise exception 'el lead, su cartera o sus teléfonos cambiaron: % → %', antes, despues;
  end if;
  if not exists (select 1 from public.vehiculos x where x.id = veh and x.lead_id = l) or not exists (select 1 from public.repuestos_proyectos x where x.id = v_proy and x.lead_id = l) then
    raise exception 'el vínculo del vehículo o del proyecto cambió';
  end if;
end $$;
rollback;

-- @test ficha por trabajo: anon no la ejecuta, authenticated sí, y es «definer» con search_path vacío (F8)
begin;
do $$
begin
  if has_function_privilege('anon', 'public.lead_ficha_por_trabajo(uuid)', 'execute') then
    raise exception 'anon puede ejecutar lead_ficha_por_trabajo';
  end if;
  if not has_function_privilege('authenticated', 'public.lead_ficha_por_trabajo(uuid)', 'execute') then
    raise exception 'authenticated no puede ejecutar lead_ficha_por_trabajo';
  end if;
  if not (select p.prosecdef and p.proconfig @> array['search_path=""'] from pg_proc p where p.oid = 'public.lead_ficha_por_trabajo(uuid)'::regprocedure) then
    raise exception 'debía ser «definer» con search_path vacío';
  end if;
end $$;
rollback;

-- @test ficha por trabajo: el número propio sólo para quien creó el lead o tiene leads.numero_global.ver, y nunca el global (F9)
begin;
do $$
declare
  fl uuid := pg_temp.lft_flujo(); o uuid := pg_temp.lft_origen_de(fl); f uuid := pg_temp.lft_fase(fl, 'lft en camino', 10);
  asesor uuid := pg_temp.lft_persona(array['leads.ver:propios', 'leads.crear:todos']);
  logi uuid := pg_temp.lft_de_logistica(o);
  con_permiso uuid := pg_temp.lft_de_logistica(o, array['leads.numero_global.ver:todos']);
  creadora uuid := pg_temp.lft_de_logistica(o);
  l uuid := pg_temp.lft_lead(asesor); l2 uuid := pg_temp.lft_lead(creadora); r jsonb; v_propio int; v_propio2 int;
begin
  perform pg_temp.lft_vehiculo(o, f, l);
  perform pg_temp.lft_vehiculo(o, f, l2);
  select n.numero into strict v_propio from public.leads_numeros_propios n where n.lead_id = l;
  select n.numero into strict v_propio2 from public.leads_numeros_propios n where n.lead_id = l2;

  r := pg_temp.lft_lee(logi, l);
  perform pg_temp.lft_abre('el terreno', r, 'logistica');
  if (r -> 'numero_propio') is distinct from 'null'::jsonb or (r -> 'numero_propio_creador') is distinct from 'null'::jsonb then
    raise exception 'sin el permiso y sin haberlo creado, ningún número: %', r;
  end if;

  r := pg_temp.lft_lee(con_permiso, l);
  if (r ->> 'numero_propio')::int is distinct from v_propio
     or r ->> 'numero_propio_creador' is distinct from (select p.nombre from public.perfiles p where p.id = asesor) then
    raise exception 'con el permiso, el propio con quien lo creó: %', r;
  end if;
  if r ? 'numero' then
    raise exception 'el global no viaja: %', r;
  end if;

  r := pg_temp.lft_lee(creadora, l2);
  perform pg_temp.lft_abre('la creadora', r, 'logistica');
  if (r ->> 'numero_propio')::int is distinct from v_propio2 or (r -> 'numero_propio_creador') is distinct from 'null'::jsonb then
    raise exception 'a quien lo creó, su número sin nombre: %', r;
  end if;
end $$;
rollback;
