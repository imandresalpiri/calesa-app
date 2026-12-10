-- Poner o cambiar el lead de una preventa guardada (T877): `cotizacion_guardar(…, p_lead)` lo pone o lo cambia (nulo = no lo toca; quitar no existe), sólo en una
-- preventa y, en una hermana, sólo con `cotizacion_guardar_en_par(…, p_lead)`; la revisión deja `diff.lead_id` y `cotizacion_revisiones()` nombra esos leads según
-- quien lee. No depende de otro archivo (`SOLO=areas/cotizaciones/lead-de-una-guardada.sql`); cada bloque abre su transacción y la revierte.
--
-- Qué asegura:
--   L1. Poner un lead en una preventa sin lead: la revisión dice sólo `lead_id {de: null, a}`; valores, totales y los leads (cartera, clase) quedan iguales.
--   L2. Cambiar el lead; `p_lead` nulo no lo toca y uno igual al actual no escribe.
--   L3. En una final (bloqueada: glosario «Final bloqueada»), uno distinto y uno igual dan 23514 `final_bloqueada` y nada cambia.
--   L4. Un lead que quien guarda no ve y uno en la papelera: 22023 `hint lead`, y la versión no se mueve.
--   L5. La copia de la aprobada (`cotizaciones_aprobadas.lead_id`) pasa al nuevo al confirmar.
--   L6. Una hermana sola: `lead_de_la_hermana`; en par cambia el de las dos y el invariante de las hermanas pasa.
--   L7. `cotizacion_revisiones().leads` nombra lo que quien lee ve: los dos, sólo el nuevo, nunca uno en la papelera.
--   L8. Sin `cotizaciones.editar`, 42501; el intento repetido vuelve con `repetido` y el mismo intento con otro lead da `intento_reusado`.
--   L9. La definición: los leads `for key share` antes que los vehículos y que la cotización, en guardar y en guardar en par; una sola firma de cada una.

create temp sequence ld_telefono;

-- La primera cuenta nace dueña (con todo): si la base no tiene una, se crea antes que las personas de la prueba.
create or replace function pg_temp.ld_duena() returns void language plpgsql as $f$
declare v uuid;
begin
  if not exists (select 1 from public.usuarios_roles ur join public.roles r on r.id = ur.rol_id where r.clave = 'dueno') then
    v := gen_random_uuid();
    insert into auth.users (id, email, raw_app_meta_data) values (v, v || '@ejemplo.com', '{"invitado": true}');
  end if;
end $f$;

-- Una persona con un rol propio: las claves con alcance «todos» y las de `p_propios` con «propios».
create or replace function pg_temp.ld_persona(p_claves text[], p_propios text[] default '{}') returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid(); v_rol uuid; c text;
begin
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  insert into public.roles (clave, nombre) values ('ld_' || substr(replace(v_id::text, '-', ''), 1, 12), 'LG ' || substr(v_id::text, 1, 12)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (v_id, v_rol, true);
  foreach c in array p_claves loop
    insert into public.roles_permisos (rol_id, permiso_clave, alcance) values (v_rol, c, 'todos');
  end loop;
  foreach c in array p_propios loop
    insert into public.roles_permisos (rol_id, permiso_clave, alcance) values (v_rol, c, 'propios');
  end loop;
  return v_id;
end $f$;

-- Corre un SQL como esa persona (authenticated) y devuelve su resultado, o {error, mensaje, detail, hint} si falla.
create or replace function pg_temp.ld_corre(p_quien uuid, p_sql text) returns jsonb language plpgsql as $f$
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

create or replace function pg_temp.ld_lead(p_nombre text, p_creado_por uuid) returns uuid language plpgsql as $f$
declare l uuid;
begin
  insert into public.leads (nombre, telefono_principal, creado_por, origen_lead_id, atributos)
  values (p_nombre, '7276' || lpad(nextval('pg_temp.ld_telefono')::text, 4, '0'), p_creado_por, (select id from public.origenes_lead where clave = 'web'), '{}') returning id into l;
  return l;
end $f$;

-- El terreno: un origen con una fórmula que suma lo tipeado («visible»), un vehículo, quien cotiza (ver, crear, editar, leads y vehículos) y dos leads suyos.
create or replace function pg_temp.ld_terreno() returns jsonb language plpgsql as $f$
declare o uuid; f uuid; v uuid; a uuid; l1 uuid; l2 uuid;
  v_def jsonb := jsonb_build_object('nodos', jsonb_build_array(
    jsonb_build_object('id', 'tc', 'tipo', 'tipo_cambio', 'clave', 'oficial', 'etiqueta', 'TC', 'formato', 'raw'),
    jsonb_build_object('id', 'visible', 'tipo', 'input', 'etiqueta', 'Visible', 'bucket', 'origen'),
    jsonb_build_object('id', 'total', 'tipo', 'calculo', 'op', 'suma', 'de', jsonb_build_array('visible'), 'etiqueta', 'Total', 'salida', 'total', 'bucket', 'origen')),
    'buckets', jsonb_build_object('origen', 'tc'));
  v_vis jsonb := jsonb_build_object('tc', jsonb_build_object('ver', 'todos', 'editar', 'todos'), 'visible', jsonb_build_object('ver', 'todos', 'editar', 'todos'),
                                    'total', jsonb_build_object('ver', 'todos', 'editar', null));
begin
  perform pg_temp.ld_duena();
  insert into public.origenes (clave, nombre) values ('ld_' || substr(gen_random_uuid()::text, 1, 8), 'LG origen ' || substr(gen_random_uuid()::text, 1, 8)) returning id into o;
  insert into public.formulas (origen_id, version, estado, definicion, params, diseno, visibilidad, publicado_en)
  values (o, 1, 'publicada', v_def, '{}', '{}', v_vis, now() - interval '10 days') returning id into f;
  insert into public.vehiculos (origen_id, titulo, marca) values (o, 'LG Corolla', 'toyota') returning id into v;
  a := pg_temp.ld_persona(array['cotizaciones.ver', 'cotizaciones.crear', 'cotizaciones.editar', 'leads.ver', 'vehiculos.ver']);
  l1 := pg_temp.ld_lead('LG Ana Lead', a);
  l2 := pg_temp.ld_lead('LG Beto Lead', a);
  return jsonb_build_object('o', o, 'f', f, 'def', v_def, 'v', v, 'a', a, 'l1', l1, 'l2', l2);
end $f$;

-- Una preventa con «visible» en 10, escrita directo (lo que guardaría crear), con ese lead (o ninguno) y, opcional, una hermana.
create or replace function pg_temp.ld_cot(t jsonb, p_lead uuid, p_hermana uuid default null) returns uuid language plpgsql as $f$
declare c uuid; v_res jsonb;
  v_ent jsonb := '{"inputs": {"visible": 10}, "banderas": {}, "overrides": {}, "tablas": {}, "vehiculo": {}}'::jsonb
                 || jsonb_build_object('tipos_cambio', jsonb_build_object('oficial', (select x.valor from public.tipos_cambio x where x.clave = 'oficial')));
begin
  v_res := public.evaluar_formula(t -> 'def', '{}', v_ent, null);
  insert into public.cotizaciones (origen_id, lead_id, vehiculo_id, creado_por, formula_id, valores, fuentes, tipos_cambio, totales, total_base, titulo, titulo_manual, hermana_id)
  values ((t ->> 'o')::uuid, p_lead, (t ->> 'v')::uuid, (t ->> 'a')::uuid, (t ->> 'f')::uuid, v_res -> 'valores', coalesce(v_res -> 'fuentes', '{}'), v_ent -> 'tipos_cambio', v_res -> 'totales',
          (v_res #>> '{totales,usd}')::numeric, 'LG Corolla', false, p_hermana)
  returning id into c;
  return c;
end $f$;

create or replace function pg_temp.ld_version(p_c uuid) returns text language sql as $f$
  select to_char(c.actualizado_en at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') from public.cotizaciones c where c.id = p_c
$f$;

-- Una llamada a `cotizacion_guardar` con «visible» en p_visible, el título automático, su vehículo y ese lead (nulo = no lo toca); la versión de hoy si no llega otra.
create or replace function pg_temp.ld_guarda(p_c uuid, p_lead uuid, p_visible numeric default 10, p_intento uuid default null, p_version text default null) returns text language sql as $f$
  select format('select public.cotizacion_guardar(%L, %L, %L::timestamptz, %L::jsonb, null, null, null, %L, false, null, %L)',
                p_c, coalesce(p_intento, gen_random_uuid()), coalesce(p_version, pg_temp.ld_version(p_c)), jsonb_build_object('inputs', jsonb_build_object('visible', p_visible)),
                (select c.vehiculo_id from public.cotizaciones c where c.id = p_c), p_lead)
$f$;

create or replace function pg_temp.ld_ultima(p_c uuid) returns public.cotizaciones_revisiones language sql as $f$
  select * from public.cotizaciones_revisiones r where r.cotizacion_id = p_c order by r.id desc limit 1
$f$;

-- Lo que no tiene que cambiar de un lead al cambiar el de una cotización: su cartera, si es cliente y su versión.
create or replace function pg_temp.ld_lead_foto(p_l uuid) returns jsonb language sql as $f$
  select jsonb_build_object('cartera', l.cartera, 'cliente_desde', l.cliente_desde, 'actualizado_en', l.actualizado_en, 'eliminado_en', l.eliminado_en) from public.leads l where l.id = p_l
$f$;

-- @test lead de una guardada: L1 poner un lead en una preventa sin lead deja la revisión lead_id {de: null, a} y nada más cambia
begin;
do $$
declare t jsonb := pg_temp.ld_terreno(); a uuid := (t ->> 'a')::uuid; l1 uuid := (t ->> 'l1')::uuid; c uuid; r jsonb; rev public.cotizaciones_revisiones;
  antes jsonb; f1 jsonb;
begin
  c := pg_temp.ld_cot(t, null);
  f1 := pg_temp.ld_lead_foto(l1);
  select jsonb_build_object('valores', valores, 'fuentes', fuentes, 'totales', totales, 'total_base', total_base, 'clase', clase) into antes from public.cotizaciones where id = c;
  r := pg_temp.ld_corre(a, pg_temp.ld_guarda(c, l1));
  if r ? 'error' then raise exception 'L1: poner el lead falló: %', r; end if;
  if jsonb_path_query_first(r, '$.cotizacion.lead_id') is distinct from to_jsonb(l1) or (r ->> 'repetido')::boolean then
    raise exception 'L1: la respuesta debía traer el lead nuevo y repetido falso: %', r;
  end if;
  if (select lead_id from public.cotizaciones where id = c) is distinct from l1 then raise exception 'L1: la fila no quedó con el lead'; end if;
  rev := pg_temp.ld_ultima(c);
  if rev.diff is distinct from jsonb_build_object('lead_id', jsonb_build_object('de', null, 'a', l1)) then
    raise exception 'L1: la revisión debía decir sólo el lead puesto: %', rev.diff;
  end if;
  if (select jsonb_build_object('valores', valores, 'fuentes', fuentes, 'totales', totales, 'total_base', total_base, 'clase', clase) from public.cotizaciones where id = c) is distinct from antes then
    raise exception 'L1: cambió algo más que el lead';
  end if;
  if pg_temp.ld_lead_foto(l1) is distinct from f1 then raise exception 'L1: el lead cambió: % → %', f1, pg_temp.ld_lead_foto(l1); end if;
end $$;
rollback;

-- @test lead de una guardada: L2 cambiar el lead; p_lead nulo no lo toca y uno igual al actual no escribe
begin;
do $$
declare t jsonb := pg_temp.ld_terreno(); a uuid := (t ->> 'a')::uuid; l1 uuid := (t ->> 'l1')::uuid; l2 uuid := (t ->> 'l2')::uuid; c uuid; r jsonb; rev public.cotizaciones_revisiones;
  v_version timestamptz; v_ultima bigint; f1 jsonb; f2 jsonb;
begin
  c := pg_temp.ld_cot(t, l1);
  f1 := pg_temp.ld_lead_foto(l1); f2 := pg_temp.ld_lead_foto(l2);
  r := pg_temp.ld_corre(a, pg_temp.ld_guarda(c, l2));
  if r ? 'error' then raise exception 'L2: cambiar el lead falló: %', r; end if;
  rev := pg_temp.ld_ultima(c);
  if rev.diff is distinct from jsonb_build_object('lead_id', jsonb_build_object('de', l1, 'a', l2)) then raise exception 'L2: la revisión del cambio: %', rev.diff; end if;
  if pg_temp.ld_lead_foto(l1) is distinct from f1 or pg_temp.ld_lead_foto(l2) is distinct from f2 then raise exception 'L2: un lead cambió'; end if;
  -- Nulo no lo toca: cambia lo tipeado y el lead queda.
  r := pg_temp.ld_corre(a, pg_temp.ld_guarda(c, null, 12));
  if r ? 'error' or (select lead_id from public.cotizaciones where id = c) is distinct from l2 then raise exception 'L2: con p_lead nulo el lead debía quedar: %', r; end if;
  if (pg_temp.ld_ultima(c)).diff ? 'lead_id' then raise exception 'L2: con p_lead nulo la revisión nombra el lead: %', (pg_temp.ld_ultima(c)).diff; end if;
  -- Igual al actual y nada más: no escribe (ni versión ni revisión).
  select actualizado_en into v_version from public.cotizaciones where id = c;
  v_ultima := (pg_temp.ld_ultima(c)).id;
  r := pg_temp.ld_corre(a, pg_temp.ld_guarda(c, l2, 12));
  if r ? 'error' or (r ->> 'repetido')::boolean then raise exception 'L2: el mismo lead falló: %', r; end if;
  if (select actualizado_en from public.cotizaciones where id = c) is distinct from v_version or (pg_temp.ld_ultima(c)).id is distinct from v_ultima then
    raise exception 'L2: el mismo lead escribió';
  end if;
end $$;
rollback;

-- @test lead de una guardada: L3 una final no cambia de lead ni guarda con el mismo (23514 final_bloqueada)
begin;
do $$
declare t jsonb := pg_temp.ld_terreno(); l1 uuid := (t ->> 'l1')::uuid; l2 uuid := (t ->> 'l2')::uuid; c uuid; r jsonb;
  fg uuid := pg_temp.ld_persona(array['cotizaciones.ver', 'cotizaciones.crear', 'cotizaciones.editar', 'cotizaciones.final.gestionar', 'leads.ver', 'vehiculos.ver']);
begin
  c := pg_temp.ld_cot(t, l1);
  update public.cotizaciones set clase = 'final' where id = c;
  r := pg_temp.ld_corre(fg, pg_temp.ld_guarda(c, l2));
  if r ->> 'error' is distinct from '23514' or r ->> 'hint' is distinct from 'final_bloqueada' then raise exception 'L3: otro lead en una final: %', r; end if;
  if (select lead_id from public.cotizaciones where id = c) is distinct from l1 then raise exception 'L3: la final cambió de lead'; end if;
  r := pg_temp.ld_corre(fg, pg_temp.ld_guarda(c, l1, 11));
  if r ->> 'error' is distinct from '23514' or r ->> 'hint' is distinct from 'final_bloqueada' then raise exception 'L3: una final con su mismo lead: %', r; end if;
  if (select (valores ->> 'visible')::numeric from public.cotizaciones where id = c) is not distinct from 11 then raise exception 'L3: la final guardó lo tipeado'; end if;
end $$;
rollback;

-- @test lead de una guardada: L4 un lead que no se ve o en la papelera da 22023 hint lead y la versión no se mueve
begin;
do $$
declare t jsonb := pg_temp.ld_terreno(); a uuid := (t ->> 'a')::uuid; l1 uuid := (t ->> 'l1')::uuid; l2 uuid := (t ->> 'l2')::uuid; c uuid; r jsonb; v_version timestamptz;
  -- Ve y edita todas las cotizaciones, pero de los leads sólo los suyos (ninguno de estos).
  p uuid := pg_temp.ld_persona(array['cotizaciones.ver', 'cotizaciones.crear', 'cotizaciones.editar', 'vehiculos.ver'], array['leads.ver']);
begin
  c := pg_temp.ld_cot(t, l1);
  select actualizado_en into v_version from public.cotizaciones where id = c;
  r := pg_temp.ld_corre(p, pg_temp.ld_guarda(c, l2));
  if r ->> 'error' is distinct from '22023' or r ->> 'hint' is distinct from 'lead' or r ->> 'detail' is not null then raise exception 'L4: un lead que no ve: %', r; end if;
  -- Su lead actual no se mira si no lo cambia: guarda igual.
  r := pg_temp.ld_corre(p, pg_temp.ld_guarda(c, null, 11));
  if r ? 'error' then raise exception 'L4: sin tocar el lead debía guardar: %', r; end if;
  select actualizado_en into v_version from public.cotizaciones where id = c;
  update public.leads set eliminado_en = now() where id = l2;
  r := pg_temp.ld_corre(a, pg_temp.ld_guarda(c, l2, 11));
  if r ->> 'error' is distinct from '22023' or r ->> 'hint' is distinct from 'lead' then raise exception 'L4: un lead en la papelera: %', r; end if;
  if (select actualizado_en from public.cotizaciones where id = c) is distinct from v_version or (select lead_id from public.cotizaciones where id = c) is distinct from l1 then
    raise exception 'L4: un rechazo movió la versión o el lead';
  end if;
end $$;
rollback;

-- @test lead de una guardada: L5 la copia de la aprobada pasa al lead nuevo al confirmar
begin;
do $$
declare t jsonb := pg_temp.ld_terreno(); a uuid := (t ->> 'a')::uuid; l1 uuid := (t ->> 'l1')::uuid; l2 uuid := (t ->> 'l2')::uuid; c uuid; r jsonb;
begin
  c := pg_temp.ld_cot(t, l1);
  set constraints public.trg_cotizaciones_aprobadas_al_confirmar immediate;
  set constraints public.trg_cotizaciones_aprobadas_al_confirmar deferred;
  if (select x.lead_id from public.cotizaciones_aprobadas x where x.cotizacion_id = c) is distinct from l1 then raise exception 'L5: la aprobada debía nacer con el lead 1'; end if;
  r := pg_temp.ld_corre(a, pg_temp.ld_guarda(c, l2));
  if r ? 'error' then raise exception 'L5: cambiar el lead falló: %', r; end if;
  set constraints public.trg_cotizaciones_aprobadas_al_confirmar immediate;
  set constraints public.trg_cotizaciones_aprobadas_al_confirmar deferred;
  if (select x.lead_id from public.cotizaciones_aprobadas x where x.cotizacion_id = c) is distinct from l2 then
    raise exception 'L5: la copia de la aprobada no pasó al lead nuevo: %', (select x.lead_id from public.cotizaciones_aprobadas x where x.cotizacion_id = c);
  end if;
end $$;
rollback;

-- @test lead de una guardada: L6 el lead de una hermana se cambia sólo en par, y en par cambia el de las dos
begin;
do $$
declare t jsonb := pg_temp.ld_terreno(); a uuid := (t ->> 'a')::uuid; l1 uuid := (t ->> 'l1')::uuid; l2 uuid := (t ->> 'l2')::uuid; c1 uuid; c2 uuid; r jsonb;
begin
  c1 := pg_temp.ld_cot(t, l1);
  c2 := pg_temp.ld_cot(t, l1, c1);
  update public.cotizaciones set hermana_id = c2 where id = c1;
  set constraints public.trg_cotizaciones_hermanas immediate;
  set constraints public.trg_cotizaciones_hermanas deferred;
  r := pg_temp.ld_corre(a, pg_temp.ld_guarda(c1, l2));
  if r ->> 'error' is distinct from '22023' or r ->> 'detail' is distinct from 'lead_de_la_hermana' or r ->> 'hint' is distinct from 'lead' then
    raise exception 'L6: el lead de una hermana sola: %', r;
  end if;
  r := pg_temp.ld_corre(a, format('select public.cotizacion_guardar_en_par(%L::uuid[], %L::uuid[], %L::timestamptz[], %L::jsonb, null, null, %L::text[], %L, false, null, %L)',
                                  array[c1, c2], array[gen_random_uuid(), gen_random_uuid()], array[pg_temp.ld_version(c1), pg_temp.ld_version(c2)],
                                  '[{"inputs": {"visible": 10}}, {"inputs": {"visible": 10}}]', array[null, null]::text[], (t ->> 'v')::uuid, l2));
  if r ? 'error' then raise exception 'L6: cambiar el lead en par falló: %', r; end if;
  if exists (select 1 from public.cotizaciones where id in (c1, c2) and lead_id is distinct from l2) then raise exception 'L6: en par no cambió el de las dos'; end if;
  if (pg_temp.ld_ultima(c1)).diff -> 'lead_id' is distinct from jsonb_build_object('de', l1, 'a', l2)
     or (pg_temp.ld_ultima(c2)).diff -> 'lead_id' is distinct from jsonb_build_object('de', l1, 'a', l2) then
    raise exception 'L6: cada hermana debía dejar su revisión del lead';
  end if;
  -- El invariante (mismo lead) al confirmar.
  set constraints public.trg_cotizaciones_hermanas immediate;
end $$;
rollback;

-- @test lead de una guardada: L7 cotizacion_revisiones nombra los leads del diff que quien lee ve, nunca uno en la papelera
begin;
do $$
declare t jsonb := pg_temp.ld_terreno(); a uuid := (t ->> 'a')::uuid; l1 uuid := (t ->> 'l1')::uuid; l2 uuid := (t ->> 'l2')::uuid; c uuid; r jsonb;
  -- Ve todas las cotizaciones y, de los leads, los de su cartera: sólo el 2.
  p uuid := pg_temp.ld_persona(array['cotizaciones.ver'], array['leads.ver']);
begin
  c := pg_temp.ld_cot(t, l1);
  insert into public.leads_asesores (lead_id, usuario_id, tipo_acceso, lead_creado_en, lead_reciente_en) values (l2, p, 'compartido', now(), now());
  r := pg_temp.ld_corre(a, format('select public.cotizacion_revisiones(%L)', c));
  if r -> 'leads' is distinct from '{}'::jsonb then raise exception 'L7: sin cambios de lead, leads vacío: %', r; end if;
  r := pg_temp.ld_corre(a, pg_temp.ld_guarda(c, l2));
  if r ? 'error' then raise exception 'L7: cambiar el lead falló: %', r; end if;
  -- Quien ve los dos.
  r := pg_temp.ld_corre(a, format('select public.cotizacion_revisiones(%L)', c));
  if r -> 'leads' is distinct from jsonb_build_object(l1, 'LG Ana Lead', l2, 'LG Beto Lead') then raise exception 'L7: quien ve los dos: %', r -> 'leads'; end if;
  if jsonb_path_query_first(r, '$.revisiones[0].diff.lead_id') is distinct from jsonb_build_object('de', l1, 'a', l2) then
    raise exception 'L7: el diff del lead debía viajar con los ids: %', r -> 'revisiones';
  end if;
  -- Quien ve la cotización pero no el lead viejo: sólo el nuevo.
  r := pg_temp.ld_corre(p, format('select public.cotizacion_revisiones(%L)', c));
  if r ? 'error' or r -> 'leads' is distinct from jsonb_build_object(l2, 'LG Beto Lead') then raise exception 'L7: quien sólo ve el nuevo: %', r; end if;
  -- Un lead en la papelera no se nombra.
  update public.leads set eliminado_en = now() where id = l1;
  r := pg_temp.ld_corre(a, format('select public.cotizacion_revisiones(%L)', c));
  if r -> 'leads' is distinct from jsonb_build_object(l2, 'LG Beto Lead') then raise exception 'L7: un lead en la papelera: %', r -> 'leads'; end if;
  -- Con el ancla vacía, también viaja (vacío).
  r := pg_temp.ld_corre(a, format('select public.cotizacion_revisiones(%L, null, null, %L::timestamptz)', c, '2000-01-01T00:00:00Z'));
  if r -> 'leads' is distinct from '{}'::jsonb then raise exception 'L7: con el ancla vacía: %', r; end if;
end $$;
rollback;

-- @test lead de una guardada: L8 sin editar da 42501; el intento repetido vuelve con repetido y con otro lead da intento_reusado
begin;
do $$
declare t jsonb := pg_temp.ld_terreno(); a uuid := (t ->> 'a')::uuid; l1 uuid := (t ->> 'l1')::uuid; l2 uuid := (t ->> 'l2')::uuid; c uuid; r jsonb;
  v_intento uuid := gen_random_uuid(); v_version text;
  sv uuid := pg_temp.ld_persona(array['cotizaciones.ver', 'leads.ver', 'vehiculos.ver']);
begin
  c := pg_temp.ld_cot(t, null);
  r := pg_temp.ld_corre(sv, pg_temp.ld_guarda(c, l1));
  if r ->> 'error' is distinct from '42501' then raise exception 'L8: sin editar: %', r; end if;
  v_version := pg_temp.ld_version(c);
  r := pg_temp.ld_corre(a, pg_temp.ld_guarda(c, l1, 10, v_intento, v_version));
  if r ? 'error' or (r ->> 'repetido')::boolean then raise exception 'L8: el primero falló: %', r; end if;
  r := pg_temp.ld_corre(a, pg_temp.ld_guarda(c, l1, 10, v_intento, v_version));
  if r ? 'error' or (r ->> 'repetido')::boolean is not true then raise exception 'L8: el repetido debía volver con repetido: %', r; end if;
  r := pg_temp.ld_corre(a, pg_temp.ld_guarda(c, l2, 10, v_intento, v_version));
  if r ->> 'error' is distinct from '22023' or r ->> 'detail' is distinct from 'intento_reusado' then raise exception 'L8: el mismo intento con otro lead: %', r; end if;
  if (select lead_id from public.cotizaciones where id = c) is distinct from l1 then raise exception 'L8: el intento reusado cambió el lead'; end if;
end $$;
rollback;

-- @test lead de una guardada: L9 los leads se toman for key share antes que los vehículos y que la cotización; una sola firma de cada una
begin;
do $$
declare d text; p_lead int; p_veh int; p_cot int; n int;
begin
  n := coalesce(array_length(array(select p.oid from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' and p.proname = 'cotizacion_guardar'), 1), 0);
  if n <> 1 then raise exception 'L9: cotizacion_guardar debía tener una sola firma (tiene %)', n; end if;
  n := coalesce(array_length(array(select p.oid from pg_proc p join pg_namespace s on s.oid = p.pronamespace where s.nspname = 'public' and p.proname = 'cotizacion_guardar_en_par'), 1), 0);
  if n <> 1 then raise exception 'L9: cotizacion_guardar_en_par debía tener una sola firma (tiene %)', n; end if;
  d := pg_get_functiondef('public.cotizacion_guardar(uuid, uuid, timestamptz, jsonb, text, text, text, uuid, boolean, boolean, uuid)'::regprocedure);
  p_lead := strpos(d, 'from public.leads l where l.id = v_l for key share');
  p_veh := strpos(d, 'from public.vehiculos v where v.id = v_v for key share');
  p_cot := strpos(d, 'from public.cotizaciones x where x.id = p_id and x.eliminado_en is null for no key update');
  if not (p_lead > 0 and p_veh > p_lead and p_cot > p_veh) then raise exception 'L9: el orden de candados de guardar: lead %, vehículo %, cotización %', p_lead, p_veh, p_cot; end if;
  d := pg_get_functiondef('public.cotizacion_guardar_en_par(uuid[], uuid[], timestamptz[], jsonb, text, text, text[], uuid, boolean, boolean, uuid)'::regprocedure);
  p_lead := strpos(d, 'from public.leads l where l.id = v_l for key share');
  p_veh := strpos(d, 'from public.vehiculos v where v.id = v_v for key share');
  p_cot := strpos(d, 'from public.cotizaciones x where x.id = least(v_a, v_b) for no key update');
  if not (p_lead > 0 and p_veh > p_lead and p_cot > p_veh) then raise exception 'L9: el orden de candados en par: lead %, vehículo %, cotización %', p_lead, p_veh, p_cot; end if;
  -- Y le pasa el lead a guardar.
  if strpos(d, 'p_ver_total_bs, p_titulo_manual, p_lead)') = 0 then raise exception 'L9: guardar en par no le pasa el lead a guardar'; end if;
end $$;
rollback;
