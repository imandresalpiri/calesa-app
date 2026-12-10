-- La final es la aprobada (glosario: «Cotización aprobada»): marcar o crear una final la aprueba, aprobar otra con la final viva da 23514 `hay_final`, la regla
-- única elige primero la final y la migración alinea los datos de hoy. No depende de otro archivo (`SOLO=areas/aprobada/final.sql`). Cada bloque abre su
-- transacción y la revierte.
--
-- Qué asegura:
--   F1. Marcar la deja aprobada, con el monto y la moneda de su primer resultado, aunque quien marca no tenga `cotizaciones.aprobar`; al confirmar se queda,
--       aunque otra preventa más antigua siga viva.
--   F2. Crear una final la deja aprobada, igual.
--   F3. Con la final viva, aprobar otra da 23514 `hay_final` y nada cambia; aprobar la propia final no cambia nada.
--   F4. Con la final inválida o en la papelera vale la regla de siempre (y aprobar otra se puede); pasar una a final (la clase en los triggers) la aprueba al
--       confirmar.
--   F5. `_aprobadas_alinear_con_finales()`: un vehículo con su final y otra aprobada pasa a la final y lo cuenta; la segunda vez, 0.

create or replace function pg_temp.af_persona(p_concesiones text[]) returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid(); v_rol uuid; c text;
begin
  -- La primera cuenta de la base es la dueña (con `SOLO=` no hay otra antes): una de relleno, para que ninguna de la prueba lo sea.
  if not exists (select 1 from public.perfiles) then
    insert into auth.users (id, email) values (gen_random_uuid(), 'af-primera-' || substr(v_id::text, 1, 8) || '@ejemplo.com');
  end if;
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  insert into public.roles (clave, nombre) values ('af_' || substr(v_id::text, 1, 8), 'AF ' || substr(v_id::text, 1, 8)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (v_id, v_rol, true);
  foreach c in array p_concesiones loop
    insert into public.roles_permisos (rol_id, permiso_clave, alcance)
    values (v_rol, split_part(c, ':', 1), coalesce(nullif(split_part(c, ':', 2), ''), 'todos')::public.alcance_permiso);
  end loop;
  return v_id;
end $f$;

-- Quien marca o crea finales, sin `cotizaciones.aprobar`.
create or replace function pg_temp.af_marca() returns uuid language sql as $f$
  select pg_temp.af_persona(array['cotizaciones.ver', 'cotizaciones.crear', 'cotizaciones.editar', 'cotizaciones.final.gestionar', 'leads.ver', 'leads.editar',
                                  'vehiculos.ver']);
$f$;

-- Quien aprueba (y no gestiona finales).
create or replace function pg_temp.af_aprueba() returns uuid language sql as $f$
  select pg_temp.af_persona(array['cotizaciones.ver', 'cotizaciones.editar', 'cotizaciones.aprobar', 'leads.ver', 'vehiculos.ver']);
$f$;

create or replace function pg_temp.af_corre(p_quien uuid, p_sql text) returns jsonb language plpgsql as $f$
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

-- Un origen con una fórmula publicada mínima (un tipo de cambio, un input visible y el total).
create or replace function pg_temp.af_origen() returns jsonb language plpgsql as $f$
declare o uuid; f uuid;
begin
  insert into public.origenes (clave, nombre) values ('af_' || substr(gen_random_uuid()::text, 1, 8), 'AF origen ' || substr(gen_random_uuid()::text, 1, 8)) returning id into o;
  insert into public.formulas (origen_id, version, estado, definicion, params, diseno, visibilidad)
  values (o, 1, 'publicada', jsonb_build_object('nodos', jsonb_build_array(
            jsonb_build_object('id', 'tc', 'tipo', 'tipo_cambio', 'clave', 'oficial', 'etiqueta', 'TC', 'formato', 'raw'),
            jsonb_build_object('id', 'visible', 'tipo', 'input', 'etiqueta', 'Visible', 'bucket', 'origen'),
            jsonb_build_object('id', 'total', 'tipo', 'calculo', 'op', 'suma', 'de', jsonb_build_array('visible'), 'etiqueta', 'Total', 'salida', 'total', 'bucket', 'origen')),
            'buckets', jsonb_build_object('origen', 'tc')),
          '{}', '{}', jsonb_build_object('tc', jsonb_build_object('ver', 'todos', 'editar', 'todos'), 'visible', jsonb_build_object('ver', 'todos', 'editar', 'todos'),
                                         'total', jsonb_build_object('ver', 'todos', 'editar', null)))
  returning id into f;
  return jsonb_build_object('o', o, 'f', f);
end $f$;

create or replace function pg_temp.af_lead(p_quien uuid) returns uuid language plpgsql as $f$
declare v uuid;
begin
  insert into public.leads (nombre, telefono_principal, creado_por)
  values ('AF lead', '57' || lpad((('x' || substr(md5(gen_random_uuid()::text), 1, 7))::bit(28)::int % 100000000)::text, 8, '0'), p_quien)
  returning id into v;
  return v;
end $f$;

create or replace function pg_temp.af_vehiculo(e jsonb) returns uuid language plpgsql as $f$
declare v uuid;
begin
  insert into public.vehiculos (origen_id, titulo, marca) values ((e ->> 'o')::uuid, 'AF vehículo', 'toyota') returning id into v;
  return v;
end $f$;

-- Una cotización viva insertada directo, creada hace p_min minutos (el orden de «la más antigua»), con ese total en dólares.
create or replace function pg_temp.af_cot(p_quien uuid, e jsonb, p_lead uuid, p_vehiculo uuid, p_clase text default 'preventa', p_min integer default 60,
                                          p_usd numeric default 10) returns uuid language plpgsql as $f$
declare v_c uuid;
begin
  insert into public.cotizaciones (origen_id, creado_por, formula_id, lead_id, vehiculo_id, clase, valores, fuentes, tipos_cambio, totales, total_base, creado_en)
  values ((e ->> 'o')::uuid, p_quien, (e ->> 'f')::uuid, p_lead, p_vehiculo, p_clase::public.clase_cotizacion, '{"visible": 10, "total": 10}', '{"visible": "input"}', '{}',
          jsonb_build_object('usd', p_usd), p_usd, now() - make_interval(mins => p_min))
  returning id into v_c;
  return v_c;
end $f$;

-- Un comprobante anulado sobre esa cotización (la deja viva al marcar otra final: ninguna con comprobante va a la papelera).
create or replace function pg_temp.af_anulado(p_c uuid) returns void language sql as $f$
  insert into public.comprobantes_contadores (serie, ultimo) values ('AF', 0) on conflict do nothing;
  with n as (update public.comprobantes_contadores set ultimo = ultimo + 1 where serie = 'AF' returning ultimo)
  insert into public.comprobantes (cotizacion_id, serie, numero, datos, anulado_en, motivo_anulacion)
  select p_c, 'AF', n.ultimo, '{}'::jsonb, now(), 'AF' from n;
$f$;

-- Fuerza el trigger diferido de la aprobada (en un bloque revertido no correría).
create or replace function pg_temp.af_confirmar() returns void language plpgsql as $f$
begin
  set constraints public.trg_cotizaciones_aprobadas_al_confirmar immediate;
  set constraints public.trg_cotizaciones_aprobadas_al_confirmar deferred;
end $f$;

create or replace function pg_temp.af_aprobada(p_v uuid) returns uuid language sql as $f$
  select a.cotizacion_id from public.cotizaciones_aprobadas a where a.vehiculo_id = p_v;
$f$;

-- Pone esa aprobada como postgres (lo que dejaría aprobarla), con su candado.
create or replace function pg_temp.af_poner(p_v uuid, p_c uuid) returns void language plpgsql as $f$
begin
  perform public._aprobada_candado(array[p_v]);
  perform public._aprobada_poner(p_v, p_c);
end $f$;

create or replace function pg_temp.af_aprobar(p_quien uuid, p_c uuid) returns jsonb language sql as $f$
  select pg_temp.af_corre(p_quien, format('select public.cotizacion_aprobar(%L, %L)', p_c, (select actualizado_en from public.cotizaciones where id = p_c)));
$f$;

-- @test aprobada y final: F1 marcar la deja aprobada con su primer resultado, sin cotizaciones.aprobar; al confirmar se queda
begin;
do $$
declare e jsonb := pg_temp.af_origen(); m uuid := pg_temp.af_marca(); l uuid; v uuid; vieja uuid; c uuid; r jsonb;
begin
  l := pg_temp.af_lead(m); v := pg_temp.af_vehiculo(e);
  -- La más antigua queda viva (un comprobante anulado no la deja ir a la papelera) y era la aprobada.
  vieja := pg_temp.af_cot(m, e, l, v, 'preventa', 120); c := pg_temp.af_cot(m, e, l, v, 'preventa', 60, 25);
  perform pg_temp.af_anulado(vieja);
  perform pg_temp.af_poner(v, vieja);
  r := pg_temp.af_corre(m, format('select jsonb_build_object(''ok'', true) from (select public.cotizacion_marcar_final(%L)) x', c));
  if r ? 'error' then raise exception 'F1: no marcó: %', r; end if;
  if pg_temp.af_aprobada(v) is distinct from c then raise exception 'F1: marcar no la dejó aprobada'; end if;
  if (select (monto, moneda) from public.cotizaciones_aprobadas where vehiculo_id = v) is distinct from (25::numeric, 'USD'::text) then
    raise exception 'F1: la aprobada no lleva el primer resultado de la final: %', (select to_jsonb(a) from public.cotizaciones_aprobadas a where a.vehiculo_id = v); end if;
  if (select clase::text || (eliminado_en is null)::text from public.cotizaciones where id = vieja) <> 'preventatrue' then raise exception 'F1: la vieja debía seguir viva'; end if;
  perform pg_temp.af_confirmar();
  if pg_temp.af_aprobada(v) is distinct from c then raise exception 'F1: al confirmar la aprobada volvió a la más antigua'; end if;
end $$;
reset role;
rollback;

-- @test aprobada y final: F2 crear una final la deja aprobada, sin cotizaciones.aprobar
begin;
do $$
declare e jsonb := pg_temp.af_origen(); m uuid := pg_temp.af_marca(); l uuid; v uuid; vieja uuid; nueva uuid := gen_random_uuid(); r jsonb; v_tok text;
begin
  l := pg_temp.af_lead(m); v := pg_temp.af_vehiculo(e);
  vieja := pg_temp.af_cot(m, e, l, v, 'preventa', 120);
  perform pg_temp.af_anulado(vieja);
  perform pg_temp.af_poner(v, vieja);
  perform set_config('request.jwt.claim.sub', m::text, true);
  v_tok := public._cotizacion_abierta_firmar((e ->> 'o')::uuid, (e ->> 'f')::uuid, now());
  r := pg_temp.af_corre(m, format('select public.cotizacion_crear(%L, %L, %L, %L::jsonb, %L, %L, null, null, %L::public.clase_cotizacion)',
                                  nueva, e ->> 'o', l, '{"inputs": {"visible": 10}}', v_tok, v, 'final'));
  if r ? 'error' then raise exception 'F2: no creó la final: %', r; end if;
  if pg_temp.af_aprobada(v) is distinct from nueva then raise exception 'F2: crear la final no la dejó aprobada'; end if;
  perform pg_temp.af_confirmar();
  if pg_temp.af_aprobada(v) is distinct from nueva then raise exception 'F2: al confirmar la aprobada volvió a la más antigua'; end if;
end $$;
reset role;
rollback;

-- @test aprobada y final: F3 con la final viva, aprobar otra da 23514 hay_final; aprobar la propia final no cambia nada
begin;
do $$
declare e jsonb := pg_temp.af_origen(); m uuid := pg_temp.af_marca(); ap uuid := pg_temp.af_aprueba(); l uuid; v uuid; f uuid; p uuid; r jsonb; antes jsonb;
begin
  l := pg_temp.af_lead(m); v := pg_temp.af_vehiculo(e);
  p := pg_temp.af_cot(m, e, l, v, 'preventa', 120); f := pg_temp.af_cot(m, e, l, v, 'final', 60);
  perform pg_temp.af_poner(v, f);
  antes := (select to_jsonb(a) from public.cotizaciones_aprobadas a where a.vehiculo_id = v);
  r := pg_temp.af_aprobar(ap, p);
  if (r ->> 'error', r ->> 'hint', r ->> 'mensaje') is distinct from ('23514', 'hay_final', 'La final es la aprobada de este vehículo.') then
    raise exception 'F3: aprobar otra con la final viva: %', r; end if;
  r := pg_temp.af_aprobar(ap, f);
  if r ? 'error' or r -> 'anterior' <> 'null'::jsonb then raise exception 'F3: aprobar la propia final: %', r; end if;
  if (select to_jsonb(a) from public.cotizaciones_aprobadas a where a.vehiculo_id = v) is distinct from antes then raise exception 'F3: la aprobada cambió'; end if;
  -- El rechazo va después del candado de la aprobada (marcar y quitar lo toman).
  if position('hay_final' in pg_get_functiondef('public.cotizacion_aprobar(uuid, timestamptz, boolean)'::regprocedure))
     < position('_aprobada_candado' in pg_get_functiondef('public.cotizacion_aprobar(uuid, timestamptz, boolean)'::regprocedure)) then
    raise exception 'F3: aprobar mira la final antes del candado de la aprobada'; end if;
end $$;
reset role;
rollback;

-- @test aprobada y final: F4 con la final inválida o en la papelera vale la regla de siempre; pasar una a final la aprueba al confirmar
begin;
do $$
declare e jsonb := pg_temp.af_origen(); m uuid := pg_temp.af_marca(); ap uuid := pg_temp.af_aprueba(); l uuid; v uuid; p1 uuid; f uuid; p2 uuid; r jsonb;
begin
  l := pg_temp.af_lead(m); v := pg_temp.af_vehiculo(e);
  p1 := pg_temp.af_cot(m, e, l, v, 'preventa', 180); f := pg_temp.af_cot(m, e, l, v, 'final', 120); p2 := pg_temp.af_cot(m, e, l, v, 'preventa', 60);
  perform pg_temp.af_confirmar();
  if pg_temp.af_aprobada(v) is distinct from f then raise exception 'F4: con la final viva, la aprobada debía ser la final'; end if;
  -- Inválida: la más antigua activa, y aprobar otra se puede.
  update public.cotizaciones set estado = 'invalida' where id = f;
  perform pg_temp.af_confirmar();
  if pg_temp.af_aprobada(v) is distinct from p1 then raise exception 'F4: con la final inválida, la aprobada debía ser la más antigua'; end if;
  r := pg_temp.af_aprobar(ap, p2);
  if r ? 'error' then raise exception 'F4: con la final inválida no se aprobó otra: %', r; end if;
  if pg_temp.af_aprobada(v) is distinct from p2 then raise exception 'F4: no quedó la aprobada'; end if;
  -- Activa otra vez: vuelve a ser la aprobada al confirmar.
  update public.cotizaciones set estado = 'activa' where id = f;
  perform pg_temp.af_confirmar();
  if pg_temp.af_aprobada(v) is distinct from f then raise exception 'F4: la final activa otra vez no volvió a ser la aprobada'; end if;
  -- En la papelera: la regla de siempre (la aprobada que está ya no vale: la más antigua activa).
  update public.cotizaciones set eliminado_en = now(), eliminado_por = m where id = f;
  perform pg_temp.af_confirmar();
  if pg_temp.af_aprobada(v) is distinct from p1 then raise exception 'F4: con la final en la papelera, la aprobada debía ser la más antigua'; end if;
  -- Pasar una a final (sólo la clase cambia): el trigger la mira y la aprueba al confirmar.
  update public.cotizaciones set clase = 'final' where id = p2;
  perform pg_temp.af_confirmar();
  if pg_temp.af_aprobada(v) is distinct from p2 then raise exception 'F4: cambiar sólo la clase no repuso la aprobada'; end if;
end $$;
reset role;
rollback;

-- @test aprobada y final: F5 la alineación de los datos de hoy cambia el vehículo con otra aprobada y lo cuenta; la segunda vez, 0
begin;
do $$
declare e jsonb := pg_temp.af_origen(); m uuid := pg_temp.af_marca(); l uuid; v uuid; v2 uuid; p uuid; f uuid; f2 uuid; n integer;
begin
  perform public._aprobadas_alinear_con_finales();   -- lo que la base ya tuviera
  l := pg_temp.af_lead(m); v := pg_temp.af_vehiculo(e); v2 := pg_temp.af_vehiculo(e);
  -- Sembrado a la vieja (sin el trigger, que en un bloque revertido no corre): una final con otra aprobada, y otra final sin aprobada.
  p := pg_temp.af_cot(m, e, l, v, 'preventa', 120); f := pg_temp.af_cot(m, e, l, v, 'final', 60);
  f2 := pg_temp.af_cot(m, e, l, v2, 'final', 60);
  perform pg_temp.af_poner(v, p);
  n := public._aprobadas_alinear_con_finales();
  if n <> 2 then raise exception 'F5: debía alinear 2 vehículos y alineó %', n; end if;
  if pg_temp.af_aprobada(v) is distinct from f or pg_temp.af_aprobada(v2) is distinct from f2 then raise exception 'F5: las aprobadas no quedaron en sus finales'; end if;
  n := public._aprobadas_alinear_con_finales();
  if n <> 0 then raise exception 'F5: la segunda vez alineó %', n; end if;
  -- De nadie.
  if has_function_privilege('authenticated', 'public._aprobadas_alinear_con_finales()', 'execute') then raise exception 'F5: authenticated la puede llamar'; end if;
end $$;
reset role;
rollback;
