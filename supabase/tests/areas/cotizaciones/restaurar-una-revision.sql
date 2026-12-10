-- Restaurar una revisión de una preventa (glosario: «Restaurar una revisión»): `cotizacion_restaurar_revision()` reconstruye hacia atrás lo editable de justo
-- después de esa revisión y lo guarda por `cotizacion_guardar` (con el vehículo de hoy y sin lead), con una revisión nueva que dice cuál restauró. No depende de
-- otro archivo (`SOLO=areas/cotizaciones/restaurar-una-revision.sql`); cada bloque abre su transacción y la revierte.
--
-- Qué asegura:
--   R1. Tres guardados; restaurar el primero devuelve lo tipeado, el título manual, las notas, el modo y «Ver total Bs»; el lead y el vehículo de hoy quedan; los
--       tipos de cambio son los de la cotización aunque la tarifa global cambió; una revisión más, con `restaura_revision`.
--   R2. Deshacer una restauración es restaurar la revisión de antes.
--   R3. La última, o una cuyas posteriores sólo cambiaron el lead: `sin_cambios`, sin revisión nueva y sin mover la versión.
--   R4. Sin el nivel «costos», lo oculto queda byte a byte y `parcial: true`; con el nivel, `parcial: false` y lo oculto vuelve.
--   R5. Un nodo visible que quien restaura no edita también cuenta para `parcial`.
--   R6. `revision_no_restaurable`: un diff sin `de`, uno que no casa o con `formula_id` (`incompleta`); 501 posteriores (`demasiado_atras`); 500, sí.
--   R7. Sin permiso, inexistente o en la papelera: el mismo 42501; una final: 23514 `final_bloqueada`; la revisión de otra cotización: 22023 `hint revision`.
--   R8. Una versión vieja: PT409; el mismo intento vuelve con `repetido`, también si después la marcaron final; con otra revisión, o por guardar,
--       `intento_reusado`.
--   R9. `cotizacion_revisiones()` trae `restaura: {id, creado_en}` en la que restauró y nulo en las demás.
--   R10. En una hermana: restaura sólo esa, y el título manual lleva su « · etiqueta» una sola vez.
--   R11. La forma: definer con search_path vacío, authenticated sí y anon y PUBLIC no; el ayudante es de nadie; la marca la lee authenticated como `id` y `creado_en` (anon no; nadie la escribe).

create temp sequence rr_telefono;

-- La primera cuenta nace dueña (con todos los niveles): si la base no tiene una, se crea antes que las personas de la prueba.
create or replace function pg_temp.rr_duena() returns void language plpgsql as $f$
declare v uuid;
begin
  if not exists (select 1 from public.usuarios_roles ur join public.roles r on r.id = ur.rol_id where r.clave = 'dueno') then
    v := gen_random_uuid();
    insert into auth.users (id, email, raw_app_meta_data) values (v, v || '@ejemplo.com', '{"invitado": true}');
  end if;
end $f$;

-- Una persona con un rol propio y esas claves, con alcance «todos».
create or replace function pg_temp.rr_persona(p_claves text[]) returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid(); v_rol uuid; c text;
begin
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  insert into public.roles (clave, nombre) values ('rr_' || substr(replace(v_id::text, '-', ''), 1, 12), 'RR ' || substr(v_id::text, 1, 12)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (v_id, v_rol, true);
  foreach c in array p_claves loop
    insert into public.roles_permisos (rol_id, permiso_clave, alcance) values (v_rol, c, 'todos');
  end loop;
  return v_id;
end $f$;

-- Corre un SQL como esa persona (authenticated) y devuelve su resultado, o {error, mensaje, detail, hint} si falla.
create or replace function pg_temp.rr_corre(p_quien uuid, p_sql text) returns jsonb language plpgsql as $f$
declare v jsonb; v_d text; v_h text; v_e text; v_m text;
begin
  perform set_config('request.jwt.claim.sub', p_quien::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_quien, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin
    execute p_sql into v;
  exception when others then
    get stacked diagnostics v_d = pg_exception_detail, v_h = pg_exception_hint, v_m = message_text;
    v_e := sqlstate;
    reset role;
    return jsonb_build_object('error', v_e, 'mensaje', v_m, 'detail', nullif(v_d, ''), 'hint', nullif(v_h, ''));
  end;
  reset role;
  return coalesce(v, '{}'::jsonb);
end $f$;

create or replace function pg_temp.rr_lead(p_nombre text, p_creado_por uuid) returns uuid language plpgsql as $f$
declare l uuid;
begin
  insert into public.leads (nombre, telefono_principal, creado_por, origen_lead_id, atributos)
  values (p_nombre, '7277' || lpad(nextval('pg_temp.rr_telefono')::text, 4, '0'), p_creado_por, (select id from public.origenes_lead where clave = 'web'), '{}') returning id into l;
  return l;
end $f$;

-- El terreno: una fórmula con «visible» (todos la ven y la editan), «fijo» (se ve y nadie la edita), «vista» (se ve; la edita el nivel «costos»), «oculto»
-- (del nivel «costos») y el total que los suma; un modo y «Ver total Bs» ofrecidos. Dos vehículos, dos leads y quienes cotizan: `a` (sin el nivel), `k` (con
-- él), `sv` (sólo ve) y `fg` (gestiona finales).
create or replace function pg_temp.rr_terreno() returns jsonb language plpgsql as $f$
declare o uuid; f uuid; v uuid; v2 uuid; a uuid; k uuid; sv uuid; fg uuid; l1 uuid; l2 uuid;
  v_base constant text[] := array['cotizaciones.ver', 'cotizaciones.crear', 'cotizaciones.editar', 'leads.ver', 'vehiculos.ver'];
  v_def jsonb := jsonb_build_object('nodos', jsonb_build_array(
    jsonb_build_object('id', 'tc', 'tipo', 'tipo_cambio', 'clave', 'oficial', 'etiqueta', 'TC', 'formato', 'raw'),
    jsonb_build_object('id', 'visible', 'tipo', 'input', 'etiqueta', 'Visible', 'bucket', 'origen'),
    jsonb_build_object('id', 'fijo', 'tipo', 'input', 'etiqueta', 'Fijo', 'bucket', 'origen'),
    jsonb_build_object('id', 'vista', 'tipo', 'input', 'etiqueta', 'Vista', 'bucket', 'origen'),
    jsonb_build_object('id', 'oculto', 'tipo', 'input', 'etiqueta', 'Oculto', 'bucket', 'origen'),
    jsonb_build_object('id', 'total', 'tipo', 'calculo', 'op', 'suma', 'de', jsonb_build_array('visible', 'fijo', 'vista', 'oculto'), 'etiqueta', 'Total', 'salida', 'total', 'bucket', 'origen')),
    'buckets', jsonb_build_object('origen', 'tc'));
  v_vis jsonb := jsonb_build_object('tc', jsonb_build_object('ver', 'todos', 'editar', 'todos'), 'visible', jsonb_build_object('ver', 'todos', 'editar', 'todos'),
                                    'fijo', jsonb_build_object('ver', 'todos', 'editar', null), 'vista', jsonb_build_object('ver', 'todos', 'editar', 'costos'),
                                    'oculto', jsonb_build_object('ver', 'costos', 'editar', 'costos'), 'total', jsonb_build_object('ver', 'todos', 'editar', null));
  v_diseno jsonb := '{"cabecera": {"modos": [{"clave": "paralelo", "nombre": "Paralelo", "buckets": [{"bucket": "origen", "nodo": "tc"}], "total_en": "tc"}], "ver_total_bs": true}}';
begin
  perform pg_temp.rr_duena();
  insert into public.origenes (clave, nombre) values ('rr_' || substr(gen_random_uuid()::text, 1, 8), 'RR origen ' || substr(gen_random_uuid()::text, 1, 8)) returning id into o;
  insert into public.formulas (origen_id, version, estado, definicion, params, diseno, visibilidad, publicado_en)
  values (o, 1, 'publicada', v_def, '{}', v_diseno, v_vis, now() - interval '10 days') returning id into f;
  insert into public.vehiculos (origen_id, titulo, marca) values (o, 'RR Corolla', 'toyota') returning id into v;
  insert into public.vehiculos (origen_id, titulo, marca) values (o, 'RR Hilux', 'toyota') returning id into v2;
  a := pg_temp.rr_persona(v_base);
  k := pg_temp.rr_persona(v_base || array['cotizaciones.nivel.costos.ver', 'cotizaciones.nivel.costos.editar']);
  sv := pg_temp.rr_persona(array['cotizaciones.ver', 'leads.ver', 'vehiculos.ver']);
  fg := pg_temp.rr_persona(v_base || array['cotizaciones.final.gestionar']);
  l1 := pg_temp.rr_lead('RR Ana Lead', k);
  l2 := pg_temp.rr_lead('RR Beto Lead', k);
  return jsonb_build_object('o', o, 'f', f, 'def', v_def, 'v', v, 'v2', v2, 'a', a, 'k', k, 'sv', sv, 'fg', fg, 'l1', l1, 'l2', l2);
end $f$;

-- Una preventa con lo tipeado {visible 10, fijo 5, vista 1, oculto 25}, escrita directo (lo que guardaría crear), del lead 1 y el vehículo 1.
create or replace function pg_temp.rr_cot(t jsonb) returns uuid language plpgsql as $f$
declare c uuid; v_res jsonb;
  v_ent jsonb := '{"inputs": {"visible": 10, "fijo": 5, "vista": 1, "oculto": 25}, "banderas": {}, "overrides": {}, "tablas": {}, "vehiculo": {}}'::jsonb
                 || jsonb_build_object('tipos_cambio', jsonb_build_object('oficial', (select x.valor from public.tipos_cambio x where x.clave = 'oficial')));
begin
  v_res := public.evaluar_formula(t -> 'def', '{}', v_ent, null);
  insert into public.cotizaciones (origen_id, lead_id, vehiculo_id, creado_por, formula_id, valores, fuentes, tipos_cambio, totales, total_base, titulo, titulo_manual)
  values ((t ->> 'o')::uuid, (t ->> 'l1')::uuid, (t ->> 'v')::uuid, (t ->> 'k')::uuid, (t ->> 'f')::uuid, v_res -> 'valores', coalesce(v_res -> 'fuentes', '{}'),
          v_ent -> 'tipos_cambio', v_res -> 'totales', (v_res #>> '{totales,usd}')::numeric, 'RR Corolla', false)
  returning id into c;
  return c;
end $f$;

create or replace function pg_temp.rr_version(p_c uuid) returns text language sql as $f$
  select to_char(c.actualizado_en at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') from public.cotizaciones c where c.id = p_c
$f$;

-- Lo editable de la fila y lo que sale de ello: lo que restaurar tiene que devolver.
create or replace function pg_temp.rr_editable(p_c uuid) returns jsonb language sql as $f$
  select jsonb_build_object('valores', c.valores, 'fuentes', c.fuentes, 'totales', c.totales, 'total_base', c.total_base, 'modo_tc', c.modo_tc,
                            'ver_total_bs', c.ver_total_bs, 'titulo', c.titulo, 'titulo_manual', c.titulo_manual, 'notas', c.notas)
    from public.cotizaciones c where c.id = p_c
$f$;

create or replace function pg_temp.rr_ultima(p_c uuid) returns public.cotizaciones_revisiones language sql as $f$
  select * from public.cotizaciones_revisiones r where r.cotizacion_id = p_c order by r.id desc limit 1
$f$;

create or replace function pg_temp.rr_cuantas(p_c uuid) returns int language sql as $f$
  select count(*)::int from public.cotizaciones_revisiones r where r.cotizacion_id = p_c
$f$;

-- Una llamada a `cotizacion_guardar` con el estado entero de lo editable; el vehículo de hoy si no llega otro y la versión de hoy.
create or replace function pg_temp.rr_guarda(p_c uuid, p_inputs jsonb, p_modo text, p_titulo text, p_notas text, p_ver boolean, p_manual boolean,
                                            p_lead uuid default null, p_vehiculo uuid default null, p_intento uuid default null) returns text language sql as $f$
  select format('select public.cotizacion_guardar(%L, %L, %L::timestamptz, %L::jsonb, %L, %L, %L, %L, %L, %L, %L)',
                p_c, coalesce(p_intento, gen_random_uuid()), pg_temp.rr_version(p_c), jsonb_build_object('inputs', p_inputs), p_modo, p_titulo, p_notas,
                coalesce(p_vehiculo, (select c.vehiculo_id from public.cotizaciones c where c.id = p_c)), p_ver, p_manual, p_lead)
$f$;

create or replace function pg_temp.rr_restaura(p_c uuid, p_revision bigint, p_intento uuid default null, p_version text default null) returns text language sql as $f$
  select format('select public.cotizacion_restaurar_revision(%L, %L, %L::timestamptz, %L)',
                p_c, p_revision, coalesce(p_version, pg_temp.rr_version(p_c)), coalesce(p_intento, gen_random_uuid()))
$f$;

-- Tres guardados de `k` sobre una preventa nueva: (1) lo tipeado, título manual, notas, modo y «Ver total Bs»; (2) «visible» y «oculto», título automático,
-- otras notas, sin modo ni «Ver total Bs», y el lead 2; (3) «visible», otras notas y el vehículo 2. Devuelve la cotización, cada revisión y lo editable tras cada una.
create or replace function pg_temp.rr_tres(t jsonb) returns jsonb language plpgsql as $f$
declare k uuid := (t ->> 'k')::uuid; c uuid := pg_temp.rr_cot(t); r jsonb; v_out jsonb;
begin
  v_out := jsonb_build_object('c', c, 's0', pg_temp.rr_editable(c));
  r := pg_temp.rr_corre(k, pg_temp.rr_guarda(c, '{"visible": 11, "vista": 1, "oculto": 25}', 'paralelo', 'RR mi título', 'uno', true, true));
  if r ? 'error' then raise exception 'rr_tres: el guardado 1 falló: %', r; end if;
  v_out := v_out || jsonb_build_object('r1', (pg_temp.rr_ultima(c)).id, 's1', pg_temp.rr_editable(c));
  r := pg_temp.rr_corre(k, pg_temp.rr_guarda(c, '{"visible": 12, "vista": 1, "oculto": 30}', null, null, 'dos', false, false, (t ->> 'l2')::uuid));
  if r ? 'error' then raise exception 'rr_tres: el guardado 2 falló: %', r; end if;
  v_out := v_out || jsonb_build_object('r2', (pg_temp.rr_ultima(c)).id, 's2', pg_temp.rr_editable(c));
  r := pg_temp.rr_corre(k, pg_temp.rr_guarda(c, '{"visible": 13, "vista": 1, "oculto": 30}', null, null, 'tres', false, false, null, (t ->> 'v2')::uuid));
  if r ? 'error' then raise exception 'rr_tres: el guardado 3 falló: %', r; end if;
  return v_out || jsonb_build_object('r3', (pg_temp.rr_ultima(c)).id, 's3', pg_temp.rr_editable(c));
end $f$;

-- @test restaurar una revisión: R1 vuelve lo editable de esa revisión, deja el lead, el vehículo y los tipos de cambio de hoy, y marca qué restauró
begin;
do $$
declare t jsonb := pg_temp.rr_terreno(); k uuid := (t ->> 'k')::uuid; g jsonb; c uuid; r jsonb; n int; tc jsonb; i uuid := gen_random_uuid(); rev public.cotizaciones_revisiones;
begin
  g := pg_temp.rr_tres(t);
  c := (g ->> 'c')::uuid;
  if g -> 's1' -> 'valores' = g -> 's3' -> 'valores' or g -> 's1' ->> 'titulo' = g -> 's3' ->> 'titulo' then raise exception 'R1: el terreno no cambió lo que se restaura: %', g; end if;
  select tipos_cambio into tc from public.cotizaciones where id = c;
  update public.tipos_cambio set valor = valor * 2 where clave = 'oficial';
  n := pg_temp.rr_cuantas(c);
  r := pg_temp.rr_corre(k, pg_temp.rr_restaura(c, (g ->> 'r1')::bigint, i));
  if r ? 'error' then raise exception 'R1: restaurar falló: %', r; end if;
  if (r -> 'repetido', r -> 'sin_cambios', r -> 'parcial') is distinct from ('false'::jsonb, 'false'::jsonb, 'false'::jsonb) then
    raise exception 'R1: repetido, sin_cambios y parcial debían ser falsos: %', r;
  end if;
  if pg_temp.rr_editable(c) is distinct from g -> 's1' then raise exception 'R1: lo editable no volvió: % ≠ %', pg_temp.rr_editable(c), g -> 's1'; end if;
  if jsonb_path_query_first(r, '$.cotizacion.titulo') is distinct from '"RR mi título"'::jsonb then raise exception 'R1: la respuesta no trae lo restaurado: %', r; end if;
  if (select (lead_id, vehiculo_id, tipos_cambio) from public.cotizaciones where id = c) is distinct from ((t ->> 'l2')::uuid, (t ->> 'v2')::uuid, tc) then
    raise exception 'R1: el lead, el vehículo o los tipos de cambio cambiaron';
  end if;
  rev := pg_temp.rr_ultima(c);
  if pg_temp.rr_cuantas(c) <> n + 1 or rev.restaura_revision is distinct from (g ->> 'r1')::bigint or rev.intento is distinct from i or rev.usuario_id is distinct from k then
    raise exception 'R1: la revisión de restaurar: % (% → %)', row_to_json(rev), n, pg_temp.rr_cuantas(c);
  end if;
  if rev.diff ?| array['lead_id', 'vehiculo_id', 'tipos_cambio'] then raise exception 'R1: la revisión toca lo que no se restaura: %', rev.diff; end if;
end $$;
rollback;

-- @test restaurar una revisión: R2 deshacer una restauración es restaurar la revisión de antes
begin;
do $$
declare t jsonb := pg_temp.rr_terreno(); k uuid := (t ->> 'k')::uuid; g jsonb; c uuid; r jsonb;
begin
  g := pg_temp.rr_tres(t);
  c := (g ->> 'c')::uuid;
  r := pg_temp.rr_corre(k, pg_temp.rr_restaura(c, (g ->> 'r1')::bigint));
  if r ? 'error' then raise exception 'R2: restaurar falló: %', r; end if;
  r := pg_temp.rr_corre(k, pg_temp.rr_restaura(c, (g ->> 'r3')::bigint));
  if r ? 'error' or (r ->> 'sin_cambios')::boolean then raise exception 'R2: deshacer falló: %', r; end if;
  if pg_temp.rr_editable(c) is distinct from g -> 's3' then raise exception 'R2: no volvió a lo de antes de restaurar: % ≠ %', pg_temp.rr_editable(c), g -> 's3'; end if;
  if (pg_temp.rr_ultima(c)).restaura_revision is distinct from (g ->> 'r3')::bigint then raise exception 'R2: la marca de deshacer'; end if;
end $$;
rollback;

-- @test restaurar una revisión: R3 la última, o una cuyas posteriores sólo cambiaron el lead, no escribe
begin;
do $$
declare t jsonb := pg_temp.rr_terreno(); k uuid := (t ->> 'k')::uuid; g jsonb; c uuid; r jsonb; n int; v text;
begin
  g := pg_temp.rr_tres(t);
  c := (g ->> 'c')::uuid;
  n := pg_temp.rr_cuantas(c); v := pg_temp.rr_version(c);
  r := pg_temp.rr_corre(k, pg_temp.rr_restaura(c, (g ->> 'r3')::bigint));
  if r ? 'error' or (r -> 'sin_cambios', r -> 'repetido', r -> 'parcial') is distinct from ('true'::jsonb, 'false'::jsonb, 'false'::jsonb) then raise exception 'R3: la última: %', r; end if;
  if pg_temp.rr_cuantas(c) <> n or pg_temp.rr_version(c) <> v then raise exception 'R3: la última escribió'; end if;
  -- Después sólo cambia el lead: restaurar la 3 no tiene nada editable que escribir.
  r := pg_temp.rr_corre(k, pg_temp.rr_guarda(c, '{"visible": 13, "vista": 1, "oculto": 30}', null, null, 'tres', false, false, (t ->> 'l1')::uuid));
  if r ? 'error' or (pg_temp.rr_ultima(c)).diff is distinct from jsonb_build_object('lead_id', jsonb_build_object('de', t -> 'l2', 'a', t -> 'l1')) then
    raise exception 'R3: cambiar sólo el lead: % / %', r, (pg_temp.rr_ultima(c)).diff;
  end if;
  n := pg_temp.rr_cuantas(c); v := pg_temp.rr_version(c);
  r := pg_temp.rr_corre(k, pg_temp.rr_restaura(c, (g ->> 'r3')::bigint));
  if r ? 'error' or (r ->> 'sin_cambios')::boolean is distinct from true then raise exception 'R3: tras sólo el lead: %', r; end if;
  if pg_temp.rr_cuantas(c) <> n or pg_temp.rr_version(c) <> v or (select lead_id from public.cotizaciones where id = c) is distinct from (t ->> 'l1')::uuid then
    raise exception 'R3: tras sólo el lead escribió o tocó el lead';
  end if;
end $$;
rollback;

-- @test restaurar una revisión: R4 sin el nivel lo oculto queda byte a byte y es parcial; con el nivel vuelve
begin;
do $$
declare t jsonb := pg_temp.rr_terreno(); a uuid := (t ->> 'a')::uuid; k uuid := (t ->> 'k')::uuid; g jsonb; c uuid; r jsonb; antes public.cotizaciones;
begin
  g := pg_temp.rr_tres(t);
  c := (g ->> 'c')::uuid;
  select * into antes from public.cotizaciones where id = c;
  r := pg_temp.rr_corre(a, pg_temp.rr_restaura(c, (g ->> 'r1')::bigint));
  if r ? 'error' or (r -> 'parcial', r -> 'sin_cambios') is distinct from ('true'::jsonb, 'false'::jsonb) then raise exception 'R4: sin el nivel: %', r; end if;
  if (select (valores -> 'oculto', fuentes -> 'oculto') from public.cotizaciones where id = c) is distinct from (antes.valores -> 'oculto', antes.fuentes -> 'oculto') then
    raise exception 'R4: lo oculto cambió sin el nivel';
  end if;
  if (select (valores -> 'visible', notas, titulo, modo_tc) from public.cotizaciones where id = c) is distinct from ('11'::jsonb, 'uno'::text, 'RR mi título'::text, 'paralelo'::text) then
    raise exception 'R4: lo que edita no volvió: %', pg_temp.rr_editable(c);
  end if;
  if r::text like '%oculto%' then raise exception 'R4: la respuesta nombra lo oculto: %', r; end if;
  r := pg_temp.rr_corre(k, pg_temp.rr_restaura(c, (g ->> 'r1')::bigint));
  if r ? 'error' or (r -> 'parcial', r -> 'sin_cambios') is distinct from ('false'::jsonb, 'false'::jsonb) then raise exception 'R4: con el nivel: %', r; end if;
  if pg_temp.rr_editable(c) is distinct from g -> 's1' then raise exception 'R4: con el nivel no volvió todo: % ≠ %', pg_temp.rr_editable(c), g -> 's1'; end if;
end $$;
rollback;

-- @test restaurar una revisión: R5 un nodo que se ve y no se edita cuenta para parcial
begin;
do $$
declare t jsonb := pg_temp.rr_terreno(); a uuid := (t ->> 'a')::uuid; k uuid := (t ->> 'k')::uuid; c uuid := pg_temp.rr_cot(t); r jsonb; r1 bigint; n int;
begin
  r := pg_temp.rr_corre(k, pg_temp.rr_guarda(c, '{"visible": 11, "vista": 1, "oculto": 25}', null, null, null, false, false));
  if r ? 'error' then raise exception 'R5: el guardado 1 falló: %', r; end if;
  r1 := (pg_temp.rr_ultima(c)).id;
  r := pg_temp.rr_corre(k, pg_temp.rr_guarda(c, '{"visible": 11, "vista": 9, "oculto": 25}', null, null, null, false, false));
  if r ? 'error' then raise exception 'R5: el guardado 2 falló: %', r; end if;
  n := pg_temp.rr_cuantas(c);
  -- `a` ve «vista» y no la edita: lo único que cambió no lo puede volver.
  r := pg_temp.rr_corre(a, pg_temp.rr_restaura(c, r1));
  if r ? 'error' or (r -> 'parcial', r -> 'sin_cambios') is distinct from ('true'::jsonb, 'true'::jsonb) then raise exception 'R5: %', r; end if;
  if (select valores -> 'vista' from public.cotizaciones where id = c) is distinct from '9'::jsonb or pg_temp.rr_cuantas(c) <> n then raise exception 'R5: «vista» cambió o escribió'; end if;
end $$;
rollback;

-- @test restaurar una revisión: R6 lo que no casa es incompleta, y más de 500 atrás es demasiado_atras (500, sí)
begin;
do $$
declare t jsonb := pg_temp.rr_terreno(); k uuid := (t ->> 'k')::uuid; g jsonb; c uuid; r jsonb; d jsonb; r0 bigint; r1 bigint; i int;
begin
  g := pg_temp.rr_tres(t);
  c := (g ->> 'c')::uuid;
  -- Una revisión posterior sin `de`, una cuyo `a` no es lo que hay y una con `formula_id`: cada una, sola, la última.
  foreach d in array array['{"notas": {"a": "tres"}}', '{"notas": {"de": "dos", "a": "otra"}}', '{"valores": {"de": {"visible": 1}, "a": {"visible": 2}}}',
                           '{"formula_id": {"de": null, "a": null}}']::jsonb[] loop
    insert into public.cotizaciones_revisiones (cotizacion_id, diff) values (c, d);
    r := pg_temp.rr_corre(k, pg_temp.rr_restaura(c, (g ->> 'r1')::bigint));
    if (r ->> 'error', r ->> 'hint', r ->> 'detail') is distinct from ('22023', 'revision_no_restaurable', 'incompleta') then raise exception 'R6: con % : %', d, r; end if;
    delete from public.cotizaciones_revisiones where id = (pg_temp.rr_ultima(c)).id;
  end loop;
  -- 502 revisiones de las notas, encadenadas por el trigger: la primera tiene 501 posteriores; la segunda, 500.
  for i in 0..501 loop
    update public.cotizaciones set notas = 'n' || i where id = c;
    if i = 0 then r0 := (pg_temp.rr_ultima(c)).id; elsif i = 1 then r1 := (pg_temp.rr_ultima(c)).id; end if;
  end loop;
  r := pg_temp.rr_corre(k, pg_temp.rr_restaura(c, r0));
  if (r ->> 'error', r ->> 'hint', r ->> 'detail') is distinct from ('22023', 'revision_no_restaurable', 'demasiado_atras') then raise exception 'R6: 501 atrás: %', r; end if;
  r := pg_temp.rr_corre(k, pg_temp.rr_restaura(c, r1));
  if r ? 'error' or (select notas from public.cotizaciones where id = c) is distinct from 'n1' then raise exception 'R6: 500 atrás: %', r; end if;
end $$;
rollback;

-- @test restaurar una revisión: R7 sin permiso, inexistente o en la papelera el mismo 42501; una final, final_bloqueada; una revisión ajena, hint revision
begin;
do $$
declare t jsonb := pg_temp.rr_terreno(); k uuid := (t ->> 'k')::uuid; g jsonb; g2 jsonb; c uuid; r jsonb; e jsonb;
begin
  g := pg_temp.rr_tres(t);
  c := (g ->> 'c')::uuid;
  foreach e in array array[pg_temp.rr_corre((t ->> 'sv')::uuid, pg_temp.rr_restaura(c, (g ->> 'r1')::bigint)),
                           pg_temp.rr_corre(k, format('select public.cotizacion_restaurar_revision(%L, %L, now(), %L)', gen_random_uuid(), (g ->> 'r1')::bigint, gen_random_uuid()))] loop
    if (e ->> 'error', e ->> 'mensaje') is distinct from ('42501', 'No tienes acceso a esta cotización.') then raise exception 'R7: sin permiso o inexistente: %', e; end if;
  end loop;
  -- La revisión de otra cotización.
  g2 := pg_temp.rr_tres(t);
  r := pg_temp.rr_corre(k, pg_temp.rr_restaura(c, (g2 ->> 'r1')::bigint));
  if (r ->> 'error', r ->> 'hint') is distinct from ('22023', 'revision') then raise exception 'R7: una revisión ajena: %', r; end if;
  -- Una final, con quien la gestiona.
  update public.cotizaciones set clase = 'final' where id = c;
  r := pg_temp.rr_corre((t ->> 'fg')::uuid, pg_temp.rr_restaura(c, (g ->> 'r1')::bigint));
  if (r ->> 'error', r ->> 'hint') is distinct from ('23514', 'final_bloqueada') then raise exception 'R7: una final: %', r; end if;
  -- En la papelera: lo mismo que inexistente.
  update public.cotizaciones set clase = 'preventa', eliminado_en = now(), eliminado_por = k where id = c;
  r := pg_temp.rr_corre(k, pg_temp.rr_restaura(c, (g ->> 'r1')::bigint));
  if (r ->> 'error', r ->> 'mensaje') is distinct from ('42501', 'No tienes acceso a esta cotización.') then raise exception 'R7: en la papelera: %', r; end if;
end $$;
rollback;

-- @test restaurar una revisión: R8 la versión vieja es PT409; el mismo intento vuelve con repetido (también ya final); con otra revisión o por guardar, intento_reusado
begin;
do $$
declare t jsonb := pg_temp.rr_terreno(); k uuid := (t ->> 'k')::uuid; g jsonb; c uuid; r jsonb; i uuid := gen_random_uuid(); v text; n int;
begin
  g := pg_temp.rr_tres(t);
  c := (g ->> 'c')::uuid;
  v := pg_temp.rr_version(c);
  r := pg_temp.rr_corre(k, pg_temp.rr_restaura(c, (g ->> 'r1')::bigint, i, v));
  if r ? 'error' then raise exception 'R8: restaurar falló: %', r; end if;
  n := pg_temp.rr_cuantas(c);
  r := pg_temp.rr_corre(k, pg_temp.rr_restaura(c, (g ->> 'r1')::bigint, i, v));
  if r ? 'error' or (r -> 'repetido') is distinct from 'true'::jsonb or pg_temp.rr_cuantas(c) <> n then raise exception 'R8: el mismo intento: %', r; end if;
  if jsonb_path_query_first(r, '$.cotizacion.titulo') is distinct from '"RR mi título"'::jsonb then raise exception 'R8: el repetido no devuelve lo guardado: %', r; end if;
  r := pg_temp.rr_corre(k, pg_temp.rr_restaura(c, (g ->> 'r2')::bigint, i, v));
  if (r ->> 'error', r ->> 'detail') is distinct from ('22023', 'intento_reusado') then raise exception 'R8: el intento con otra revisión: %', r; end if;
  r := pg_temp.rr_corre(k, pg_temp.rr_guarda(c, '{"visible": 11, "vista": 1, "oculto": 25}', 'paralelo', 'RR mi título', 'uno', true, true, null, null, i));
  if (r ->> 'error', r ->> 'detail') is distinct from ('22023', 'intento_reusado') then raise exception 'R8: el intento de restaurar, por guardar: %', r; end if;
  -- La versión de antes de restaurar, con otro intento: el conflicto.
  r := pg_temp.rr_corre(k, pg_temp.rr_restaura(c, (g ->> 'r2')::bigint, gen_random_uuid(), v));
  if r ->> 'error' is distinct from 'PT409' or pg_temp.rr_cuantas(c) <> n then raise exception 'R8: la versión vieja: %', r; end if;
  -- El intento va antes que la clase (como guardar): el reintento de una restauración ya hecha devuelve lo guardado aunque después la marcaran final.
  i := gen_random_uuid();
  v := pg_temp.rr_version(c);
  r := pg_temp.rr_corre((t ->> 'fg')::uuid, pg_temp.rr_restaura(c, (g ->> 'r2')::bigint, i, v));
  if r ? 'error' then raise exception 'R8: restaurar, quien gestiona finales: %', r; end if;
  update public.cotizaciones set clase = 'final' where id = c;
  r := pg_temp.rr_corre((t ->> 'fg')::uuid, pg_temp.rr_restaura(c, (g ->> 'r2')::bigint, i, v));
  if r ? 'error' or (r -> 'repetido') is distinct from 'true'::jsonb then raise exception 'R8: el reintento tras marcarla final: %', r; end if;
end $$;
rollback;

-- @test restaurar una revisión: R9 cotizacion_revisiones dice cuál restauró, con su fecha, y nulo en las demás
begin;
do $$
declare t jsonb := pg_temp.rr_terreno(); k uuid := (t ->> 'k')::uuid; g jsonb; c uuid; r jsonb;
begin
  g := pg_temp.rr_tres(t);
  c := (g ->> 'c')::uuid;
  r := pg_temp.rr_corre(k, pg_temp.rr_restaura(c, (g ->> 'r1')::bigint));
  if r ? 'error' then raise exception 'R9: restaurar falló: %', r; end if;
  r := pg_temp.rr_corre((t ->> 'a')::uuid, format('select public.cotizacion_revisiones(%L)', c));
  if r -> 'revisiones' -> 0 -> 'restaura' is distinct from
     (select jsonb_build_object('id', x.id, 'creado_en', x.creado_en) from public.cotizaciones_revisiones x where x.id = (g ->> 'r1')::bigint) then
    raise exception 'R9: la que restauró: %', r -> 'revisiones' -> 0;
  end if;
  if exists (select 1 from jsonb_array_elements(r -> 'revisiones') e where e ->> 'id' <> (r -> 'revisiones' -> 0 ->> 'id') and e -> 'restaura' is distinct from 'null'::jsonb) then
    raise exception 'R9: las demás debían traer restaura nulo: %', r;
  end if;
end $$;
rollback;

-- @test restaurar una revisión: R10 en una hermana restaura sólo esa, con su etiqueta una sola vez en el título manual
begin;
do $$
declare t jsonb := pg_temp.rr_terreno(); k uuid := (t ->> 'k')::uuid; o uuid := (t ->> 'o')::uuid; v uuid := (t ->> 'v')::uuid; f uuid; c1 uuid; c2 uuid; r jsonb; r1 bigint;
  v_def jsonb := jsonb_build_object('nodos', jsonb_build_array(
    jsonb_build_object('id', 'tc', 'tipo', 'tipo_cambio', 'clave', 'oficial', 'etiqueta', 'TC', 'formato', 'raw'),
    jsonb_build_object('id', 'contenedor', 'tipo', 'opcion', 'etiqueta', 'Contenedor', 'en_par', true,
                       'opciones', jsonb_build_array(jsonb_build_object('clave', 'c20', 'etiqueta', '20 pies'), jsonb_build_object('clave', 'c40', 'etiqueta', '40 pies'))),
    jsonb_build_object('id', 'precio', 'tipo', 'input', 'etiqueta', 'Precio', 'bucket', 'origen'),
    jsonb_build_object('id', 'total', 'tipo', 'calculo', 'op', 'suma', 'de', jsonb_build_array('precio'), 'etiqueta', 'Total', 'salida', 'total', 'bucket', 'origen')),
    'buckets', jsonb_build_object('origen', 'tc'));
  v_vis jsonb := '{"tc": {"ver": "todos", "editar": "todos"}, "contenedor": {"ver": "todos", "editar": "todos"}, "precio": {"ver": "todos", "editar": "todos"}, "total": {"ver": "todos", "editar": null}}';
  v_ent jsonb; v_res jsonb; op text; etiqueta text;
  v_ids uuid[] := array[gen_random_uuid(), gen_random_uuid()];
begin
  -- La versión 2 del origen, en par; las dos hermanas escritas directo, una por opción.
  update public.formulas set estado = 'archivada' where id = (t ->> 'f')::uuid;
  insert into public.formulas (origen_id, version, estado, definicion, params, diseno, visibilidad, publicado_en)
  values (o, 2, 'publicada', v_def, '{}', '{"cabecera": {"modos": []}}', v_vis, now() - interval '9 days') returning id into f;
  foreach op in array array['c20', 'c40'] loop
    etiqueta := case op when 'c20' then '20 pies' else '40 pies' end;
    v_ent := jsonb_build_object('inputs', '{"precio": 100}'::jsonb, 'variante', op, 'banderas', '{}'::jsonb, 'overrides', '{}'::jsonb, 'tablas', '{}'::jsonb, 'vehiculo', '{}'::jsonb,
                                'tipos_cambio', jsonb_build_object('oficial', (select x.valor from public.tipos_cambio x where x.clave = 'oficial')));
    v_res := public.evaluar_formula(v_def, '{}', v_ent, null);
    insert into public.cotizaciones (id, origen_id, lead_id, vehiculo_id, creado_por, formula_id, valores, fuentes, tipos_cambio, totales, total_base, titulo, titulo_manual, hermana_id)
    values (v_ids[case op when 'c20' then 1 else 2 end], o, (t ->> 'l1')::uuid, v, k, f, v_res -> 'valores', coalesce(v_res -> 'fuentes', '{}'), v_ent -> 'tipos_cambio',
            v_res -> 'totales', (v_res #>> '{totales,usd}')::numeric, 'RR Corolla · ' || etiqueta, false, v_ids[case op when 'c20' then 2 else 1 end]);
  end loop;
  c1 := v_ids[1]; c2 := v_ids[2];
  r := pg_temp.rr_corre(k, format('select public.cotizacion_guardar_en_par(%L::uuid[], %L::uuid[], %L::timestamptz[], %L::jsonb, null, %L, array[null, null]::text[], %L, false, true)',
                                  v_ids, array[gen_random_uuid(), gen_random_uuid()], array[pg_temp.rr_version(c1), pg_temp.rr_version(c2)],
                                  '[{"inputs": {"precio": 110}}, {"inputs": {"precio": 110}}]', 'RR par', v));
  if r ? 'error' then raise exception 'R10: el primer guardado en par falló: %', r; end if;
  r1 := (pg_temp.rr_ultima(c1)).id;
  r := pg_temp.rr_corre(k, format('select public.cotizacion_guardar_en_par(%L::uuid[], %L::uuid[], %L::timestamptz[], %L::jsonb, null, %L, array[null, null]::text[], %L, false, true)',
                                  v_ids, array[gen_random_uuid(), gen_random_uuid()], array[pg_temp.rr_version(c1), pg_temp.rr_version(c2)],
                                  '[{"inputs": {"precio": 120}}, {"inputs": {"precio": 120}}]', 'RR otro', v));
  if r ? 'error' then raise exception 'R10: el segundo guardado en par falló: %', r; end if;
  r := pg_temp.rr_corre(k, pg_temp.rr_restaura(c1, r1));
  if r ? 'error' then raise exception 'R10: restaurar una hermana falló: %', r; end if;
  if (select (titulo, titulo_manual, valores -> 'precio', valores ->> 'contenedor') from public.cotizaciones where id = c1) is distinct from ('RR par · 20 pies'::text, true, '110'::jsonb, 'c20'::text) then
    raise exception 'R10: la hermana restaurada: %', pg_temp.rr_editable(c1);
  end if;
  if (select (titulo, valores -> 'precio') from public.cotizaciones where id = c2) is distinct from ('RR otro · 40 pies'::text, '120'::jsonb) then
    raise exception 'R10: la otra cambió: %', pg_temp.rr_editable(c2);
  end if;
end $$;
rollback;

-- @test restaurar una revisión: R11 la forma — definer con search_path vacío, authenticated sí y anon y PUBLIC no, el ayudante de nadie y la marca legible como id y creado_en
begin;
do $$
declare p record;
begin
  select x.oid, x.prosecdef, x.proconfig into p from pg_proc x where x.oid = 'public.cotizacion_restaurar_revision(uuid, bigint, timestamptz, uuid)'::regprocedure;
  if not p.prosecdef or not coalesce(p.proconfig @> array['search_path=""'], false) then raise exception 'R11: restaurar: % / %', p.prosecdef, p.proconfig; end if;
  if not has_function_privilege('authenticated', p.oid, 'execute') or has_function_privilege('anon', p.oid, 'execute')
     or exists (select 1 from aclexplode((select proacl from pg_proc where oid = p.oid)) a where a.grantee = 0) then
    raise exception 'R11: los privilegios de restaurar';
  end if;
  select x.oid, x.prosecdef, x.proconfig into p from pg_proc x where x.oid = 'public._cotizacion_estado_en_revision(uuid, bigint, jsonb)'::regprocedure;
  if p.prosecdef or not coalesce(p.proconfig @> array['search_path=""'], false) then raise exception 'R11: el ayudante: % / %', p.prosecdef, p.proconfig; end if;
  if has_function_privilege('authenticated', p.oid, 'execute') or has_function_privilege('anon', p.oid, 'execute')
     or exists (select 1 from aclexplode((select proacl from pg_proc where oid = p.oid)) a where a.grantee = 0) then
    raise exception 'R11: el ayudante no es de nadie';
  end if;
  if array_length(array(select x.oid from pg_proc x where x.pronamespace = 'public'::regnamespace and x.proname in ('cotizacion_restaurar_revision', '_cotizacion_estado_en_revision')), 1) <> 2 then
    raise exception 'R11: una sola firma de cada una';
  end if;
  -- La marca es un id de la misma cotización, como `id` y `creado_en`: la lee authenticated (la fila la filtra la RLS), anon no, y nadie la escribe.
  if not has_column_privilege('authenticated', 'public.cotizaciones_revisiones', 'restaura_revision', 'select')
     or has_column_privilege('anon', 'public.cotizaciones_revisiones', 'restaura_revision', 'select')
     or has_column_privilege('authenticated', 'public.cotizaciones_revisiones', 'restaura_revision', 'update') then
    raise exception 'R11: los privilegios de restaura_revision';
  end if;
end $$;
rollback;

-- @test restaurar una revisión: R12 cotizacion_restaurar_efectos anuncia lo que restaurar escribe, recortado a lo que quien mira edita, y no escribe
begin;
do $$
declare t jsonb := pg_temp.rr_terreno(); a uuid := (t ->> 'a')::uuid; k uuid := (t ->> 'k')::uuid; sv uuid := (t ->> 'sv')::uuid; g jsonb; c uuid; e jsonb; n int; v text;
  q constant text := 'select public.cotizacion_restaurar_efectos(%L, %L)';
begin
  g := pg_temp.rr_tres(t);
  c := (g ->> 'c')::uuid;
  n := pg_temp.rr_cuantas(c);
  v := pg_temp.rr_version(c);
  e := pg_temp.rr_corre(k, format(q, c, (g ->> 'r1')::bigint));
  if e ? 'error' then raise exception 'R12: los efectos fallaron: %', e; end if;
  if e -> 'cambios' is distinct from '[{"nodo": "visible", "etiqueta": "Visible", "parte": "inputs", "de": 13, "a": 11, "formato": "usd", "decimales": null},
                                      {"nodo": "oculto", "etiqueta": "Oculto", "parte": "inputs", "de": 30, "a": 25, "formato": "usd", "decimales": null}]'::jsonb then
    raise exception 'R12: los cambios: %', e -> 'cambios';
  end if;
  if (e -> 'titulo', e -> 'notas', e -> 'modo', e -> 'ver_total_bs', e -> 'parcial', e -> 'variante') is distinct from
     ('{"de": "RR Hilux", "a": "RR mi título"}'::jsonb, 'true'::jsonb, '{"de": null, "a": "Paralelo"}'::jsonb, 'true'::jsonb, 'false'::jsonb, 'null'::jsonb) then
    raise exception 'R12: lo demás: %', e;
  end if;
  if (e ->> 'ultima')::bigint <> (g ->> 'r3')::bigint or (e ->> 'actualizado_en')::timestamptz is distinct from v::timestamptz then raise exception 'R12: ultima o la versión: %', e; end if;
  -- La de título automático: guardar lo arma con el vehículo de hoy, así que el título no cambia aunque aquella lo tuviera del otro.
  e := pg_temp.rr_corre(k, format(q, c, (g ->> 'r2')::bigint));
  if e -> 'titulo' is distinct from 'null'::jsonb then raise exception 'R12: el título automático: %', e; end if;
  -- Sin el nivel: sólo lo que edita, nada de lo oculto, y es parcial.
  e := pg_temp.rr_corre(a, format(q, c, (g ->> 'r1')::bigint));
  if (select jsonb_agg(x -> 'nodo') from jsonb_array_elements(e -> 'cambios') x) is distinct from '["visible"]'::jsonb or e -> 'parcial' is distinct from 'true'::jsonb then
    raise exception 'R12: sin el nivel: %', e;
  end if;
  if exists (select 1 from jsonb_path_query(e - 'actualizado_en' - 'ultima' - 'creada_en', 'strict $.**') x where x in ('"oculto"'::jsonb, '"Oculto"'::jsonb, '25'::jsonb, '30'::jsonb)) then
    raise exception 'R12: asoma lo oculto: %', e;
  end if;
  if pg_temp.rr_cuantas(c) <> n or pg_temp.rr_version(c) <> v then raise exception 'R12: los efectos escribieron'; end if;
  -- Sin permiso de guardar, como inexistente; una revisión ajena, hint revision; una final, final_bloqueada.
  e := pg_temp.rr_corre(sv, format(q, c, (g ->> 'r1')::bigint));
  if e ->> 'error' <> '42501' then raise exception 'R12: quien sólo ve: %', e; end if;
  e := pg_temp.rr_corre(k, format(q, pg_temp.rr_cot(t), (g ->> 'r1')::bigint));
  if (e ->> 'error', e ->> 'hint') is distinct from ('22023', 'revision') then raise exception 'R12: la revisión de otra: %', e; end if;
  update public.cotizaciones set clase = 'final' where id = c;
  e := pg_temp.rr_corre(k, format(q, c, (g ->> 'r1')::bigint));
  if e ->> 'error' not in ('23514', '42501') then raise exception 'R12: una final: %', e; end if;
  if has_function_privilege('anon', 'public.cotizacion_restaurar_efectos(uuid, bigint)', 'execute') then raise exception 'R12: anon la ejecuta'; end if;
end $$;
rollback;
