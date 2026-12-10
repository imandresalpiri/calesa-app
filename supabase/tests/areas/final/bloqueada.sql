-- La final queda bloqueada (glosario: «Final bloqueada»): guardar y retocar una final dan 23514 hint `final_bloqueada`; lo demás sobre ella sigue. No depende de
-- otro archivo (`SOLO=areas/final/bloqueada.sql`). Cada bloque abre su transacción y la revierte.
--
-- Qué asegura:
--   B1. Guardar una final da 23514 `final_bloqueada` («Es la final: quítale la final para editarla.»), aunque quien guarda gestione finales, y nada cambia.
--   B2. Retocar su tarjeta, lo mismo.
--   B3. Sin `cotizaciones.final.gestionar`, guardar y retocar dan el 42501 de lo inexistente (el permiso primero: el rechazo no es una sonda).
--   B4. Sobre una final siguen comentar, la favorita, reportar, moderar, emitir un comprobante y cotizar encima (crea una preventa).
--   B5. Guardar en par con una final, lo mismo que B1.
--   B6. La definición: en guardar, el rechazo va antes del primer candado y otra vez con la fila tomada, antes del intento.

-- Una persona activa con un rol propio y estas concesiones: 'clave' (alcance «todos») o 'clave:propios'.
create or replace function pg_temp.fb_persona(p_concesiones text[]) returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid(); v_rol uuid; c text;
begin
  -- La primera cuenta de la base es la dueña (con `SOLO=` no hay otra antes): una de relleno, para que ninguna de la prueba lo sea.
  if not exists (select 1 from public.perfiles) then
    insert into auth.users (id, email) values (gen_random_uuid(), 'fb-primera-' || substr(v_id::text, 1, 8) || '@ejemplo.com');
  end if;
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  insert into public.roles (clave, nombre) values ('fb_' || substr(v_id::text, 1, 8), 'FB ' || substr(v_id::text, 1, 8)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (v_id, v_rol, true);
  foreach c in array p_concesiones loop
    insert into public.roles_permisos (rol_id, permiso_clave, alcance)
    values (v_rol, split_part(c, ':', 1), coalesce(nullif(split_part(c, ':', 2), ''), 'todos')::public.alcance_permiso);
  end loop;
  return v_id;
end $f$;

-- Quien gestiona finales y hace todo lo demás sobre una cotización.
create or replace function pg_temp.fb_jefa() returns uuid language sql as $f$
  select pg_temp.fb_persona(array['cotizaciones.ver', 'cotizaciones.crear', 'cotizaciones.editar', 'cotizaciones.final.gestionar', 'cotizaciones.moderar',
                                  'cotizaciones.comprobantes.emitir', 'leads.ver', 'leads.editar', 'vehiculos.ver']);
$f$;

-- Corre un SQL como esa persona (authenticated) y devuelve su resultado, o {error, mensaje, hint} si falla.
create or replace function pg_temp.fb_corre(p_quien uuid, p_sql text) returns jsonb language plpgsql as $f$
declare v jsonb; v_m text; v_e text; v_h text;
begin
  perform set_config('request.jwt.claim.sub', p_quien::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_quien, 'role', 'authenticated')::text, true);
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

-- Un origen con una fórmula publicada que suma lo tipeado (su bucket con el tipo de cambio oficial), un lead de esa persona y un vehículo sin lead.
create or replace function pg_temp.fb_terreno(p_quien uuid) returns jsonb language plpgsql as $f$
declare o uuid; f uuid; l uuid; v uuid;
  v_def jsonb := jsonb_build_object('nodos', jsonb_build_array(
    jsonb_build_object('id', 'tc', 'tipo', 'tipo_cambio', 'clave', 'oficial', 'etiqueta', 'TC', 'formato', 'raw'),
    jsonb_build_object('id', 'visible', 'tipo', 'input', 'etiqueta', 'Visible', 'bucket', 'origen'),
    jsonb_build_object('id', 'total', 'tipo', 'calculo', 'op', 'suma', 'de', jsonb_build_array('visible'), 'etiqueta', 'Total', 'salida', 'total', 'bucket', 'origen')),
    'buckets', jsonb_build_object('origen', 'tc'));
begin
  insert into public.origenes (clave, nombre) values ('fb_' || substr(gen_random_uuid()::text, 1, 8), 'FB origen ' || substr(gen_random_uuid()::text, 1, 8)) returning id into o;
  insert into public.formulas (origen_id, version, estado, definicion, params, diseno, visibilidad, publicado_en)
  values (o, 1, 'publicada', v_def, '{}', '{}',
          jsonb_build_object('tc', jsonb_build_object('ver', 'todos', 'editar', 'todos'), 'visible', jsonb_build_object('ver', 'todos', 'editar', 'todos'),
                             'total', jsonb_build_object('ver', 'todos', 'editar', null)), now() - interval '10 days')
  returning id into f;
  insert into public.leads (nombre, telefono_principal, creado_por)
  values ('FB lead', '59' || lpad((('x' || substr(md5(gen_random_uuid()::text), 1, 7))::bit(28)::int % 100000000)::text, 8, '0'), p_quien)
  returning id into l;
  insert into public.vehiculos (origen_id, titulo, marca) values (o, 'FB vehículo', 'toyota') returning id into v;
  return jsonb_build_object('o', o, 'f', f, 'l', l, 'v', v, 'def', v_def);
end $f$;

-- Una cotización viva de esa persona en el terreno, de esa clase (y hermana de otra, si se pide), consistente con la fórmula (lo que guardaría crear).
create or replace function pg_temp.fb_cot(p_quien uuid, t jsonb, p_clase text default 'final', p_hermana uuid default null) returns uuid language plpgsql as $f$
declare v_c uuid; v_ent jsonb; v_res jsonb;
begin
  v_ent := jsonb_build_object('inputs', jsonb_build_object('visible', 10), 'banderas', '{}'::jsonb, 'overrides', '{}'::jsonb, 'tablas', '{}'::jsonb,
                              'vehiculo', '{}'::jsonb, 'tipos_cambio', jsonb_build_object('oficial', (select valor from public.tipos_cambio where clave = 'oficial')));
  v_res := public.evaluar_formula(t -> 'def', '{}'::jsonb, v_ent, null);
  insert into public.cotizaciones (origen_id, creado_por, formula_id, lead_id, vehiculo_id, clase, valores, fuentes, tipos_cambio, totales, total_base, titulo, titulo_manual,
                                   hermana_id)
  values ((t ->> 'o')::uuid, p_quien, (t ->> 'f')::uuid, (t ->> 'l')::uuid, (t ->> 'v')::uuid, p_clase::public.clase_cotizacion, v_res -> 'valores', v_res -> 'fuentes',
          v_ent -> 'tipos_cambio', v_res -> 'totales', (v_res #>> '{totales,usd}')::numeric, 'FB vehículo', false, p_hermana)
  returning id into v_c;
  return v_c;
end $f$;

-- La versión de una cotización como texto con microsegundos (lo que manda la app).
create or replace function pg_temp.fb_version(p_c uuid) returns text language sql as $f$
  select to_char(c.actualizado_en at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') from public.cotizaciones c where c.id = p_c;
$f$;

-- Guardar esa cotización con la versión de hoy y «visible» en 11 (su vehículo y su título).
create or replace function pg_temp.fb_guarda(p_c uuid) returns text language sql as $f$
  select format('select public.cotizacion_guardar(%L, %L, %L::timestamptz, %L::jsonb, null, %L, null, %L, false, false)',
                p_c, gen_random_uuid(), pg_temp.fb_version(p_c), '{"inputs": {"visible": 11}}', 'FB vehículo', (select vehiculo_id from public.cotizaciones where id = p_c));
$f$;

-- Retocar su tarjeta con la versión de hoy.
create or replace function pg_temp.fb_retoca(p_c uuid) returns text language sql as $f$
  select format('select public.cotizacion_retocar_tarjeta(%L, %L::timestamptz, %L::jsonb)', p_c, pg_temp.fb_version(p_c), '{"celdas": {"c_saludo": "Hola"}}');
$f$;

-- Lo que guardar o retocar podrían cambiar de una cotización.
create or replace function pg_temp.fb_foto(p_c uuid) returns jsonb language sql as $f$
  select jsonb_build_object('valores', c.valores, 'totales', c.totales, 'retoques', c.tarjeta_retoques, 'version', c.actualizado_en, 'clase', c.clase,
                            'revisiones', (select count(*) from public.cotizaciones_revisiones r where r.cotizacion_id = c.id))
    from public.cotizaciones c where c.id = p_c;
$f$;

create or replace function pg_temp.fb_bloqueada(p_que text, r jsonb) returns void language plpgsql as $f$
begin
  if (r ->> 'error', r ->> 'hint', r ->> 'mensaje') is distinct from ('23514', 'final_bloqueada', 'Es la final: quítale la final para editarla.') then
    raise exception '%: debía dar 23514 final_bloqueada y dio %', p_que, r;
  end if;
end $f$;

-- @test final bloqueada: B1 guardar una final da 23514 final_bloqueada aunque quien guarda gestione finales, y nada cambia
begin;
do $$
declare j uuid := pg_temp.fb_jefa(); t jsonb; c uuid; antes jsonb;
begin
  t := pg_temp.fb_terreno(j); c := pg_temp.fb_cot(j, t);
  antes := pg_temp.fb_foto(c);
  perform pg_temp.fb_bloqueada('guardar una final', pg_temp.fb_corre(j, pg_temp.fb_guarda(c)));
  if pg_temp.fb_foto(c) is distinct from antes then raise exception 'B1: guardar una final cambió algo: % → %', antes, pg_temp.fb_foto(c); end if;
end $$;
reset role;
rollback;

-- @test final bloqueada: B2 retocar la tarjeta de una final, lo mismo
begin;
do $$
declare j uuid := pg_temp.fb_jefa(); t jsonb; c uuid; antes jsonb;
begin
  t := pg_temp.fb_terreno(j); c := pg_temp.fb_cot(j, t);
  antes := pg_temp.fb_foto(c);
  perform pg_temp.fb_bloqueada('retocar una final', pg_temp.fb_corre(j, pg_temp.fb_retoca(c)));
  if pg_temp.fb_foto(c) is distinct from antes then raise exception 'B2: retocar una final cambió algo: % → %', antes, pg_temp.fb_foto(c); end if;
end $$;
reset role;
rollback;

-- @test final bloqueada: B3 sin cotizaciones.final.gestionar, guardar y retocar dan el 42501 de lo inexistente (no el 23514)
begin;
do $$
declare j uuid := pg_temp.fb_jefa(); ed uuid; t jsonb; c uuid; r jsonb;
begin
  ed := pg_temp.fb_persona(array['cotizaciones.ver', 'cotizaciones.editar', 'leads.ver', 'leads.editar', 'vehiculos.ver']);
  t := pg_temp.fb_terreno(ed); c := pg_temp.fb_cot(j, t);
  r := pg_temp.fb_corre(ed, pg_temp.fb_guarda(c));
  if (r ->> 'error', r ->> 'mensaje') is distinct from ('42501', 'No tienes acceso a esta cotización.') then raise exception 'B3: guardar sin finales: %', r; end if;
  r := pg_temp.fb_corre(ed, pg_temp.fb_retoca(c));
  if (r ->> 'error', r ->> 'mensaje') is distinct from ('42501', 'No tienes acceso a esta cotización.') then raise exception 'B3: retocar sin finales: %', r; end if;
end $$;
reset role;
rollback;

-- @test final bloqueada: B4 sobre una final siguen comentar, la favorita, reportar, moderar, emitir un comprobante y cotizar encima
begin;
do $$
declare j uuid := pg_temp.fb_jefa(); t jsonb; c uuid; nueva uuid := gen_random_uuid(); r jsonb;
begin
  t := pg_temp.fb_terreno(j); c := pg_temp.fb_cot(j, t);
  r := pg_temp.fb_corre(j, format('select public.cotizacion_comentar(%L, null, %L)', c, 'Un comentario'));
  if r ? 'error' then raise exception 'B4: comentar una final: %', r; end if;
  r := pg_temp.fb_corre(j, format('select public.cotizacion_favorito_poner(%L, true)', c));
  if r ? 'error' then raise exception 'B4: la favorita de una final: %', r; end if;
  r := pg_temp.fb_corre(j, format('select public.cotizacion_reportar(%L, %L)', c, 'Un motivo'));
  if r ? 'error' then raise exception 'B4: reportar una final: %', r; end if;
  -- El comprobante, en la serie de la prueba.
  insert into public.comprobantes_contadores (serie, ultimo) values ('FB', 0) on conflict (serie) do update set ultimo = 0;
  update public.comprobantes_ajustes set serie = 'FB' where unica;
  r := pg_temp.fb_corre(j, format('select public.comprobante_emitir(%L, %L::timestamptz)', c, pg_temp.fb_version(c)));
  if r ? 'error' or r ->> 'serie' is distinct from 'FB' then raise exception 'B4: emitir sobre una final: %', r; end if;
  r := pg_temp.fb_corre(j, format('select public.cotizacion_encima(%L, %L)', nueva, c));
  if r ? 'error' then raise exception 'B4: cotizar encima de una final: %', r; end if;
  if (select (clase, cotizacion_padre_id) from public.cotizaciones where id = nueva) is distinct from ('preventa'::public.clase_cotizacion, c) then
    raise exception 'B4: encima de una final no nació una preventa sobre ella'; end if;
  r := pg_temp.fb_corre(j, format('select public.cotizacion_moderar(%L, %L::timestamptz, %L)', c, pg_temp.fb_version(c), 'invalida'));
  if r ? 'error' or r ->> 'estado' is distinct from 'invalida' then raise exception 'B4: moderar una final: %', r; end if;
  if (select clase from public.cotizaciones where id = c) <> 'final' then raise exception 'B4: la final dejó de serlo'; end if;
end $$;
reset role;
rollback;

-- @test final bloqueada: B5 guardar en par con una final, lo mismo que B1
begin;
do $$
declare j uuid := pg_temp.fb_jefa(); t jsonb; a uuid; b uuid; antes jsonb; r jsonb;
begin
  t := pg_temp.fb_terreno(j); a := pg_temp.fb_cot(j, t); b := pg_temp.fb_cot(j, t, 'preventa', a);
  update public.cotizaciones set hermana_id = b where id = a;
  antes := pg_temp.fb_foto(a) || jsonb_build_object('b', pg_temp.fb_foto(b));
  r := pg_temp.fb_corre(j, format('select public.cotizacion_guardar_en_par(array[%L, %L]::uuid[], array[%L, %L]::uuid[], array[%L, %L]::timestamptz[], %L::jsonb, null, %L, array[null, null]::text[], %L, false, false)',
                                  a, b, gen_random_uuid(), gen_random_uuid(), pg_temp.fb_version(a), pg_temp.fb_version(b),
                                  '[{"inputs": {"visible": 11}}, {"inputs": {"visible": 11}}]', 'FB vehículo', t ->> 'v'));
  perform pg_temp.fb_bloqueada('guardar en par con una final', r);
  if pg_temp.fb_foto(a) || jsonb_build_object('b', pg_temp.fb_foto(b)) is distinct from antes then raise exception 'B5: guardar en par cambió algo'; end if;
end $$;
reset role;
rollback;

-- @test final bloqueada: B6 en guardar, el rechazo va antes del primer candado y otra vez con la fila tomada, antes del intento
begin;
do $$
declare src text := pg_get_functiondef('public.cotizacion_guardar(uuid, uuid, timestamptz, jsonb, text, text, text, uuid, boolean, boolean, uuid)'::regprocedure);
  v_primero int; v_candado int; v_segundo int; v_intento int;
begin
  v_primero := position('final_bloqueada' in src);
  v_candado := regexp_instr(src, 'for\s+(no\s+key\s+update|key\s+share|update|share)');
  v_segundo := v_primero + position('final_bloqueada' in substr(src, v_primero + 1));
  v_intento := position('x.intento = p_intento' in src);
  if v_primero = 0 or v_primero > v_candado then raise exception 'B6: guardar no rechaza la final antes del primer candado'; end if;
  if v_segundo = v_primero or v_segundo < position('for no key update' in src) or v_segundo > v_intento then
    raise exception 'B6: guardar no rechaza la final con la fila tomada, antes del intento'; end if;
end $$;
rollback;
