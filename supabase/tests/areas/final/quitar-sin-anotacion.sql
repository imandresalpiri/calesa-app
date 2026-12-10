-- Quitar una final sin anotación (glosario: «Anotación de la final»): las finales marcadas antes de que marcar anotara reciben una parcial
-- (`_final_anotaciones_rellenar()`, con sólo el lote si se identifica con certeza) y quitarlas dice `sin_anotacion`. No depende de otro archivo
-- (`SOLO=areas/final/quitar-sin-anotacion.sql`). Cada bloque abre su transacción y la revierte. Los ayudantes son los de `quitar.sql`.
--
-- Qué asegura:
--   S1. Sin anotación, el relleno identifica el lote (mismo instante, autor, cantidad y vehículo) y quitar devuelve sus preventas, dice `sin_anotacion` y no
--       toca el lead ni la aprobada; la segunda corrida del relleno no anota nada.
--   S2. Con dos lotes candidatos o una cantidad que no coincide, el relleno no elige: la anotación queda sin lote y quitar no devuelve nada.

-- Una persona activa con un rol propio y estas concesiones: 'clave' (alcance «todos») o 'clave:propios'.

create or replace function pg_temp.qs_persona(p_concesiones text[]) returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid(); v_rol uuid; c text;
begin
  -- La primera cuenta de la base es la dueña (con `SOLO=` no hay otra antes): una de relleno, para que ninguna de la prueba lo sea.
  if not exists (select 1 from public.perfiles) then
    insert into auth.users (id, email) values (gen_random_uuid(), 'qs-primera-' || substr(v_id::text, 1, 8) || '@ejemplo.com');
  end if;
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  insert into public.roles (clave, nombre) values ('qs_' || substr(v_id::text, 1, 8), 'QS ' || substr(v_id::text, 1, 8)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (v_id, v_rol, true);
  foreach c in array p_concesiones loop
    insert into public.roles_permisos (rol_id, permiso_clave, alcance)
    values (v_rol, split_part(c, ':', 1), coalesce(nullif(split_part(c, ':', 2), ''), 'todos')::public.alcance_permiso);
  end loop;
  return v_id;
end $f$;

-- Quien marca y quita: ve, edita y gestiona finales en todo, y ve y edita leads (los de su cartera). No emite comprobantes.

create or replace function pg_temp.qs_marca() returns uuid language sql as $f$
  select pg_temp.qs_persona(array['cotizaciones.ver', 'cotizaciones.editar', 'cotizaciones.final.gestionar', 'leads.ver', 'leads.editar']);
$f$;

-- Corre un SQL como esa persona (authenticated) y devuelve su resultado, o {error, mensaje, hint} si falla.

create or replace function pg_temp.qs_corre(p_quien uuid, p_sql text) returns jsonb language plpgsql as $f$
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

create or replace function pg_temp.qs_marcar(p_quien uuid, p_c uuid) returns jsonb language sql as $f$
  select pg_temp.qs_corre(p_quien, format('select jsonb_build_object(''ok'', true) from (select public.cotizacion_marcar_final(%L)) x', p_c));
$f$;

-- Quita la final como esa persona, con ese motivo y la versión de ahora (o la que se pase).

create or replace function pg_temp.qs_quitar(p_quien uuid, p_c uuid, p_motivo text default 'Se cayó la venta', p_version timestamptz default 'infinity')
returns jsonb language sql as $f$
  select pg_temp.qs_corre(p_quien, format('select public.cotizacion_quitar_final(%L, %L, %L)', p_c,
    case when p_version = 'infinity' then (select x.actualizado_en from public.cotizaciones x where x.id = p_c) else p_version end, p_motivo));
$f$;

-- Un origen con una fórmula publicada mínima.

create or replace function pg_temp.qs_origen() returns jsonb language plpgsql as $f$
declare o uuid; f uuid;
begin
  insert into public.origenes (clave, nombre) values ('qs_' || substr(gen_random_uuid()::text, 1, 8), 'QS origen ' || substr(gen_random_uuid()::text, 1, 8)) returning id into o;
  insert into public.formulas (origen_id, version, estado, definicion, params, diseno, visibilidad)
  values (o, 1, 'publicada', jsonb_build_object('nodos', jsonb_build_array(
            jsonb_build_object('id', 'visible', 'tipo', 'input', 'etiqueta', 'Visible', 'bucket', 'origen'),
            jsonb_build_object('id', 'total', 'tipo', 'calculo', 'op', 'suma', 'de', jsonb_build_array('visible'), 'etiqueta', 'Total', 'salida', 'total', 'bucket', 'origen'))),
          '{}', '{}', jsonb_build_object('visible', jsonb_build_object('ver', 'todos', 'editar', 'todos'), 'total', jsonb_build_object('ver', 'todos', 'editar', null)))
  returning id into f;
  return jsonb_build_object('o', o, 'f', f);
end $f$;

-- Un tipo de lead propio de la clase prospecto (el que el lead tenía antes de marcar), activo.

create or replace function pg_temp.qs_tipo() returns uuid language sql as $f$
  insert into public.tipos_lead (clave, nombre, clase, activo, orden)
  values ('qs_' || substr(gen_random_uuid()::text, 1, 8), 'QS tibio ' || substr(gen_random_uuid()::text, 1, 8), 'prospecto', true, 99)
  returning id;
$f$;

-- Un lead de esa persona (en su cartera), de ese tipo.

create or replace function pg_temp.qs_lead(p_quien uuid, p_tipo uuid) returns uuid language plpgsql as $f$
declare v uuid;
begin
  insert into public.leads (nombre, telefono_principal, creado_por, tipo_lead_id)
  values ('QS lead', '59' || lpad((('x' || substr(md5(gen_random_uuid()::text), 1, 7))::bit(28)::int % 100000000)::text, 8, '0'), p_quien, p_tipo)
  returning id into v;
  return v;
end $f$;

create or replace function pg_temp.qs_vehiculo(e jsonb) returns uuid language plpgsql as $f$
declare v uuid;
begin
  insert into public.vehiculos (origen_id, titulo, marca) values ((e ->> 'o')::uuid, 'QS vehículo', 'toyota') returning id into v;
  return v;
end $f$;

-- Una preventa viva de esa persona, de ese lead y ese vehículo, creada hace tantos minutos (la más antigua es la aprobada).

create or replace function pg_temp.qs_cot(p_quien uuid, e jsonb, p_lead uuid, p_vehiculo uuid, p_hace int) returns uuid language plpgsql as $f$
declare v_c uuid;
begin
  insert into public.cotizaciones (origen_id, creado_por, formula_id, lead_id, vehiculo_id, clase, valores, fuentes, tipos_cambio, totales, total_base, creado_en)
  values ((e ->> 'o')::uuid, p_quien, (e ->> 'f')::uuid, p_lead, p_vehiculo, 'preventa', '{"visible": 10, "total": 10}', '{"visible": "input"}', '{}', '{"usd": 10}', 10,
          now() - make_interval(mins => p_hace))
  returning id into v_c;
  return v_c;
end $f$;

-- La escena de siempre: un lead de un tipo propio, un vehículo con tres preventas (p1 la más antigua y aprobada, p2, c) y c marcada final por m.

create or replace function pg_temp.qs_escena() returns jsonb language plpgsql as $f$
declare e jsonb := pg_temp.qs_origen(); m uuid := pg_temp.qs_marca(); t uuid := pg_temp.qs_tipo(); l uuid; v uuid; p1 uuid; p2 uuid; c uuid; r jsonb;
begin
  l := pg_temp.qs_lead(m, t); v := pg_temp.qs_vehiculo(e);
  p1 := pg_temp.qs_cot(m, e, l, v, 30); p2 := pg_temp.qs_cot(m, e, l, v, 20); c := pg_temp.qs_cot(m, e, l, v, 10);
  perform pg_temp.qs_confirmar();
  if (select a.cotizacion_id from public.cotizaciones_aprobadas a where a.vehiculo_id = v) is distinct from p1 then raise exception 'la escena: p1 no es la aprobada'; end if;
  r := pg_temp.qs_marcar(m, c);
  if r ->> 'ok' is distinct from 'true' then raise exception 'la escena: marcar falló: %', r; end if;
  return jsonb_build_object('e', e, 'm', m, 't', t, 'l', l, 'v', v, 'p1', p1, 'p2', p2, 'c', c);
end $f$;

-- Un comprobante sobre esa cotización, como postgres, en la serie QS de la prueba (anulado si se pide). Devuelve su id.

-- Fuerza el trigger diferido de la aprobada (en un bloque revertido no correría).

create or replace function pg_temp.qs_confirmar() returns void language plpgsql as $f$
begin
  set constraints public.trg_cotizaciones_aprobadas_al_confirmar immediate;
  set constraints public.trg_cotizaciones_aprobadas_al_confirmar deferred;
end $f$;

create or replace function pg_temp.qs_aprobada(p_v uuid) returns uuid language sql as $f$
  select a.cotizacion_id from public.cotizaciones_aprobadas a where a.vehiculo_id = p_v;
$f$;

-- Clase y vida de una cotización: «preventa viva», «final viva», «preventa en la papelera».

create or replace function pg_temp.qs_estado(p_c uuid) returns text language sql as $f$
  select clase || case when eliminado_en is null then ' viva' else ' en la papelera' end from public.cotizaciones where id = p_c;
$f$;

-- La causa por la que el vehículo no iría a la papelera sin su vínculo (el vínculo gana siempre: se mira lo que sigue).

-- @test quitar sin anotación: el relleno identifica el lote y quitar sólo devuelve sus preventas (S1)
begin;
do $$
declare s jsonb := pg_temp.qs_escena(); m uuid; c uuid; v uuid; r jsonb; v_lote uuid; n integer;
begin
  m := s ->> 'm'; c := s ->> 'c'; v := s ->> 'v';
  select x.lote_papelera_id into v_lote from public.cotizaciones x where x.id = (s ->> 'p1')::uuid;
  -- Una final de antes: sin anotación.
  delete from public.cotizaciones_final_anotaciones a where a.cotizacion_id = c;
  n := public._final_anotaciones_rellenar();
  if n < 1 then raise exception 'el relleno no anotó la final: %', n; end if;
  if (select (a.con_anotacion, a.lote_papelera_id, a.aprobada_anterior_id, a.lead_a_cliente, a.lead_tipo_anterior_id)::text
        from public.cotizaciones_final_anotaciones a where a.cotizacion_id = c) is distinct from (false, v_lote, null::uuid, false, null::uuid)::text then
    raise exception 'la anotación parcial: %', (select to_jsonb(a) from public.cotizaciones_final_anotaciones a where a.cotizacion_id = c); end if;
  if public._final_anotaciones_rellenar() <> 0 then raise exception 'la segunda corrida volvió a anotar'; end if;
  r := pg_temp.qs_quitar(m, c);
  if r - 'actualizado_en' is distinct from '{"restauradas": 2, "no_restauradas": 0, "comprobante_anulado": null, "lead_clase": "cliente", "sin_anotacion": true}'::jsonb then
    raise exception 'quitar sin anotación devolvió otra cosa: %', r; end if;
  if pg_temp.qs_estado(c) <> 'preventa viva' or pg_temp.qs_estado((s ->> 'p1')::uuid) <> 'preventa viva' then raise exception 'no quedaron preventas vivas'; end if;
  perform pg_temp.qs_confirmar();
  if pg_temp.qs_aprobada(v) is distinct from c then raise exception 'sin anotación, la aprobada debía seguir siendo ella: %', pg_temp.qs_aprobada(v); end if;
  if (select x.tipo_lead_id from public.leads x where x.id = (s ->> 'l')::uuid) = (s ->> 't')::uuid then raise exception 'sin anotación, el lead no debía volver a su tipo'; end if;
  if (select x.detalle ->> 'sin_anotacion' from public.cotizaciones_revisiones x where x.cotizacion_id = c order by x.id desc limit 1) is distinct from 'true' then
    raise exception 'la revisión no dice sin_anotacion'; end if;
  if exists (select 1 from public.cotizaciones_final_anotaciones a where a.cotizacion_id = c) then raise exception 'la anotación parcial quedó'; end if;
end $$;
rollback;

-- @test quitar sin anotación: con dos lotes candidatos o la cantidad distinta, el relleno no elige y quitar no devuelve nada (S2)
begin;
do $$
declare s jsonb; m uuid; c uuid; r jsonb; v_lote uuid;
begin
  -- Dos candidatos: otro lote de cotizaciones del mismo autor, en el mismo instante, con la misma cantidad y nada de otro vehículo.
  s := pg_temp.qs_escena(); m := s ->> 'm'; c := s ->> 'c';
  delete from public.cotizaciones_final_anotaciones a where a.cotizacion_id = c;
  insert into public.lotes_papelera (tipo, creado_por, resumen) values ('cotizaciones', m, '{"cantidad": 2, "restaurados": 0, "purgados": 0}');
  perform public._final_anotaciones_rellenar();
  if (select (a.con_anotacion, a.lote_papelera_id)::text from public.cotizaciones_final_anotaciones a where a.cotizacion_id = c) is distinct from (false, null::uuid)::text then
    raise exception 'con dos candidatos eligió uno: %', (select to_jsonb(a) from public.cotizaciones_final_anotaciones a where a.cotizacion_id = c); end if;
  r := pg_temp.qs_quitar(m, c);
  if (r -> 'restauradas', r -> 'sin_anotacion') is distinct from ('0'::jsonb, 'true'::jsonb) or pg_temp.qs_estado((s ->> 'p1')::uuid) <> 'preventa en la papelera' then
    raise exception 'sin lote, quitar devolvió algo: %', r; end if;
  -- Una cantidad que no coincide (alguien restauró y el lote se rehízo): tampoco.
  s := pg_temp.qs_escena(); m := s ->> 'm'; c := s ->> 'c';
  select x.lote_papelera_id into v_lote from public.cotizaciones x where x.id = (s ->> 'p1')::uuid;
  delete from public.cotizaciones_final_anotaciones a where a.cotizacion_id = c;
  update public.lotes_papelera l set resumen = l.resumen || '{"cantidad": 3}' where l.id = v_lote;
  perform public._final_anotaciones_rellenar();
  if (select a.lote_papelera_id from public.cotizaciones_final_anotaciones a where a.cotizacion_id = c) is not null then
    raise exception 'con otra cantidad eligió el lote'; end if;
end $$;
rollback;
