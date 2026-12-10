-- `cotizaciones_destacadas_del_lead()`: las finales y las aprobadas de las cotizaciones de un lead, para la ranura y el principio de su fila de tarjetas. No depende de
-- otro archivo (`SOLO=areas/cotizaciones/destacadas-del-lead.sql`). El costo con volumen, `medir-cotizaciones-destacadas-del-lead.sql`.
--
-- Qué asegura:
--   DL1. Primero las finales, de la más nueva a la más vieja, y después las aprobadas, cada una una vez; ni preventas sin aprobar, ni la final inválida, ni la de la
--        papelera, ni lo de otro lead.
--   DL2. La RLS: con «propios» sólo las suyas (la final de otra persona no se insinúa) y sin cotizaciones.ver nada.
--   DL3. Acotada: de las finales, a lo sumo p_tamano + 1 (el «9+»); de las aprobadas, p_tamano; y el tamaño pedido no pasa de 10.

create temp sequence dl_telefono;

-- La primera cuenta nace dueña: existe antes que cualquier persona de la prueba.
create or replace function pg_temp.dl_persona(p_nombre text, p_concesiones jsonb) returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid(); v_rol uuid; c jsonb;
begin
  if not exists (select 1 from public.usuarios_roles ur join public.roles r on r.id = ur.rol_id where r.clave = 'dueno') then
    insert into auth.users (id, email, raw_app_meta_data) values (gen_random_uuid(), gen_random_uuid() || '@ejemplo.com', '{"invitado": true}');
  end if;
  insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
  values (v_id, v_id || '@ejemplo.com', '{"invitado": true}', jsonb_build_object('nombre', p_nombre));
  update public.perfiles set nombre = p_nombre where id = v_id;
  insert into public.roles (clave, nombre) values ('dl_' || substr(v_id::text, 1, 8), 'DL ' || substr(v_id::text, 1, 8)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (v_id, v_rol, true);
  for c in select * from jsonb_array_elements(p_concesiones) loop
    insert into public.roles_permisos (rol_id, permiso_clave, origen_id, alcance)
    values (v_rol, c ->> 'clave', nullif(c ->> 'origen', '')::uuid, coalesce(c ->> 'alcance', 'todos')::public.alcance_permiso);
  end loop;
  return v_id;
end $f$;

-- Un origen con su fórmula publicada vacía y un lead.
create or replace function pg_temp.dl_terreno(p_creador uuid) returns jsonb language plpgsql as $f$
declare o uuid; f uuid; l uuid;
begin
  insert into public.origenes (clave, nombre) values ('dl_' || substr(gen_random_uuid()::text, 1, 8), 'DL origen ' || substr(gen_random_uuid()::text, 1, 8)) returning id into o;
  insert into public.formulas (origen_id, version, estado, definicion, params, diseno, visibilidad) values (o, 1, 'publicada', '{"nodos": []}', '{}', '{}', '{}') returning id into f;
  insert into public.leads (nombre, telefono_principal, creado_por, origen_lead_id, atributos)
  values ('Cliente DL', '7228' || lpad(nextval('pg_temp.dl_telefono')::text, 4, '0'), p_creador, (select id from public.origenes_lead where clave = 'web'), '{}')
  returning id into l;
  return jsonb_build_object('o', o, 'f', f, 'l', l);
end $f$;

-- Una cotización del lead, hace `p_hace` minutos, con su vehículo propio (la final es una por vehículo).
create or replace function pg_temp.dl_cot(t jsonb, p_creador uuid, p_hace int, p_clase public.clase_cotizacion default 'preventa',
                                          p_estado public.estado_cotizacion default 'activa', p_aprobada boolean default false) returns uuid language plpgsql as $f$
declare c uuid; v uuid;
begin
  insert into public.vehiculos (origen_id, titulo) values ((t ->> 'o')::uuid, 'Auto DL') returning id into v;
  insert into public.cotizaciones (origen_id, lead_id, vehiculo_id, creado_por, formula_id, titulo, valores, fuentes, tipos_cambio, totales, total_base, clase, estado,
                                   version, creado_en)
  values ((t ->> 'o')::uuid, (t ->> 'l')::uuid, v, p_creador, (t ->> 'f')::uuid, 'DL', '{}', '{}', '{}', '{}', 10, p_clase, p_estado, 1,
          now() - make_interval(mins => p_hace))
  returning id into c;
  if p_aprobada then
    insert into public.cotizaciones_aprobadas (vehiculo_id, cotizacion_id, origen_id, creado_por, lead_id, monto, moneda)
    values (v, c, (t ->> 'o')::uuid, p_creador, (t ->> 'l')::uuid, 10, 'USD');
  end if;
  return c;
end $f$;

create or replace function pg_temp.dl_leer(p_quien uuid, p_lead uuid, p_tamano int default 10)
  returns table (id uuid, clase public.clase_cotizacion, aprobada boolean, orden bigint) language plpgsql as $f$
begin
  perform set_config('request.jwt.claim.sub', p_quien::text, true), set_config('request.jwt.claim.role', 'authenticated', true),
          set_config('request.jwt.claims', json_build_object('sub', p_quien, 'role', 'authenticated')::text, true);
  set local role authenticated;
  return query select d.id, d.clase, d.aprobada, d.ordinality
                 from public.cotizaciones_destacadas_del_lead(p_lead, p_tamano) with ordinality d;
  reset role;
exception when others then
  reset role;
  raise;
end $f$;

create or replace function pg_temp.dl_ids(p_quien uuid, p_lead uuid) returns uuid[] language sql as $f$
  select coalesce(array_agg(x.id order by x.orden), '{}') from pg_temp.dl_leer(p_quien, p_lead) x
$f$;

create or replace function pg_temp.dl_mira() returns uuid language sql as $f$
  select pg_temp.dl_persona('Mira Destacadas', jsonb_build_array(jsonb_build_object('clave', 'cotizaciones.ver'), jsonb_build_object('clave', 'leads.ver')))
$f$;

-- @test destacadas del lead: DL1 las finales primero, después las aprobadas; nada más
begin;
do $$
declare mira uuid := pg_temp.dl_mira(); t jsonb := pg_temp.dl_terreno(mira); u jsonb := pg_temp.dl_terreno(mira);
  f_vieja uuid; f_nueva uuid; a_vieja uuid; a_nueva uuid; papelera uuid;
begin
  f_vieja := pg_temp.dl_cot(t, mira, 50, 'final', 'activa', true);
  f_nueva := pg_temp.dl_cot(t, mira, 40, 'final', 'reportada', true);
  a_vieja := pg_temp.dl_cot(t, mira, 30, 'preventa', 'activa', true);
  a_nueva := pg_temp.dl_cot(t, mira, 20, 'preventa', 'activa', true);
  perform pg_temp.dl_cot(t, mira, 10);
  perform pg_temp.dl_cot(t, mira, 5, 'final', 'invalida');
  papelera := pg_temp.dl_cot(t, mira, 1, 'final', 'activa', true);
  update public.cotizaciones set eliminado_en = now() where id = papelera;
  perform pg_temp.dl_cot(u, mira, 1, 'final', 'activa', true);

  assert pg_temp.dl_ids(mira, (t ->> 'l')::uuid) = array[f_nueva, f_vieja, a_nueva, a_vieja],
    format('orden o conjunto: %s', pg_temp.dl_ids(mira, (t ->> 'l')::uuid));
  assert (select bool_and(x.aprobada) from pg_temp.dl_leer(mira, (t ->> 'l')::uuid) x), 'las cuatro son la aprobada de su vehículo';
  assert (select count(*) from pg_temp.dl_leer(mira, null)) = 0, 'sin lead, nada';
end $$;
rollback;

-- @test destacadas del lead: DL2 la RLS decide: «propios» sólo las suyas y sin cotizaciones.ver nada
begin;
do $$
declare mira uuid := pg_temp.dl_mira(); t jsonb := pg_temp.dl_terreno(mira);
  ana uuid := pg_temp.dl_persona('Ana DL', jsonb_build_array(jsonb_build_object('clave', 'cotizaciones.ver', 'alcance', 'propios')));
  sin uuid := pg_temp.dl_persona('Sin DL', jsonb_build_array(jsonb_build_object('clave', 'leads.ver')));
  de_mira uuid; de_ana uuid;
begin
  de_mira := pg_temp.dl_cot(t, mira, 20, 'final', 'activa', true);
  de_ana := pg_temp.dl_cot(t, ana, 10, 'preventa', 'activa', true);
  assert pg_temp.dl_ids(mira, (t ->> 'l')::uuid) = array[de_mira, de_ana], 'quien ve todo';
  assert pg_temp.dl_ids(ana, (t ->> 'l')::uuid) = array[de_ana], format('propios: %s', pg_temp.dl_ids(ana, (t ->> 'l')::uuid));
  assert pg_temp.dl_ids(sin, (t ->> 'l')::uuid) = '{}'::uuid[], 'sin cotizaciones.ver';
end $$;
rollback;

-- @test destacadas del lead: DL3 acotada: p_tamano + 1 finales y p_tamano aprobadas, nunca más de 10
begin;
do $$
declare mira uuid := pg_temp.dl_mira(); t jsonb := pg_temp.dl_terreno(mira); i int;
begin
  for i in 1 .. 13 loop
    perform pg_temp.dl_cot(t, mira, 100 + i, 'final', 'activa', true);
    perform pg_temp.dl_cot(t, mira, i, 'preventa', 'activa', true);
  end loop;
  assert (select count(*) from pg_temp.dl_leer(mira, (t ->> 'l')::uuid) x where x.clase = 'final') = 11, 'finales';
  assert (select count(*) from pg_temp.dl_leer(mira, (t ->> 'l')::uuid) x where x.clase = 'preventa') = 10, 'aprobadas';
  assert (select count(*) from pg_temp.dl_leer(mira, (t ->> 'l')::uuid, 1000)) = 21, 'el tamaño pedido se acota a 10';
  assert (select count(*) from pg_temp.dl_leer(mira, (t ->> 'l')::uuid, 2)) = 5, 'con 2: 3 finales y 2 aprobadas';
end $$;
rollback;
