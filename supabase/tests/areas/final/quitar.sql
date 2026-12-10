-- Quitar la final (glosario: «Quitar la final»): `cotizacion_quitar_final()` deshace lo que hizo marcarla, con lo que anotó `_final_aplicar()`. No depende de
-- otro archivo (`SOLO=areas/final/quitar.sql`). Cada bloque abre su transacción y la revierte. Las finales sin anotación, en `quitar-sin-anotacion.sql`; las
-- carreras, en `carreras-quitar.mjs`.
--
-- Qué asegura:
--   Q1. Marcar y quitar: las preventas vuelven, el lead vuelve a su tipo, la aprobada vuelve a la anterior, la cotización es preventa y la anotación se va; el
--       vehículo sigue vinculado y la final ya no lo ancla.
--   Q2. La revisión de quitar (sólo `clase`, con su `detalle`, sin conteos ni la clase del lead) y la actividad `cotizacion.final_quitada`, por hojas;
--       `cotizacion_revisiones()` da el detalle.
--   Q3. El comprobante vigente se anula con el mismo motivo y su número queda usado; uno ya anulado no se toca (`comprobante_anulado` nulo).
--   Q4. Sin `cotizaciones.comprobantes.emitir` pero con finales, quitar anula (comprobante_anular no le deja).
--   Q5. Una del lote con su lead en la papelera queda en `no_restauradas`, en la papelera.
--   Q6. Una del lote ya restaurada a mano no se toca; el lote queda restaurado.
--   Q7. Con otra final viva del mismo lead (otro vehículo), el lead sigue cliente.
--   Q8. Con la aprobada anterior inválida, la aprobada sigue siendo ella (ya preventa), también al confirmar.
--   Q9. `no_es_final`, el motivo vacío y de 501, la versión nula y una vieja (PT409): nada cambia.
--   Q10. Sin finales, con el lead fuera de la cartera o sin verla: 42501. Sólo `authenticated` la ejecuta.
--   Q11. Marcarla otra vez tras quitarla vuelve a anotar; marcar otra del vehículo le borra la anotación.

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

-- @test quitar la final: deshace lo que hizo marcarla (Q1)
begin;
do $$
declare s jsonb := pg_temp.qf_escena(); m uuid; l uuid; v uuid; c uuid; r jsonb;
begin
  m := s ->> 'm'; l := s ->> 'l'; v := s ->> 'v'; c := s ->> 'c';
  if pg_temp.qf_estado((s ->> 'p1')::uuid) <> 'preventa en la papelera' or pg_temp.qf_aprobada(v) is distinct from c
     or (select t.clase::text from public.leads x join public.tipos_lead t on t.id = x.tipo_lead_id where x.id = l) <> 'cliente'
     or pg_temp.qf_bloqueo(v) is distinct from 'final' then
    raise exception 'la escena no quedó como marcar'; end if;
  if (select (a.con_anotacion, a.aprobada_anterior_id, a.lead_a_cliente, a.lead_tipo_anterior_id)::text from public.cotizaciones_final_anotaciones a where a.cotizacion_id = c)
     is distinct from (true, (s ->> 'p1')::uuid, true, (s ->> 't')::uuid)::text then
    raise exception 'marcar no anotó la aprobada anterior y el tipo del lead: %', (select to_jsonb(a) from public.cotizaciones_final_anotaciones a where a.cotizacion_id = c); end if;
  r := pg_temp.qf_quitar(m, c);
  if r - 'actualizado_en' is distinct from '{"restauradas": 2, "no_restauradas": 0, "comprobante_anulado": null, "lead_clase": "prospecto", "sin_anotacion": false}'::jsonb
     or (r ->> 'actualizado_en')::timestamptz is distinct from (select x.actualizado_en from public.cotizaciones x where x.id = c) then
    raise exception 'quitar devolvió otra cosa: %', r; end if;
  if pg_temp.qf_estado(c) <> 'preventa viva' or pg_temp.qf_estado((s ->> 'p1')::uuid) <> 'preventa viva' or pg_temp.qf_estado((s ->> 'p2')::uuid) <> 'preventa viva' then
    raise exception 'las cotizaciones no quedaron preventas vivas: % % %', pg_temp.qf_estado(c), pg_temp.qf_estado((s ->> 'p1')::uuid), pg_temp.qf_estado((s ->> 'p2')::uuid); end if;
  if (select x.tipo_lead_id from public.leads x where x.id = l) is distinct from (s ->> 't')::uuid then raise exception 'el lead no volvió a su tipo'; end if;
  if pg_temp.qf_aprobada(v) is distinct from (s ->> 'p1')::uuid then raise exception 'la aprobada no volvió a la anterior'; end if;
  -- Al confirmar, la regla de siempre la deja: sigue activa.
  perform pg_temp.qf_confirmar();
  if pg_temp.qf_aprobada(v) is distinct from (s ->> 'p1')::uuid then raise exception 'al confirmar, la aprobada dejó de ser la anterior'; end if;
  if (select x.lead_id from public.vehiculos x where x.id = v) is distinct from l then raise exception 'quitar deshizo el vínculo'; end if;
  if pg_temp.qf_bloqueo(v) is not distinct from 'final' then raise exception 'la final sigue anclando el vehículo'; end if;
  if exists (select 1 from public.cotizaciones_final_anotaciones a where a.cotizacion_id = c) then raise exception 'la anotación quedó'; end if;
  if (select l2.restaurado_en from public.lotes_papelera l2 where l2.creado_por = m and l2.tipo = 'cotizaciones') is null then raise exception 'el lote no quedó restaurado'; end if;
end $$;
rollback;

-- @test quitar la final: su revisión lleva el detalle y la actividad lo mismo, por hojas (Q2)
begin;
do $$
declare s jsonb := pg_temp.qf_escena(); m uuid; c uuid; r jsonb; d jsonb; a jsonb;
begin
  m := s ->> 'm'; c := s ->> 'c';
  r := pg_temp.qf_quitar(m, c, '  Se cayó la venta  ');
  select x.detalle into d from public.cotizaciones_revisiones x where x.cotizacion_id = c order by x.id desc limit 1;
  -- Sin los conteos ni la clase del lead: se cuentan con lo que ve quien quita (van en lo que devuelve) y la revisión la lee quien vea la cotización.
  if r ->> 'restauradas' is distinct from '2' or r ->> 'lead_clase' is distinct from 'prospecto' then raise exception 'lo que devuelve: %', r; end if;
  if d is distinct from '{"accion": "final_quitada", "motivo": "Se cayó la venta", "comprobante_anulado": null, "sin_anotacion": false}'::jsonb then
    raise exception 'el detalle de la revisión: %', d; end if;
  if (select array(select k from jsonb_object_keys(x.diff) k order by k) from public.cotizaciones_revisiones x where x.cotizacion_id = c order by x.id desc limit 1) <> array['clase'] then
    raise exception 'la revisión de quitar debía cambiar sólo la clase'; end if;
  -- Las demás revisiones no llevan detalle.
  if exists (select 1 from public.cotizaciones_revisiones x where x.cotizacion_id = c and x.detalle is null and x.diff ? 'clase' and x.diff -> 'clase' ->> 'a' = 'preventa') then
    raise exception 'una revisión de quitar quedó sin detalle'; end if;
  select x.despues into a from public.actividad x where x.accion = 'cotizacion.final_quitada' and x.registro_id = c::text and x.actor_id = m;
  if a is distinct from (d - 'accion') || jsonb_build_object('vehiculo', s ->> 'v') then raise exception 'la actividad: %', a; end if;
  -- `cotizacion_revisiones()` lo da a quien la ve, en la más nueva; las demás van sin la clave (una nula pesaría en cada página).
  r := pg_temp.qf_corre(m, format('select public.cotizacion_revisiones(%L)', c));
  if jsonb_path_query_first(r, '$.revisiones[0].detalle.accion') is distinct from '"final_quitada"'::jsonb
     or r -> 'revisiones' -> 1 ? 'detalle' then
    raise exception 'cotizacion_revisiones no da el detalle: %', r -> 'revisiones'; end if;
  -- La columna no se lee por PostgREST.
  if has_column_privilege('authenticated', 'public.cotizaciones_revisiones', 'detalle', 'select') then raise exception 'authenticated lee detalle'; end if;
end $$;
rollback;

-- @test quitar la final: el comprobante vigente se anula con el mismo motivo; uno ya anulado no se toca (Q3)
begin;
do $$
declare s jsonb; m uuid; c uuid; r jsonb; k uuid; n bigint; viejo uuid;
begin
  s := pg_temp.qf_escena(); m := s ->> 'm'; c := s ->> 'c';
  k := pg_temp.qf_comprobante(c); n := (select x.numero from public.comprobantes x where x.id = k);
  r := pg_temp.qf_quitar(m, c, 'Devolvió el auto');
  if r -> 'comprobante_anulado' is distinct from jsonb_build_object('id', k, 'serie', 'QF', 'numero', n) then raise exception 'no dijo el anulado: %', r; end if;
  if (select (x.anulado_en is not null, x.anulado_por, x.motivo_anulacion)::text from public.comprobantes x where x.id = k) is distinct from (true, m, 'Devolvió el auto'::text)::text then
    raise exception 'el comprobante no quedó anulado con el motivo: %', (select to_jsonb(x) from public.comprobantes x where x.id = k); end if;
  if (select x.ultimo from public.comprobantes_contadores x where x.serie = 'QF') <> n then raise exception 'el número volvió a la serie'; end if;
  if not exists (select 1 from public.actividad x where x.accion = 'comprobante.anulado' and x.registro_id = k::text and x.despues = jsonb_build_object('serie', 'QF', 'numero', n)) then
    raise exception 'anular no dejó su actividad'; end if;
  -- Ya anulado: no se toca.
  s := pg_temp.qf_escena(); m := s ->> 'm'; c := s ->> 'c';
  viejo := pg_temp.qf_comprobante(c, true);
  r := pg_temp.qf_quitar(m, c, 'Otro motivo nuevo');
  if r -> 'comprobante_anulado' is distinct from 'null'::jsonb or (select x.motivo_anulacion from public.comprobantes x where x.id = viejo) <> 'otro motivo' then
    raise exception 'un anulado se tocó: %', r; end if;
end $$;
rollback;

-- @test quitar la final: con finales y sin emitir comprobantes, anula en este paso (Q4)
begin;
do $$
declare s jsonb := pg_temp.qf_escena(); m uuid; c uuid; k uuid; r jsonb;
begin
  m := s ->> 'm'; c := s ->> 'c';
  k := pg_temp.qf_comprobante(c);
  if (pg_temp.qf_corre(m, format('select public.comprobante_anular(%L, %L)', k, 'x'))) ->> 'error' is distinct from '42501' then
    raise exception 'sin la clave de comprobantes, anular debía dar 42501'; end if;
  r := pg_temp.qf_quitar(m, c);
  if (r -> 'comprobante_anulado' ->> 'id')::uuid is distinct from k or (select x.anulado_en from public.comprobantes x where x.id = k) is null then
    raise exception 'quitar no anuló sin la clave de comprobantes: %', r; end if;
end $$;
rollback;

-- @test quitar la final: una del lote con su lead en la papelera no vuelve y se cuenta (Q5)
begin;
do $$
declare e jsonb := pg_temp.qf_origen(); m uuid := pg_temp.qf_marca(); l uuid; l2 uuid; v uuid; p uuid; q uuid; c uuid; r jsonb; v_lote uuid;
begin
  l := pg_temp.qf_lead(m, pg_temp.qf_tipo()); l2 := pg_temp.qf_lead(m, pg_temp.qf_tipo()); v := pg_temp.qf_vehiculo(e);
  p := pg_temp.qf_cot(m, e, l, v, 30); q := pg_temp.qf_cot(m, e, l2, v, 20); c := pg_temp.qf_cot(m, e, l, v, 10);
  r := pg_temp.qf_marcar(m, c);
  if r ->> 'ok' is distinct from 'true' then raise exception 'marcar falló: %', r; end if;
  insert into public.lotes_papelera (tipo, creado_por) values ('leads', m) returning id into v_lote;
  update public.leads set eliminado_en = now(), eliminado_por = m, lote_papelera_id = v_lote where id = l2;
  r := pg_temp.qf_quitar(m, c);
  if (r -> 'restauradas', r -> 'no_restauradas') is distinct from ('1'::jsonb, '1'::jsonb) then raise exception 'debía restaurar una y contar otra: %', r; end if;
  if pg_temp.qf_estado(p) <> 'preventa viva' or pg_temp.qf_estado(q) <> 'preventa en la papelera' then
    raise exception 'la del lead en la papelera debía quedar allí: % %', pg_temp.qf_estado(p), pg_temp.qf_estado(q); end if;
end $$;
rollback;

-- @test quitar la final: una del lote ya restaurada a mano no se toca (Q6)
begin;
do $$
declare s jsonb := pg_temp.qf_escena(); m uuid; c uuid; p1 uuid; r jsonb; v_lote uuid; antes timestamptz;
begin
  m := s ->> 'm'; c := s ->> 'c'; p1 := s ->> 'p1';
  select x.lote_papelera_id into v_lote from public.cotizaciones x where x.id = p1;
  perform public._papelera_restaurar_cotizaciones(v_lote, array[p1]);
  antes := (select x.actualizado_en from public.cotizaciones x where x.id = p1);
  r := pg_temp.qf_quitar(m, c);
  if (r -> 'restauradas', r -> 'no_restauradas') is distinct from ('1'::jsonb, '0'::jsonb) then raise exception 'debía restaurar sólo la otra: %', r; end if;
  if (select x.actualizado_en from public.cotizaciones x where x.id = p1) is distinct from antes then raise exception 'la ya restaurada se tocó'; end if;
  if (select l.restaurado_en from public.lotes_papelera l where l.id = v_lote) is null then raise exception 'el lote no quedó restaurado'; end if;
end $$;
rollback;

-- @test quitar la final: con otra final viva del mismo lead, el lead sigue cliente (Q7)
begin;
do $$
declare s jsonb := pg_temp.qf_escena(); m uuid; c uuid; c2 uuid; r jsonb;
begin
  m := s ->> 'm'; c := s ->> 'c';
  c2 := pg_temp.qf_cot(m, s -> 'e', (s ->> 'l')::uuid, pg_temp.qf_vehiculo(s -> 'e'), 5);
  r := pg_temp.qf_marcar(m, c2);
  if r ->> 'ok' is distinct from 'true' then raise exception 'marcar la otra falló: %', r; end if;
  r := pg_temp.qf_quitar(m, c);
  if r ->> 'lead_clase' is distinct from 'cliente'
     or (select t.clase::text from public.leads x join public.tipos_lead t on t.id = x.tipo_lead_id where x.id = (s ->> 'l')::uuid) <> 'cliente' then
    raise exception 'con otra final, el lead debía seguir cliente: %', r; end if;
end $$;
rollback;

-- @test quitar la final: con la aprobada anterior inválida, la aprobada sigue siendo ella, ya preventa (Q8)
begin;
do $$
declare s jsonb := pg_temp.qf_escena(); m uuid; c uuid; v uuid; r jsonb;
begin
  m := s ->> 'm'; c := s ->> 'c'; v := s ->> 'v';
  update public.cotizaciones set estado = 'invalida' where id = (s ->> 'p1')::uuid;
  r := pg_temp.qf_quitar(m, c);
  if r ->> 'restauradas' is distinct from '2' then raise exception 'quitar: %', r; end if;
  perform pg_temp.qf_confirmar();
  if pg_temp.qf_aprobada(v) is distinct from c then raise exception 'la aprobada debía seguir siendo ella: %', pg_temp.qf_aprobada(v); end if;
end $$;
rollback;

-- @test quitar la final: no_es_final, el motivo, la versión nula y una vieja se rechazan sin cambiar nada (Q9)
begin;
do $$
declare s jsonb := pg_temp.qf_escena(); m uuid; c uuid; viejo timestamptz;
begin
  m := s ->> 'm'; c := s ->> 'c';
  perform pg_temp.qf_da_error('una preventa', pg_temp.qf_quitar(m, (s ->> 'p1')::uuid), '42501', 'No tienes acceso a esta cotización.');
  perform pg_temp.qf_da_error('una preventa viva', pg_temp.qf_quitar(m, pg_temp.qf_cot(m, s -> 'e', (s ->> 'l')::uuid, (s ->> 'v')::uuid, 1)), '22023',
    'Esta cotización ya no es la final.', 'no_es_final');
  perform pg_temp.qf_da_error('sin motivo', pg_temp.qf_quitar(m, c, '   '), '22023', 'Quitar la final pide un motivo de hasta 500 caracteres.', 'motivo');
  perform pg_temp.qf_da_error('motivo nulo', pg_temp.qf_quitar(m, c, null), '22023', 'Quitar la final pide un motivo de hasta 500 caracteres.', 'motivo');
  perform pg_temp.qf_da_error('motivo de 501', pg_temp.qf_quitar(m, c, repeat('x', 501)), '22023', 'Quitar la final pide un motivo de hasta 500 caracteres.', 'motivo');
  perform pg_temp.qf_da_error('sin versión', pg_temp.qf_quitar(m, c, 'x', null), 'P0001', 'Falta la versión que tenías en pantalla. Recarga e intenta de nuevo.');
  viejo := (select x.actualizado_en from public.cotizaciones x where x.id = c) - interval '1 second';
  perform pg_temp.qf_da_error('una versión vieja', pg_temp.qf_quitar(m, c, 'x', viejo), 'PT409', null);
  if pg_temp.qf_estado(c) <> 'final viva' or pg_temp.qf_estado((s ->> 'p2')::uuid) <> 'preventa en la papelera'
     or not exists (select 1 from public.cotizaciones_final_anotaciones a where a.cotizacion_id = c) then
    raise exception 'un rechazo cambió algo'; end if;
  -- Con 500 justos entra.
  if pg_temp.qf_quitar(m, c, repeat('x', 500)) ? 'error' then raise exception 'un motivo de 500 debía entrar'; end if;
end $$;
rollback;

-- @test quitar la final: sin finales, con el lead fuera de la cartera o sin verla, 42501; sólo authenticated la ejecuta (Q10)
begin;
do $$
declare s jsonb := pg_temp.qf_escena(); c uuid; antes text;
begin
  c := s ->> 'c'; antes := pg_temp.qf_estado(c);
  perform pg_temp.qf_da_error('sin finales', pg_temp.qf_quitar(pg_temp.qf_persona(array['cotizaciones.ver', 'cotizaciones.editar', 'leads.ver', 'leads.editar']), c),
    '42501', 'No tienes permiso para quitar la final.');
  perform pg_temp.qf_da_error('el lead fuera de la cartera', pg_temp.qf_quitar(pg_temp.qf_persona(array['cotizaciones.ver', 'cotizaciones.final.gestionar', 'leads.ver:propios', 'leads.editar:propios']), c),
    '42501', 'No encontramos este lead o no tienes acceso.');
  perform pg_temp.qf_da_error('sin verla', pg_temp.qf_quitar(pg_temp.qf_persona(array['cotizaciones.final.gestionar', 'leads.ver', 'leads.editar']), c),
    '42501', 'No tienes acceso a esta cotización.');
  if pg_temp.qf_estado(c) <> antes then raise exception 'un rechazo cambió algo'; end if;
  if has_function_privilege('anon', 'public.cotizacion_quitar_final(uuid, timestamptz, text)', 'execute')
     or not has_function_privilege('authenticated', 'public.cotizacion_quitar_final(uuid, timestamptz, text)', 'execute')
     or has_function_privilege('authenticated', 'public._comprobante_anular_nucleo(uuid, text)', 'execute')
     or has_function_privilege('authenticated', 'public._final_anotaciones_rellenar()', 'execute')
     or has_table_privilege('authenticated', 'public.cotizaciones_final_anotaciones', 'select') then
    raise exception 'los privilegios de quitar y sus ayudantes no son los esperados'; end if;
end $$;
rollback;

-- @test quitar la final: marcarla otra vez vuelve a anotar, y marcar otra del vehículo le borra la anotación (Q11)
begin;
do $$
declare s jsonb := pg_temp.qf_escena(); m uuid; c uuid; r jsonb; otra uuid;
begin
  m := s ->> 'm'; c := s ->> 'c';
  r := pg_temp.qf_quitar(m, c);
  r := pg_temp.qf_marcar(m, c);
  if r ->> 'ok' is distinct from 'true' then raise exception 'marcarla otra vez falló: %', r; end if;
  if (select (a.con_anotacion, a.lote_papelera_id is not null, a.aprobada_anterior_id, a.lead_a_cliente, a.lead_tipo_anterior_id)::text
        from public.cotizaciones_final_anotaciones a where a.cotizacion_id = c)
     is distinct from (true, true, (s ->> 'p1')::uuid, true, (s ->> 't')::uuid)::text then
    raise exception 'marcarla otra vez no anotó: %', (select to_jsonb(a) from public.cotizaciones_final_anotaciones a where a.cotizacion_id = c); end if;
  r := pg_temp.qf_quitar(m, c);
  if r - 'actualizado_en' is distinct from '{"restauradas": 2, "no_restauradas": 0, "comprobante_anulado": null, "lead_clase": "prospecto", "sin_anotacion": false}'::jsonb then
    raise exception 'quitarla otra vez: %', r; end if;
  -- Marcar c y después otra nueva del vehículo: c baja a preventa, va a la papelera y pierde su anotación.
  r := pg_temp.qf_marcar(m, c);
  otra := pg_temp.qf_cot(m, s -> 'e', (s ->> 'l')::uuid, (s ->> 'v')::uuid, 1);
  r := pg_temp.qf_marcar(m, otra);
  if r ->> 'ok' is distinct from 'true' then raise exception 'marcar otra falló: %', r; end if;
  if exists (select 1 from public.cotizaciones_final_anotaciones a where a.cotizacion_id = c) then raise exception 'la que bajó conservó su anotación'; end if;
  if (select a.aprobada_anterior_id from public.cotizaciones_final_anotaciones a where a.cotizacion_id = otra) is distinct from c then
    raise exception 'la nueva final no anotó a la anterior como aprobada anterior'; end if;
end $$;
rollback;
