-- «Ordenar» en el inventario: la lectura del resto (`p_cumplen = false` de `vehiculos_inventario()`, los que no cumplen los filtros) con 50.000 y con 250.000 vehículos vivos:
-- `pnpm db:medir:volumen`, contra el Supabase LOCAL con la siembra de volumen. Todo en una transacción que se revierte. La lectura de los que cumplen es la de siempre: la
-- miden las otras `medir-vehiculos-inventario-*.sql`.
-- Terreno: en el origen de subasta, 500 vivas (las más nuevas; 400 con el cierre repartido en los próximos 2 días y 100 sin fecha) que no crecen con N, 2.000 de Pía («propios»,
-- sin cartera), y el relleno de la dueña con el año, la fase, el atributo `km` y la situación repartidos en todo el orden de la lista: uno de cada siete sin año, uno de cada
-- cinco con fase, 1 % no ganadas, 1 % sin resolver.
-- Por caso, con `EXPLAIN (ANALYZE, BUFFERS)` del texto de `_vehiculos_inventario_sql(…, false)` y sus seis parámetros (el plan normal, con los valores, como corre la función):
--   · ningún `Seq Scan` de `vehiculos`;
--   · los bloques de `vehiculos` con 250.000 ≤ 1,2 × los de 50.000 + 20 (el costo no crece con N);
--   · ≤ 20 ms con 250.000 (el de una página del inventario).
-- Nota, sin tope: «casi todos cumplen» (una fase o sin fase: todos menos unas 120 filas, las más viejas, en otra). El resto camina el índice del origen descartando a los que cumplen: lo que tarda
-- crece con cuántos cumplen seguidos (docs/RENDIMIENTO.md › inventario).
-- Salidas: `medicion|…|número` y `nota|…|` por el runner (`scripts/medir-listado.mjs`).
\set ON_ERROR_STOP 1
\set carga `cat /proc/loadavg`
vacuum public.vehiculos;
begin;
select set_config('medir.carga', :'carga', true), set_config('medir.pagina', (:max_vehiculos + 1)::text, true) \g /dev/null
do $$ begin
  if not exists (select 1 from public.perfiles where id = '00000000-0000-0000-0000-0000000000d1') then raise exception 'falta la dueña de la siembra de volumen: corre pnpm db:sembrar-volumen (y después pnpm db:reset)'; end if;
  if (select count(*) from public.vehiculos where eliminado_en is null) > 20000 then raise exception 'la base ya trae demasiados vehículos vivos: la medición llega a 50.000 y 250.000 (pnpm db:reset)'; end if;
  raise notice 'nota|Carga (/proc/loadavg) al empezar a medir el resto del inventario: %|', current_setting('medir.carga');
end $$;

create temp table _o as select id from public.origenes where clave = 'subasta_usa';
create temp table _fase as select id from public.fases order by id limit 1;
create temp table _otra_fase as select id from public.fases order by id offset 1 limit 1;
create temp table _p (clave text primary key, id uuid not null);
insert into _p values ('duena', '00000000-0000-0000-0000-0000000000d1'), ('pia', '00000000-0000-0000-0000-0000000000f1');
insert into auth.users (id, email, raw_app_meta_data) values ('00000000-0000-0000-0000-0000000000f1', 'medir-ord-pia@ejemplo.com', '{"invitado": true}');
update public.perfiles set nombre = 'Medir ordenar Pía', invitacion_aceptada_en = now() where id = '00000000-0000-0000-0000-0000000000f1';
with r as (insert into public.roles (clave, nombre) values ('medir_ord_propios', 'Medir ordenar propios') returning id),
     c as (insert into public.roles_permisos (rol_id, permiso_clave, origen_id, alcance) select id, 'vehiculos.ver', null, 'propios' from r returning rol_id)
insert into public.usuarios_roles (usuario_id, rol_id, es_principal) select '00000000-0000-0000-0000-0000000000f1', (select id from r), true;
grant select on _o, _fase, _otra_fase, _p to authenticated;

-- Una fila de patrón fijo, sin disparadores (la situación se escribe a mano; `cierre_subasta_en` es generada y se calcula igual): el relleno de la dueña y lo de Pía.
create function pg_temp.rellenar(p_desde int, p_hasta int, p_quien text, p_base timestamptz) returns void language plpgsql as $$
begin
  set local session_replication_role = replica;
  insert into public.vehiculos (origen_id, titulo, creado_por, lead_id, creado_en, actualizado_en, anio, atributos, situacion, fase_id, fase_desde)
  select (select id from _o), 'Medir ordenar ' || p_quien || ' ' || g, (select id from _p where clave = p_quien), null,
         p_base + g * interval '10 seconds', p_base + g * interval '10 seconds',
         case when g % 7 = 0 then null when g % 2 = 0 then 2020 else 2010 end,
         case when g % 3 = 0 then '{}'::jsonb else jsonb_build_object('km', g % 1000) end,
         case g % 100 when 0 then 'sin_resolver' when 1 then 'no_ganada' else 'fase' end,
         case when g % 100 > 1 and g <= 120 then (select id from _otra_fase) when g % 100 > 1 and g % 5 = 0 then (select id from _fase) end,
         case when g % 100 > 1 and (g <= 120 or g % 5 = 0) then p_base + g * interval '10 seconds' end
    from generate_series(p_desde, p_hasta) g;
  set local session_replication_role = origin;
end $$;
select pg_temp.rellenar(1001, 3000, 'pia', timestamptz '2026-01-01 00:00:00+00') \g /dev/null
-- Las vivas: lo más nuevo del origen.
set local session_replication_role = replica;
insert into public.vehiculos (origen_id, titulo, creado_por, creado_en, actualizado_en, anio, situacion, estado_subasta, subasta_fin_en)
select (select id from _o), 'Medir ordenar viva ' || g, '00000000-0000-0000-0000-0000000000d1', now() + g * interval '1 second', now(), case when g % 2 = 0 then 2020 else 2010 end,
       'en_subasta', 'abierta', case when g <= 400 then now() + ((g * 7919) % 2880) * interval '1 minute' + interval '1 minute' end
  from generate_series(1, 500) g;
set local session_replication_role = origin;

create temp table _rel as select c.oid, c.relname::text as nombre from pg_class c where c.oid = 'public.vehiculos'::regclass
  union all select i.indexrelid, i.indexrelid::regclass::text from pg_index i where i.indrelid = 'public.vehiculos'::regclass;
-- Cada caso: quién mira, los filtros que ordenan (la de siempre, sin las no ganadas, se suma abajo), el orden, el sentido, el tramo del cursor y de dónde sale:
-- `hondo` (una fila vieja), `medio` (la fila 20.000 desde la más vieja, hacia atrás) o `final` (`DESDE_EL_FINAL` de src/shared/lib/filtros/tramos.ts).
create temp table _caso (caso text primary key, quien text, filtros jsonb, orden text, sentido text, tramo smallint, cursor text, con_tope boolean);
insert into _caso
select x.caso, x.quien, x.filtros || '[{"tipo":"situacion_fuera_de","valores":["no_ganada"]}]'::jsonb, x.orden, x.sentido, x.tramo, x.cursor, x.con_tope
  from (with f as (select '[{"tipo":"columna_rango","columna":"anio","min":2015,"max":null}]'::jsonb as anio,
                          jsonb_build_array(jsonb_build_object('tipo', 'situacion_en', 'situaciones', '[]'::jsonb, 'fases', jsonb_build_array((select id from _fase)), 'sinFase', false)) as fase,
                          '[{"tipo":"atributo_rango_numero","clave":"km","min":500,"max":null}]'::jsonb as atributo,
                          jsonb_build_array(jsonb_build_object('tipo', 'columna_en', 'columna', 'fase_id', 'valores', jsonb_build_array((select id from _fase)), 'incluirNulo', true)) as fase_o_sin,
                          '[{"tipo":"situacion_en","situaciones":["en_subasta"],"fases":[],"sinFase":false}]'::jsonb as vivas,
                          jsonb_build_array(jsonb_build_object('tipo', 'cierre_entre', 'desde', to_jsonb(now()), 'hasta', to_jsonb(now() + interval '1 day'))) as hoy)
        select c.* from f cross join lateral (values
          ('año', 'duena', f.anio, 'reciente', 'primera', null::smallint, null::text, true),
          ('fase', 'duena', f.fase, 'reciente', 'primera', null, null, true),
          ('atributo', 'duena', f.atributo, 'reciente', 'primera', null, null, true),
          ('año, fase y atributo', 'duena', f.anio || f.fase || f.atributo, 'reciente', 'primera', null, null, true),
          ('vivas', 'duena', f.vivas, 'reciente', 'primera', null, null, true),
          ('vivas · cierre', 'duena', f.vivas, 'cierre', 'primera', null, null, true),
          ('cierra hoy · cierre', 'duena', f.hoy, 'cierre', 'primera', null, null, true),
          ('año · siguiente hondo', 'duena', f.anio, 'reciente', 'siguiente', null, 'hondo', true),
          ('año · anterior', 'duena', f.anio, 'reciente', 'anterior', null, 'medio', true),
          ('año · desde el final', 'duena', f.anio, 'reciente', 'anterior', null, 'final', true),
          ('vivas · cierre · siguiente hondo', 'duena', f.vivas, 'cierre', 'siguiente', 2, 'hondo', true),
          ('cierra hoy · cierre · desde el final', 'duena', f.hoy, 'cierre', 'anterior', 2, 'final', true),
          ('Pía · año', 'pia', f.anio, 'reciente', 'primera', null, null, true),
          ('Pía · fase · cierre', 'pia', f.fase, 'cierre', 'primera', null, null, true),
          ('casi todos cumplen', 'duena', f.fase_o_sin, 'reciente', 'primera', null, null, false)
        ) c (caso, quien, filtros, orden, sentido, tramo, cursor, con_tope)) x;
grant select on _rel, _caso to authenticated;
create temp table _med (fase text, caso text, ms numeric, total numeric, bloques jsonb, forma text, primary key (fase, caso));
grant all on _med to authenticated;

create function pg_temp.cursor(p_caso _caso, out en timestamptz, out id uuid) language plpgsql as $$
begin
  if p_caso.cursor = 'final' then
    en := '0001-01-01T00:00:00Z'; id := '00000000-0000-0000-0000-000000000000';
  elsif p_caso.cursor is not null then
    select v.creado_en, v.id into en, id from public.vehiculos v where v.origen_id = (select x.id from _o x) and v.eliminado_en is null and v.situacion = 'fase'
      and v.creado_en >= timestamptz '2020-01-01 00:00:00+00' + case p_caso.cursor when 'hondo' then 2000 else 20000 end * interval '10 seconds' order by v.creado_en, v.id limit 1;
  end if;
end $$;

-- Una corrida: el plan con ANALYZE de la página del resto, los bloques de `vehiculos` por relación y los nodos de interés.
create function pg_temp.corrida(p_caso _caso) returns table (ms numeric, b jsonb, plan jsonb) language plpgsql as $$
declare v_plan jsonb; b0 jsonb; b1 jsonb; c record;
begin
  c := pg_temp.cursor(p_caso);
  select jsonb_object_agg(r.nombre, pg_stat_get_xact_blocks_fetched(r.oid)) into b0 from _rel r;
  execute 'explain (analyze, buffers, format json) '
    || public._vehiculos_inventario_sql(p_caso.filtros, case p_caso.quien when 'duena' then 'origen' else 'propios' end, p_caso.sentido, p_caso.orden, p_caso.tramo, false) into v_plan
    using p_caso.filtros, (select id from _o), current_setting('medir.pagina')::int, (select id from _p where clave = p_caso.quien), c.en, c.id;
  select jsonb_object_agg(r.nombre, pg_stat_get_xact_blocks_fetched(r.oid)) into b1 from _rel r;
  return query select (v_plan -> 0 ->> 'Execution Time')::numeric,
    (select coalesce(jsonb_object_agg(key, (b1 ->> key)::numeric - (b0 ->> key)::numeric) filter (where (b1 ->> key)::numeric - (b0 ->> key)::numeric > 0), '{}') from jsonb_object_keys(b1) key), v_plan;
end $$;

-- Los nodos de un plan, aplanados.
create function pg_temp.nodos(p jsonb) returns setof jsonb language sql immutable as $$
  with recursive n(nodo) as (select p union all select h.x from n, jsonb_array_elements(coalesce(n.nodo -> 'Plans', '[]')) h(x)) select nodo from n
$$;

-- La forma de un plan, '' si cumple: sin Seq Scan de vehiculos y con la página llena (un resto vacío no probaría nada).
create function pg_temp.forma(p_plan jsonb) returns text language plpgsql as $$
declare v_f text := ''; v_raiz jsonb := p_plan -> 0 -> 'Plan';
begin
  if exists (select 1 from pg_temp.nodos(v_raiz) n where n ->> 'Node Type' = 'Seq Scan' and n ->> 'Relation Name' = 'vehiculos') then v_f := v_f || ' [1] recorre vehiculos'; end if;
  if (v_raiz ->> 'Actual Rows')::numeric <> current_setting('medir.pagina')::numeric then v_f := v_f || ' [2] trae ' || (v_raiz ->> 'Actual Rows') || ' filas'; end if;
  return v_f;
end $$;

-- 5 corridas (la primera calienta): la mediana de ms y los bloques medios de `vehiculos` por relación.
create function pg_temp.medir(p_fase text) returns void language plpgsql as $$
declare c _caso; r record; v_ms numeric[]; v_suma jsonb; i int; v_plan jsonb; v_uid uuid;
begin
  for c in select * from _caso order by caso loop
    v_uid := (select id from _p where clave = c.quien);
    perform set_config('request.jwt.claim.sub', v_uid::text, true);
    perform set_config('request.jwt.claims', json_build_object('sub', v_uid, 'role', 'authenticated')::text, true);
    v_ms := '{}'; v_suma := '{}';
    for i in 1 .. 5 loop
      select * into r from pg_temp.corrida(c);
      v_plan := r.plan;
      continue when i = 1;
      v_ms := v_ms || r.ms;
      v_suma := (select coalesce(jsonb_object_agg(k, coalesce((v_suma ->> k)::numeric, 0) + coalesce((r.b ->> k)::numeric, 0)), '{}')
                   from (select jsonb_object_keys(v_suma || r.b) k) x);
    end loop;
    insert into _med select p_fase, c.caso, (select percentile_cont(0.5) within group (order by m) from unnest(v_ms) m), (select coalesce(sum(value::numeric), 0) / 4 from jsonb_each_text(v_suma)),
      (select coalesce(jsonb_object_agg(key, round(value::numeric / 4, 1)), '{}') from jsonb_each_text(v_suma)), pg_temp.forma(v_plan);
  end loop;
end $$;
grant execute on all functions in schema pg_temp to authenticated;

select pg_temp.rellenar(1, 50000, 'duena', timestamptz '2020-01-01 00:00:00+00') \g /dev/null
analyze public.vehiculos;
set local role authenticated;
select pg_temp.medir('50.000') \g /dev/null
reset role;
select pg_temp.rellenar(50001, 250000, 'duena', timestamptz '2020-01-01 00:00:00+00') \g /dev/null
analyze public.vehiculos;
set local role authenticated;
select pg_temp.medir('250.000') \g /dev/null
reset role;

do $$
declare c _caso; a _med; b _med;
begin
  for c in select * from _caso order by con_tope desc, caso loop
    a := (select m from _med m where fase = '50.000' and caso = c.caso); b := (select m from _med m where fase = '250.000' and caso = c.caso);
    if not c.con_tope then
      raise notice 'nota|el resto · % (sin tope): % ms y % bloques con 50.000; % ms y % bloques con 250.000|', c.caso, round(a.ms, 2), a.total, round(b.ms, 2), b.total;
      continue;
    end if;
    raise notice 'medicion|el resto · % · 50.000 (ms)|%', c.caso, round(a.ms, 2);
    raise notice 'medicion|el resto · % · 250.000 (ms)|%', c.caso, round(b.ms, 2);
    raise notice 'medicion|el resto · % · 250.000 (bloques de vehiculos)|%', c.caso, b.total;
    raise notice 'nota|el resto · %: bloques por relación con 250.000: %; forma: %|', c.caso, b.bloques, coalesce(nullif(b.forma, ''), 'ok');
    if a.forma <> '' or b.forma <> '' then raise exception 'el resto · %: la forma no cumple (50.000:% 250.000:%)', c.caso, a.forma, b.forma; end if;
    if b.total > 1.2 * a.total + 20 then raise exception 'el resto · %: el costo crece con N (% → % bloques de vehiculos)', c.caso, a.total, b.total; end if;
    if b.ms > 20 then raise exception 'el resto · %: tarda % ms con 250.000 (tope 20)', c.caso, round(b.ms, 2); end if;
  end loop;
end $$;
rollback;
vacuum public.vehiculos;
