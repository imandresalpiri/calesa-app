-- «Efectos de la final»: `cotizacion_final_efectos()` dice, antes de confirmar, lo que hará marcar o quitar la final. No depende de otro archivo
-- (`SOLO=areas/final/efectos.sql`). Cada bloque abre su transacción y la revierte.
--
-- Qué asegura:
--   E1. Una preventa: cuántas irían a la papelera (las demás del vehículo sin comprobante) y si el lead pasaría a cliente; sin vehículo, con el elegido.
--   E2. Una final: cuántas volverían, el lead, el comprobante vigente y el número de la aprobada anterior; lo que dice es lo que quitar hace.
--   E3. Sin gestionar finales, sin verla o, en una final, sin poder editar a su lead: 42501. Sólo `authenticated` y `service_role` la ejecutan, y no escribe nada.

-- Una persona activa con un rol propio y estas concesiones: 'clave' (alcance «todos») o 'clave:propios'.
create or replace function pg_temp.qf_persona(p_concesiones text[]) returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid(); v_rol uuid; c text;
begin
  -- La primera cuenta de la base es la dueña (con `SOLO=` no hay otra antes): una de relleno, para que ninguna de la prueba lo sea.
  if not exists (select 1 from public.perfiles) then
    insert into auth.users (id, email) values (gen_random_uuid(), 'qf-primera-' || substr(v_id::text, 1, 8) || '@ejemplo.com');
  end if;
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  insert into public.roles (clave, nombre) values ('qf_' || substr(v_id::text, 1, 8), 'QF ' || substr(v_id::text, 1, 8)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (v_id, v_rol, true);
  foreach c in array p_concesiones loop
    insert into public.roles_permisos (rol_id, permiso_clave, alcance)
    values (v_rol, split_part(c, ':', 1), coalesce(nullif(split_part(c, ':', 2), ''), 'todos')::public.alcance_permiso);
  end loop;
  return v_id;
end $f$;

-- Quien marca y quita: ve, edita y gestiona finales en todo, y ve y edita leads (los de su cartera). No emite comprobantes.
create or replace function pg_temp.qf_marca() returns uuid language sql as $f$
  select pg_temp.qf_persona(array['cotizaciones.ver', 'cotizaciones.editar', 'cotizaciones.final.gestionar', 'leads.ver', 'leads.editar']);
$f$;

-- Corre un SQL como esa persona (authenticated) y devuelve su resultado, o {error, mensaje, hint} si falla.
create or replace function pg_temp.qf_corre(p_quien uuid, p_sql text) returns jsonb language plpgsql as $f$
declare v jsonb; v_m text; v_e text; v_h text;
begin
  perform set_config('request.jwt.claim.sub', p_quien::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  set local role authenticated;
  begin
    execute p_sql into v;
  exception when others then
    get stacked diagnostics v_m = message_text, v_h = pg_exception_hint;
    v_e := sqlstate;
    reset role;
    return jsonb_build_object('error', v_e, 'mensaje', v_m, 'hint', nullif(v_h, ''));
  end;
  reset role;
  return coalesce(v, '{}'::jsonb);
end $f$;

create or replace function pg_temp.qf_marcar(p_quien uuid, p_c uuid) returns jsonb language sql as $f$
  select pg_temp.qf_corre(p_quien, format('select jsonb_build_object(''ok'', true) from (select public.cotizacion_marcar_final(%L)) x', p_c));
$f$;

-- Quita la final como esa persona, con ese motivo y la versión de ahora (o la que se pase).
create or replace function pg_temp.qf_quitar(p_quien uuid, p_c uuid, p_motivo text default 'Se cayó la venta', p_version timestamptz default 'infinity')
returns jsonb language sql as $f$
  select pg_temp.qf_corre(p_quien, format('select public.cotizacion_quitar_final(%L, %L, %L)', p_c,
    case when p_version = 'infinity' then (select x.actualizado_en from public.cotizaciones x where x.id = p_c) else p_version end, p_motivo));
$f$;

create or replace function pg_temp.qf_da_error(p_que text, p_r jsonb, p_estado text, p_mensaje text, p_hint text default null) returns void language plpgsql as $f$
begin
  if p_r ->> 'error' is distinct from p_estado or (p_mensaje is not null and p_r ->> 'mensaje' is distinct from p_mensaje)
     or (p_hint is not null and p_r ->> 'hint' is distinct from p_hint) then
    raise exception '%: debía dar % «%» (hint %) y dio %', p_que, p_estado, p_mensaje, p_hint, p_r;
  end if;
end $f$;

-- Un origen con una fórmula publicada mínima.
create or replace function pg_temp.qf_origen() returns jsonb language plpgsql as $f$
declare o uuid; f uuid;
begin
  insert into public.origenes (clave, nombre) values ('qf_' || substr(gen_random_uuid()::text, 1, 8), 'QF origen ' || substr(gen_random_uuid()::text, 1, 8)) returning id into o;
  insert into public.formulas (origen_id, version, estado, definicion, params, diseno, visibilidad)
  values (o, 1, 'publicada', jsonb_build_object('nodos', jsonb_build_array(
            jsonb_build_object('id', 'visible', 'tipo', 'input', 'etiqueta', 'Visible', 'bucket', 'origen'),
            jsonb_build_object('id', 'total', 'tipo', 'calculo', 'op', 'suma', 'de', jsonb_build_array('visible'), 'etiqueta', 'Total', 'salida', 'total', 'bucket', 'origen'))),
          '{}', '{}', jsonb_build_object('visible', jsonb_build_object('ver', 'todos', 'editar', 'todos'), 'total', jsonb_build_object('ver', 'todos', 'editar', null)))
  returning id into f;
  return jsonb_build_object('o', o, 'f', f);
end $f$;

-- Un tipo de lead propio de la clase prospecto (el que el lead tenía antes de marcar), activo.
create or replace function pg_temp.qf_tipo() returns uuid language sql as $f$
  insert into public.tipos_lead (clave, nombre, clase, activo, orden)
  values ('qf_' || substr(gen_random_uuid()::text, 1, 8), 'QF tibio ' || substr(gen_random_uuid()::text, 1, 8), 'prospecto', true, 99)
  returning id;
$f$;

-- Un lead de esa persona (en su cartera), de ese tipo.
create or replace function pg_temp.qf_lead(p_quien uuid, p_tipo uuid) returns uuid language plpgsql as $f$
declare v uuid;
begin
  insert into public.leads (nombre, telefono_principal, creado_por, tipo_lead_id)
  values ('QF lead', '59' || lpad((('x' || substr(md5(gen_random_uuid()::text), 1, 7))::bit(28)::int % 100000000)::text, 8, '0'), p_quien, p_tipo)
  returning id into v;
  return v;
end $f$;

create or replace function pg_temp.qf_vehiculo(e jsonb) returns uuid language plpgsql as $f$
declare v uuid;
begin
  insert into public.vehiculos (origen_id, titulo, marca) values ((e ->> 'o')::uuid, 'QF vehículo', 'toyota') returning id into v;
  return v;
end $f$;

-- Una preventa viva de esa persona, de ese lead y ese vehículo, creada hace tantos minutos (la más antigua es la aprobada).
create or replace function pg_temp.qf_cot(p_quien uuid, e jsonb, p_lead uuid, p_vehiculo uuid, p_hace int) returns uuid language plpgsql as $f$
declare v_c uuid;
begin
  insert into public.cotizaciones (origen_id, creado_por, formula_id, lead_id, vehiculo_id, clase, valores, fuentes, tipos_cambio, totales, total_base, creado_en)
  values ((e ->> 'o')::uuid, p_quien, (e ->> 'f')::uuid, p_lead, p_vehiculo, 'preventa', '{"visible": 10, "total": 10}', '{"visible": "input"}', '{}', '{"usd": 10}', 10,
          now() - make_interval(mins => p_hace))
  returning id into v_c;
  return v_c;
end $f$;

-- La escena de siempre: un lead de un tipo propio, un vehículo con tres preventas (p1 la más antigua y aprobada, p2, c) y c marcada final por m.
create or replace function pg_temp.qf_escena() returns jsonb language plpgsql as $f$
declare e jsonb := pg_temp.qf_origen(); m uuid := pg_temp.qf_marca(); t uuid := pg_temp.qf_tipo(); l uuid; v uuid; p1 uuid; p2 uuid; c uuid; r jsonb;
begin
  l := pg_temp.qf_lead(m, t); v := pg_temp.qf_vehiculo(e);
  p1 := pg_temp.qf_cot(m, e, l, v, 30); p2 := pg_temp.qf_cot(m, e, l, v, 20); c := pg_temp.qf_cot(m, e, l, v, 10);
  perform pg_temp.qf_confirmar();
  if (select a.cotizacion_id from public.cotizaciones_aprobadas a where a.vehiculo_id = v) is distinct from p1 then raise exception 'la escena: p1 no es la aprobada'; end if;
  r := pg_temp.qf_marcar(m, c);
  if r ->> 'ok' is distinct from 'true' then raise exception 'la escena: marcar falló: %', r; end if;
  return jsonb_build_object('e', e, 'm', m, 't', t, 'l', l, 'v', v, 'p1', p1, 'p2', p2, 'c', c);
end $f$;

-- Un comprobante sobre esa cotización, como postgres, en la serie QF de la prueba (anulado si se pide). Devuelve su id.
create or replace function pg_temp.qf_comprobante(p_c uuid, p_anulado boolean default false) returns uuid language plpgsql as $f$
declare v uuid;
begin
  insert into public.comprobantes_contadores (serie, ultimo) values ('QF', 0) on conflict do nothing;
  with n as (update public.comprobantes_contadores set ultimo = ultimo + 1 where serie = 'QF' returning ultimo)
  insert into public.comprobantes (cotizacion_id, serie, numero, datos, anulado_en, motivo_anulacion)
  select p_c, 'QF', n.ultimo, '{}'::jsonb, case when p_anulado then now() end, case when p_anulado then 'otro motivo' end from n
  returning id into v;
  return v;
end $f$;

-- Fuerza el trigger diferido de la aprobada (en un bloque revertido no correría).
create or replace function pg_temp.qf_confirmar() returns void language plpgsql as $f$
begin
  set constraints public.trg_cotizaciones_aprobadas_al_confirmar immediate;
  set constraints public.trg_cotizaciones_aprobadas_al_confirmar deferred;
end $f$;

create or replace function pg_temp.qf_aprobada(p_v uuid) returns uuid language sql as $f$
  select a.cotizacion_id from public.cotizaciones_aprobadas a where a.vehiculo_id = p_v;
$f$;

-- Clase y vida de una cotización: «preventa viva», «final viva», «preventa en la papelera».
create or replace function pg_temp.qf_estado(p_c uuid) returns text language sql as $f$
  select clase || case when eliminado_en is null then ' viva' else ' en la papelera' end from public.cotizaciones where id = p_c;
$f$;

-- La causa por la que el vehículo no iría a la papelera sin su vínculo (el vínculo gana siempre: se mira lo que sigue).
create or replace function pg_temp.qf_bloqueo(p_v uuid) returns text language sql as $f$
  select public._vehiculo_bloqueo(jsonb_populate_record(v, '{"lead_id": null}'), false) ->> 'causa' from public.vehiculos v where v.id = p_v;
$f$;

create or replace function pg_temp.qf_efectos(p_quien uuid, p_c uuid, p_lead uuid default null, p_vehiculo uuid default null) returns jsonb language sql as $f$
  select pg_temp.qf_corre(p_quien, format('select public.cotizacion_final_efectos(%L, %L, %L)', p_c, p_lead, p_vehiculo));
$f$;

-- @test efectos de la final: una preventa dice cuántas irían a la papelera y que el lead pasa a cliente (E1)
begin;
do $$
declare e jsonb := pg_temp.qf_origen(); m uuid; t uuid := pg_temp.qf_tipo(); l uuid; v uuid; c uuid; con uuid; suelta uuid; r jsonb;
begin
  -- Además ve los vehículos: sin eso el elegido no se usa (como al marcar).
  m := pg_temp.qf_persona(array['cotizaciones.ver', 'cotizaciones.editar', 'cotizaciones.final.gestionar', 'leads.ver', 'leads.editar', 'vehiculos.ver']);
  l := pg_temp.qf_lead(m, t); v := pg_temp.qf_vehiculo(e);
  perform pg_temp.qf_cot(m, e, l, v, 30); con := pg_temp.qf_cot(m, e, l, v, 20); c := pg_temp.qf_cot(m, e, l, v, 10);
  -- Con un comprobante anulado queda viva: no se cuenta.
  perform pg_temp.qf_comprobante(con, true);
  r := pg_temp.qf_efectos(m, c);
  if r is distinct from jsonb_build_object('clase', 'preventa', 'origen_id', e ->> 'o', 'lead_id', l, 'vehiculo_id', v, 'preventas', 1, 'hay_mas', false, 'lead_a_cliente', true, 'otra_con_comprobante', false) then
    raise exception 'efectos de la preventa: %', r; end if;
  -- Sin lead ni vehículo: nada que contar; con los elegidos, lo del elegido.
  suelta := pg_temp.qf_cot(m, e, null, null, 5);
  r := pg_temp.qf_efectos(m, suelta);
  if r ->> 'lead_id' is not null or r ->> 'vehiculo_id' is not null or (r ->> 'preventas')::int <> 0 or (r ->> 'lead_a_cliente')::boolean then
    raise exception 'sin lead ni vehículo: %', r; end if;
  r := pg_temp.qf_efectos(m, suelta, l, v);
  if r ->> 'lead_id' <> l::text or r ->> 'vehiculo_id' <> v::text or (r ->> 'preventas')::int <> 2 or not (r ->> 'lead_a_cliente')::boolean then
    raise exception 'con los elegidos: %', r; end if;
end $$;
rollback;

-- @test efectos de la final: una final dice lo que quitar deshace, y quitar hace eso (E2)
begin;
do $$
declare s jsonb := pg_temp.qf_escena(); m uuid; l uuid; v uuid; c uuid; k uuid; r jsonb; q jsonb; n1 bigint; num bigint;
begin
  m := s ->> 'm'; l := s ->> 'l'; v := s ->> 'v'; c := s ->> 'c';
  k := pg_temp.qf_comprobante(c);
  select x.numero into n1 from public.cotizaciones x where x.id = (s ->> 'p1')::uuid;
  select x.numero into num from public.comprobantes x where x.id = k;
  r := pg_temp.qf_efectos(m, c);
  if r is distinct from jsonb_build_object('clase', 'final', 'origen_id', s -> 'e' ->> 'o', 'lead_id', l, 'vehiculo_id', v, 'preventas', 2, 'hay_mas', false, 'lead_a_prospecto', true,
                                           'comprobante', jsonb_build_object('serie', 'QF', 'numero', num), 'aprobada', n1, 'sin_anotacion', false) then
    raise exception 'efectos de la final: %', r; end if;
  q := pg_temp.qf_quitar(m, c);
  if (q ->> 'restauradas')::int <> 2 or q -> 'comprobante_anulado' ->> 'id' <> k::text or q ->> 'lead_clase' <> 'prospecto'
     or pg_temp.qf_aprobada(v) is distinct from (s ->> 'p1')::uuid then
    raise exception 'quitar no hizo lo anunciado: %', q; end if;
end $$;
rollback;

-- @test efectos de la final: pide gestionar finales y ver la cotización, y no escribe (E3)
begin;
do $$
declare s jsonb := pg_temp.qf_escena(); c uuid; sin uuid; r jsonb; antes bigint;
begin
  c := s ->> 'c';
  sin := pg_temp.qf_persona(array['cotizaciones.ver', 'cotizaciones.editar']);
  r := pg_temp.qf_efectos(sin, c);
  perform pg_temp.qf_da_error('sin gestionar finales', r, '42501', 'No tienes permiso para gestionar la final.');
  sin := pg_temp.qf_persona(array['cotizaciones.final.gestionar']);
  r := pg_temp.qf_efectos(sin, c);
  perform pg_temp.qf_da_error('sin verla', r, '42501', 'No tienes acceso a esta cotización.');
  sin := pg_temp.qf_persona(array['cotizaciones.ver', 'cotizaciones.final.gestionar', 'leads.ver', 'leads.editar:propios']);
  r := pg_temp.qf_efectos(sin, c);
  perform pg_temp.qf_da_error('con el lead de otra persona', r, '42501', 'Para quitar la final necesitas poder editar a su lead. Pídeselo a quien lo atiende.');
  if has_function_privilege('anon', 'public.cotizacion_final_efectos(uuid,uuid,uuid)', 'execute')
     or not has_function_privilege('authenticated', 'public.cotizacion_final_efectos(uuid,uuid,uuid)', 'execute') then
    raise exception 'privilegios de la función'; end if;
  if (select p.provolatile from pg_proc p where p.oid = 'public.cotizacion_final_efectos(uuid,uuid,uuid)'::regprocedure) <> 's' then
    raise exception 'debe ser stable: no escribe'; end if;
end $$;
rollback;
