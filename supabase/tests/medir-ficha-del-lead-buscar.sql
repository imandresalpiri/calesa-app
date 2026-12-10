-- Medición de la búsqueda en los bloques de la ficha del lead (`docs/GLOSARIO.md` › «Búsqueda en un bloque»): `MEDIR_SOLO=medir-ficha-del-lead-buscar pnpm db:medir:volumen`,
-- contra el Supabase LOCAL con la siembra de volumen (la dueña y Ana de `sembrar.sql`). Todo en una transacción que se revierte: nada queda.
--
-- Terreno (como postgres, sin triggers): un lead «L» de la cartera de Ana con 5.000 seguimientos (2.500 suyos, 2.000 públicos de la dueña y 500 privados de la dueña que contienen
-- el término raro), 1.000 recordatorios pendientes de Ana, 1.000 vehículos vinculados que también son sus interesados, 2.000 cotizaciones de Ana (dos por vehículo) y 1.000
-- oportunidades de Ana en 5 embudos. Cada llamada es la que hace la ficha con el término (los tamaños, las constantes de TS por `-v`): Seguimiento (`lead_seguimientos` de a
-- `:primeros_seguimientos` y `lead_recordatorios` de a `:primeros_recordatorios`), el drawer «Ver todos» (`lead_seguimientos` de a `:ver_mas`), Cotizaciones
-- (`cotizaciones_buscar` con `p_lead`, de a `:tarjetas_ficha`), Vehículos (`lead_relacionados` con `:primeros_relacionados`) y Oportunidades (`lead_oportunidades` de a `:ver_mas`).
-- Tres términos: el común (en todo lo del lead: se detiene en la primera página), el raro (en una sola fila visible de cada tabla, la más vieja, y en los 500 privados ajenos)
-- y uno sin coincidencias (el peor: recorre todo lo del lead).
--
-- Asserta, como Ana con el plan genérico (`plan_cache_mode = force_generic_plan`) y sobre la llamada real (`pg_stat_get_xact_*` de cada relación de la tabla que se busca):
--   - Assert 1, por el índice del lead: cada índice esperado se recorre y la tabla no (`pg_stat_get_xact_numscans` del heap en 0: ningún `Seq Scan`);
--   - Assert 2, sin `Sort` de lo del lead: con el término común se lee a lo sumo la mitad de los bloques que sin coincidencias (un orden afuera leería todo igual);
--     los recordatorios no (`_llamada.pocos`: son de quien mira, y el plan genérico los lee todos y ordena);
--   - Assert 3, no crece con N: con 50.000 filas más en otros leads, lo leído es a lo sumo 1,2 × lo de antes + 30 bloques (los recordatorios, contra recorrer
--     todo lo del lead);
--   - Assert 4, el presupuesto de cada llamada (mediana de 5 de 7): el doble de lo medido, con techo de 100 ms en Seguimiento y el drawer y de 40 ms en el resto;
--   - Assert 5, la privacidad: con el término raro, Seguimiento y el drawer traen sólo el seguimiento de Ana; ninguno de los 500 privados de la dueña.
-- Seguimiento y el drawer buscan por `_seguimientos_del_lead_que_coinciden()` (definidora: la RLS preguntaría `puede_lead()` por fila, 1,9 s sin coincidencias) y
-- leen los ids por la PK; Cotizaciones nombra el vehículo con una subconsulta escalar (un `exists` se vuelve un SubPlan con hash que lee todos los vehículos).
-- Sin término, cada lectura es la de siempre y la miden `medir-volumen.sql`, `medir-relacionados.sql`, `medir-lead-oportunidades.sql` y `medir-cotizaciones-listado.sql`.
\set ON_ERROR_STOP 1
\set carga `cat /proc/loadavg`
begin;
select set_config('medir.carga', :'carga', true), set_config('medir.ver_mas', :ver_mas::text, true),
       set_config('medir.primeros_seguimientos', :primeros_seguimientos::text, true), set_config('medir.primeros_recordatorios', :primeros_recordatorios::text, true),
       set_config('medir.tarjetas_ficha', :tarjetas_ficha::text, true), set_config('medir.primeros_relacionados', :primeros_relacionados::text, true) \g /dev/null

do $$ begin
  if not exists (select 1 from public.perfiles where id = '00000000-0000-0000-0000-0000000000d1') or not exists (select 1 from public.perfiles where id = '00000000-0000-0000-0000-0000000000a1') then
    raise exception 'faltan la dueña y Ana de la siembra de volumen: corre pnpm db:sembrar-volumen (y después pnpm db:reset)';
  end if;
  if transaction_timestamp() = statement_timestamp() then raise exception 'la medición tiene que correr dentro de su begin'; end if;
  raise notice 'nota|Carga (/proc/loadavg) al empezar a medir la búsqueda en la ficha del lead: %|', current_setting('medir.carga');
end $$;

-- ---------------------------------------------------------------------------------------------------------------------------------
-- El terreno
-- ---------------------------------------------------------------------------------------------------------------------------------
create temp table _p (clave text primary key, id uuid not null);
insert into _p values ('duena', '00000000-0000-0000-0000-0000000000d1'), ('ana', '00000000-0000-0000-0000-0000000000a1');
create temp table _o as select o.id as origen, f.id as formula from public.origenes o join public.formulas f on f.origen_id = o.id and f.estado = 'publicada' where o.clave = 'subasta_usa';
do $$ begin if (select count(*) from _o) <> 1 then raise exception 'esperaba el origen sembrado subasta_usa con su fórmula publicada'; end if; end $$;
create function pg_temp.como(p_quien text) returns void language sql as $$
  select set_config('request.jwt.claim.sub', (select id from _p where clave = p_quien)::text, true),
         set_config('request.jwt.claims', json_build_object('sub', (select id from _p where clave = p_quien), 'role', 'authenticated')::text, true);
$$;
-- Los 5 embudos de Ana (el de siempre y 4 más), por su RPC: cada uno con sus etapas.
select pg_temp.como('ana') \g /dev/null
set local role authenticated;
select public.embudo_crear(gen_random_uuid(), 'Medir embudo ' || g) from generate_series(1, 4) g \g /dev/null
reset role;
select public._embudo_defecto_de('00000000-0000-0000-0000-0000000000a1') \g /dev/null

set local session_replication_role = replica;
insert into public.leads (nombre, telefono_principal, creado_por, origen_lead_id, tipo_lead_id, atributos, cartera)
values ('Medir ficha buscar L', '69449001', '00000000-0000-0000-0000-0000000000a1', (select id from public.origenes_lead where clave = 'web'),
        (select id from public.tipos_lead order by id limit 1), '{}', array['00000000-0000-0000-0000-0000000000a1'::uuid]);
create temp table _l as select id from public.leads where nombre = 'Medir ficha buscar L';
insert into public.leads_asesores (lead_id, usuario_id, tipo_acceso, desde, lead_creado_en, lead_reciente_en)
select l.id, l.creado_por, 'dueno', now(), l.creado_en, l.creado_en from public.leads l where l.id = (select id from _l);

-- Seguimientos: g ∈ 1..5.000, el más nuevo el de g = 1. g ≤ 2.500 de Ana (privados: suyos); 2.501..4.500 públicos de la dueña; 4.501..5.000 privados de la dueña con
-- el término raro. El raro, además, en el más viejo de Ana (g = 2.500). Una nota de unos 400 caracteres: lo que cuesta `_sin_tildes(detalle_texto)`.
insert into public.seguimientos (lead_id, usuario_id, tipo_id, titulo, detalle_doc, detalle_texto, visibilidad, ocurrido_en)
select (select id from _l), case when g <= 2500 then '00000000-0000-0000-0000-0000000000a1' else '00000000-0000-0000-0000-0000000000d1' end::uuid,
       (select id from public.tipos_seguimiento order by orden limit 1),
       'Medir llamada ' || g || case when g = 2500 or g > 4500 then ' zafiro' else '' end, '{"type": "doc"}',
       repeat('Habló del vehículo, de la subasta y de los costos del envío; quedó en volver a llamar. ', 5) || 'Nota ' || g,
       case when g between 2501 and 4500 then 'publico' else 'privado' end::public.visibilidad_seguimiento,
       timestamptz '2026-06-01 00:00:00+00' - g * interval '1 hour 3 microseconds'
  from generate_series(1, 5000) g;
insert into public.recordatorios (usuario_id, lead_id, titulo, recordar_en)
select '00000000-0000-0000-0000-0000000000a1', (select id from _l), 'Medir recordar ' || g || case when g = 1000 then ' zafiro' else '' end,
       timestamptz '2027-01-01 00:00:00+00' + g * interval '1 hour 5 microseconds'
  from generate_series(1, 1000) g;
-- 1.000 vehículos de la dueña vinculados a L (Ana los ve por la cartera de L) y que son también sus interesados; el raro en el más viejo.
insert into public.vehiculos (origen_id, titulo, creado_por, lead_id)
select (select origen from _o), 'Medir ficha W' || g || case when g = 1 then ' zafiro' else '' end, '00000000-0000-0000-0000-0000000000d1', (select id from _l)
  from generate_series(1, 1000) g;
create temp table _w as select regexp_replace(titulo, '^Medir ficha W(\d+).*$', '\1')::int as i, id from public.vehiculos where titulo like 'Medir ficha W%';
create unique index on _w (i);
insert into public.vehiculos_vinculos (vehiculo_id, lead_id, desde)
select w.id, (select id from _l), timestamptz '2026-01-01 00:00:00+00' + w.i * interval '1 minute 3 microseconds' from _w w;
insert into public.vehiculos_interesados (vehiculo_id, lead_id, creado_en)
select w.id, (select id from _l), timestamptz '2026-02-01 00:00:00+00' + w.i * interval '1 minute 7 microseconds' from _w w;
-- 2.000 cotizaciones de Ana (dos por vehículo); el raro en el título de la más vieja (y en el vehículo de las dos primeras).
insert into public.cotizaciones (origen_id, creado_por, formula_id, lead_id, vehiculo_id, valores, fuentes, tipos_cambio, totales, total_base, titulo, creado_en, actualizado_en)
select o.origen, '00000000-0000-0000-0000-0000000000a1', o.formula, (select id from _l), w.id, '{}', '{}', '{}', '{}', 10,
       'Medir cotizada ' || w.i || '-' || k || case when w.i = 1 and k = 1 then ' zafiro' else '' end,
       timestamptz '2026-03-01 00:00:00+00' + (w.i * 2 + k) * interval '1 minute 11 microseconds', now()
  from _w w cross join generate_series(1, 2) k cross join _o o;
-- 1.000 oportunidades de Ana en sus 5 embudos (la mitad abiertas), cada una en la etapa inicial; el raro en la más vieja.
insert into public.oportunidades (lead_id, usuario_id, embudo_id, etapa_id, estado, titulo, moneda, ultima_actividad_en)
select (select id from _l), '00000000-0000-0000-0000-0000000000a1', e.id, (select se.id from public.embudos_etapas se where se.embudo_id = e.id and se.es_inicial),
       case when g % 2 = 0 then 'abierta' else 'ganada' end::public.estado_oportunidad, 'Medir oportunidad ' || g || case when g = 1 then ' zafiro' else '' end, 'USD',
       timestamptz '2026-01-01 00:00:00+00' + g * interval '1 minute 7 microseconds'
  from generate_series(1, 1000) g
  join lateral (select e.id from public.embudos e where e.usuario_id = '00000000-0000-0000-0000-0000000000a1' order by e.id offset g % 5 limit 1) e on true;
set local session_replication_role = origin;
analyze public.seguimientos; analyze public.recordatorios; analyze public.vehiculos; analyze public.vehiculos_vinculos; analyze public.vehiculos_interesados;
analyze public.cotizaciones; analyze public.oportunidades; analyze public.leads;

do $$ declare l uuid := (select id from _l);
begin
  if (select count(*) from public.seguimientos where lead_id = l) <> 5000 or (select count(*) from public.recordatorios where lead_id = l) <> 1000
     or (select count(*) from public.vehiculos_vinculos where lead_id = l and hasta is null) <> 1000 or (select count(*) from public.vehiculos_interesados where lead_id = l) <> 1000
     or (select count(*) from public.cotizaciones where lead_id = l) <> 2000 or (select count(*) from public.oportunidades where lead_id = l) <> 1000
     or (select count(distinct embudo_id) from public.oportunidades where lead_id = l) <> 5 then
    raise exception 'el terreno no quedó como se esperaba';
  end if;
end $$;

-- ---------------------------------------------------------------------------------------------------------------------------------
-- Las llamadas y lo que se espera de cada una
-- ---------------------------------------------------------------------------------------------------------------------------------
-- `tablas`: lo que se busca (sus relaciones se miden); `indices`: lo que la llamada recorre del lead; `techo`: el presupuesto máximo (ms).
-- `segundos`: los índices que se leen sólo cuando los primeros no llenan la página (las oportunidades cerradas, tras las abiertas): con el término común no se tocan.
-- `pocos`: las filas del lead son de quien mira (sus recordatorios): el plan genérico estima 4 y, con un filtro de texto, las lee todas y ordena en vez de
-- detenerse (1.000 pendientes de Ana sobre L: 38 bloques, 5 ms). No crece con N ni se detiene con el término común: Assert 2 no aplica y Assert 3 compara con
-- recorrer todo lo del lead (el término sin coincidencias, antes del fondo).
create temp table _llamada (bloque text primary key, sql text not null, tablas regclass[] not null, indices text[] not null, techo numeric not null,
                            segundos text[] not null default '{}', pocos boolean not null default false);
insert into _llamada
select 'seguimiento', format('select public.lead_seguimientos(p_lead => %L, p_tamano => %s, p_texto => $t$)', l.id, current_setting('medir.primeros_seguimientos')),
       array['public.seguimientos'::regclass], array['seguimientos_lead_autor_idx', 'seguimientos_lead_publicos_idx'], 100 from _l l
union all
select 'recordatorios', format('select public.lead_recordatorios(p_lead => %L, p_completados => false, p_tamano => %s, p_texto => $t$)', l.id,
         current_setting('medir.primeros_recordatorios')), array['public.recordatorios'::regclass], array['recordatorios_lead_pendientes_idx'], 40 from _l l
union all
select 'drawer', format('select public.lead_seguimientos(p_lead => %L, p_tamano => %s, p_texto => $t$)', l.id, current_setting('medir.ver_mas')),
       array['public.seguimientos'::regclass], array['seguimientos_lead_autor_idx', 'seguimientos_lead_publicos_idx'], 100 from _l l
union all
select 'cotizaciones', format('select count(*) from public.cotizaciones_buscar(p_texto => $t$, p_tamano => %s, p_lead => %L)', current_setting('medir.tarjetas_ficha'), l.id),
       array['public.cotizaciones'::regclass], array['cotizaciones_lead_creado_idx'], 40 from _l l
union all
select 'vehiculos', format('select public.lead_relacionados(p_lead => %L, p_primeros => %s, p_texto => $t$)', l.id, current_setting('medir.primeros_relacionados')),
       array['public.vehiculos_vinculos'::regclass, 'public.vehiculos_interesados'::regclass, 'public.cotizaciones'::regclass],
       array['vehiculos_vinculos_lead_abierto_idx', 'vehiculos_interesados_lead_reciente_idx', 'cotizaciones_relacion_lead_idx'], 40 from _l l
union all
select 'oportunidades', format('select public.lead_oportunidades(p_lead => %L, p_tamano => %s, p_texto => $t$)', l.id, current_setting('medir.ver_mas')),
       array['public.oportunidades'::regclass], array['oportunidades_lead_abiertas_idx', 'oportunidades_lead_cerradas_idx'], 40 from _l l;
update _llamada set segundos = array['oportunidades_lead_cerradas_idx'] where bloque = 'oportunidades';
update _llamada set pocos = true where bloque = 'recordatorios';
create temp table _termino (clave text primary key, texto text not null);
insert into _termino values ('comun', 'medir'), ('raro', 'zafiro'), ('sin', 'qxjwv');

-- Las relaciones de cada tabla que se busca: el heap y cada índice.
create temp table _rel as
select t.relid as tabla, c.oid, c.relname::text as nombre, c.relkind = 'r' as heap
  from (select distinct unnest(tablas)::oid as relid from _llamada) t
  join pg_class c on c.oid = t.relid or c.oid in (select indexrelid from pg_index where indrelid = t.relid);
create temp table _med (fase text, bloque text, termino text, ms numeric, bloques numeric, seq numeric, indices jsonb);
grant select on _rel, _p, _l, _llamada, _termino to authenticated;
grant all on _med to authenticated;

-- Una llamada, 7 veces (las 2 primeras calientan): la mediana de ms de las 5 últimas, el promedio de bloques leídos de sus tablas, los `Seq Scan` de sus tablas y las
-- recorridas de cada índice esperado (sumadas).
create function pg_temp.medir(p_fase text, p_bloque text, p_termino text) returns void language plpgsql as $$
declare
  v_ll record; v_sql text; v_ms numeric[] := '{}'; v_bl numeric := 0; v_seq numeric := 0; v_ix jsonb := '{}'; i int; t0 timestamptz;
  b0 numeric; b1 numeric; s0 numeric; s1 numeric; x0 jsonb; x1 jsonb; k text;
begin
  select * into v_ll from _llamada where bloque = p_bloque;
  v_sql := replace(v_ll.sql, '$t$', quote_literal((select texto from _termino where clave = p_termino)));
  for i in 1 .. 7 loop
    select sum(pg_stat_get_xact_blocks_fetched(oid)), sum(pg_stat_get_xact_numscans(oid)) filter (where heap) into b0, s0 from _rel where tabla = any (v_ll.tablas::oid[]);
    select jsonb_object_agg(nombre, pg_stat_get_xact_numscans(oid)) into x0 from _rel where nombre = any (v_ll.indices);
    t0 := clock_timestamp();
    execute v_sql;
    v_ms := v_ms || extract(epoch from clock_timestamp() - t0)::numeric * 1000;
    select sum(pg_stat_get_xact_blocks_fetched(oid)), sum(pg_stat_get_xact_numscans(oid)) filter (where heap) into b1, s1 from _rel where tabla = any (v_ll.tablas::oid[]);
    select jsonb_object_agg(nombre, pg_stat_get_xact_numscans(oid)) into x1 from _rel where nombre = any (v_ll.indices);
    continue when i <= 2;
    v_bl := v_bl + (b1 - b0); v_seq := v_seq + (s1 - s0);
    foreach k in array v_ll.indices loop
      v_ix := v_ix || jsonb_build_object(k, coalesce((v_ix ->> k)::numeric, 0) + coalesce((x1 ->> k)::numeric, 0) - coalesce((x0 ->> k)::numeric, 0));
    end loop;
  end loop;
  insert into _med values (p_fase, p_bloque, p_termino, (select percentile_cont(0.5) within group (order by m) from unnest(v_ms[3:7]) m), round(v_bl / 5, 1), v_seq, v_ix);
end $$;
create function pg_temp.fase(p_fase text) returns void language plpgsql as $$
declare r record;
begin
  perform pg_temp.como('ana');
  for r in select l.bloque, t.clave from _llamada l cross join _termino t order by l.bloque, t.clave loop
    perform pg_temp.medir(p_fase, r.bloque, r.clave);
  end loop;
end $$;
-- Lo que trae Seguimiento (o el drawer) con el término raro: los ids de los seguimientos.
create function pg_temp.raros(p_tamano int) returns setof uuid language plpgsql as $$
begin
  perform pg_temp.como('ana');
  return query select (e ->> 'id')::uuid from jsonb_array_elements(
    public.lead_seguimientos(p_lead => (select id from _l), p_tamano => p_tamano, p_texto => 'zafiro') -> 'seguimientos') e;
end $$;
grant execute on all functions in schema pg_temp to authenticated;

-- ---------------------------------------------------------------------------------------------------------------------------------
-- Medir antes y después del fondo
-- ---------------------------------------------------------------------------------------------------------------------------------
set local plan_cache_mode = force_generic_plan;
set local role authenticated;
select pg_temp.fase('antes');
reset role;

-- El fondo: 50.000 filas más en 200 leads de la siembra (20.000 seguimientos, 5.000 recordatorios, 10.000 cotizaciones, 5.000 oportunidades, 5.000 vínculos y 5.000
-- interesados), con el término común en sus títulos: si una lectura no fuera por el lead, las leería.
set local session_replication_role = replica;
create temp table _f as select row_number() over (order by l.id)::int as k, l.id from public.leads l where l.nombre not like 'Medir ficha%' order by l.id limit 200;
insert into public.seguimientos (lead_id, usuario_id, tipo_id, titulo, detalle_texto, visibilidad, ocurrido_en)
select f.id, '00000000-0000-0000-0000-0000000000a1', (select id from public.tipos_seguimiento order by orden limit 1), 'Medir fondo ' || g, 'Nota del fondo ' || g, 'publico',
       timestamptz '2026-06-01 00:00:00+00' - g * interval '1 minute 1 microsecond'
  from generate_series(1, 20000) g join _f f on f.k = 1 + g % 200;
insert into public.recordatorios (usuario_id, lead_id, titulo, recordar_en)
select '00000000-0000-0000-0000-0000000000a1', f.id, 'Medir fondo ' || g, timestamptz '2027-01-01 00:00:00+00' + g * interval '1 minute 1 microsecond'
  from generate_series(1, 5000) g join _f f on f.k = 1 + g % 200;
insert into public.cotizaciones (origen_id, creado_por, formula_id, lead_id, vehiculo_id, valores, fuentes, tipos_cambio, totales, total_base, titulo, creado_en, actualizado_en)
select o.origen, '00000000-0000-0000-0000-0000000000a1', o.formula, f.id, w.id, '{}', '{}', '{}', '{}', 10, 'Medir fondo ' || g,
       timestamptz '2026-03-01 00:00:00+00' + g * interval '1 minute 13 microseconds', now()
  from generate_series(1, 10000) g join _f f on f.k = 1 + g % 200 join _w w on w.i = 1 + g % 1000 cross join _o o;
insert into public.oportunidades (lead_id, usuario_id, embudo_id, etapa_id, estado, titulo, moneda, ultima_actividad_en)
select f.id, '00000000-0000-0000-0000-0000000000a1', e.id, (select se.id from public.embudos_etapas se where se.embudo_id = e.id and se.es_inicial),
       case when g % 2 = 0 then 'abierta' else 'perdida' end::public.estado_oportunidad, 'Medir fondo ' || g, 'USD',
       timestamptz '2026-01-01 00:00:00+00' + g * interval '1 minute 9 microseconds'
  from generate_series(1, 5000) g join _f f on f.k = 1 + g % 200
  join public.embudos e on e.usuario_id = '00000000-0000-0000-0000-0000000000a1' and e.es_default;
insert into public.vehiculos (origen_id, titulo, creado_por)
select (select origen from _o), 'Medir fondo V' || g, '00000000-0000-0000-0000-0000000000d1' from generate_series(1, 5000) g;
insert into public.vehiculos_vinculos (vehiculo_id, lead_id, desde)
select v.id, f.id, timestamptz '2026-01-01 00:00:00+00' + v.n * interval '1 minute 1 microsecond'
  from (select id, row_number() over (order by id)::int as n from public.vehiculos where titulo like 'Medir fondo V%') v join _f f on f.k = 1 + v.n % 200;
insert into public.vehiculos_interesados (vehiculo_id, lead_id, creado_en)
select v.id, f.id, timestamptz '2026-02-01 00:00:00+00' + v.n * interval '1 minute 1 microsecond'
  from (select id, row_number() over (order by id)::int as n from public.vehiculos where titulo like 'Medir fondo V%') v join _f f on f.k = 1 + (v.n + 7) % 200;
set local session_replication_role = origin;
analyze public.seguimientos; analyze public.recordatorios; analyze public.vehiculos; analyze public.vehiculos_vinculos; analyze public.vehiculos_interesados;
analyze public.cotizaciones; analyze public.oportunidades;

set local role authenticated;
select pg_temp.fase('despues');
reset role;

-- ---------------------------------------------------------------------------------------------------------------------------------
-- Asertar
-- ---------------------------------------------------------------------------------------------------------------------------------
create temp table _raros as select 'seguimiento' as donde, x.id from pg_temp.raros(current_setting('medir.primeros_seguimientos')::int) x (id)
  union all select 'drawer', x.id from pg_temp.raros(current_setting('medir.ver_mas')::int) x (id);
do $$
declare
  r record; v_f text := ''; v_antes record; v_comun record; v_sin record; k text;
  -- El presupuesto de cada bloque (ms): el doble de la peor mediana medida con la siembra de volumen (sin coincidencias; carga ≈ 10), con el techo de cada uno
  -- (`_llamada.techo`: 100 ms Seguimiento y el drawer, 40 el resto). Seguimiento, el drawer, Vehículos y Oportunidades quedan en su techo.
  c_presupuesto constant jsonb := '{"seguimiento": 150, "recordatorios": 10, "drawer": 140, "cotizaciones": 48, "vehiculos": 67, "oportunidades": 71}';
begin
  for r in select m.*, l.indices as esperados, l.techo, l.segundos from _med m join _llamada l using (bloque) order by m.fase, m.bloque, m.termino loop
    raise notice 'medicion|Ficha del lead, buscar · % · término %, % (ms)|%', r.bloque, r.termino, r.fase, round(r.ms, 2);
    raise notice 'medicion|Ficha del lead, buscar · % · término %, % (bloques)|%', r.bloque, r.termino, r.fase, r.bloques;
    -- Assert 1: por el índice del lead, sin recorrer la tabla.
    if r.seq > 0 then v_f := v_f || format(E'\n  %s, término %s (%s): %s Seq Scan de la tabla', r.bloque, r.termino, r.fase, r.seq); end if;
    foreach k in array r.esperados loop
      continue when r.termino = 'comun' and k = any (r.segundos);
      if coalesce((r.indices ->> k)::numeric, 0) = 0 then v_f := v_f || format(E'\n  %s, término %s (%s): no recorre %s (%s)', r.bloque, r.termino, r.fase, k, r.indices); end if;
    end loop;
    -- Assert 4: el presupuesto.
    if r.ms > least((c_presupuesto ->> r.bloque)::numeric, r.techo) then
      v_f := v_f || format(E'\n  %s, término %s (%s): %s ms, el presupuesto es %s', r.bloque, r.termino, r.fase, round(r.ms, 1), least((c_presupuesto ->> r.bloque)::numeric, r.techo));
    end if;
  end loop;
  for r in select distinct m.bloque, l.pocos from _med m join _llamada l using (bloque) order by m.bloque loop
    -- Assert 2: el término común se detiene; sin coincidencias recorre lo del lead.
    select * into v_comun from _med where fase = 'despues' and bloque = r.bloque and termino = 'comun';
    select * into v_sin from _med where fase = 'despues' and bloque = r.bloque and termino = 'sin';
    if not r.pocos and v_comun.bloques > 0.5 * v_sin.bloques then
      v_f := v_f || format(E'\n  %s: con el término común lee %s bloques y sin coincidencias %s (¿ordena todo lo del lead?)', r.bloque, v_comun.bloques, v_sin.bloques);
    end if;
    -- Assert 3: no crece con N (con `pocos`, contra recorrer todo lo del lead antes del fondo).
    for v_antes in select a.termino, case when r.pocos then t.bloques else a.bloques end as antes, d.bloques as despues
                     from _med a join _med d using (bloque, termino) join _med t on t.fase = 'antes' and t.bloque = a.bloque and t.termino = 'sin'
                    where a.fase = 'antes' and d.fase = 'despues' and a.bloque = r.bloque loop
      if v_antes.despues > 1.2 * v_antes.antes + 30 then
        v_f := v_f || format(E'\n  %s, término %s: crece con N (%s bloques antes del fondo, %s después)', r.bloque, v_antes.termino, v_antes.antes, v_antes.despues);
      end if;
    end loop;
  end loop;
  -- Assert 5: la privacidad, con el término raro.
  if (select count(*) from _raros where donde = 'seguimiento') <> 1 or (select count(*) from _raros where donde = 'drawer') <> 1
     or exists (select 1 from _raros x join public.seguimientos s on s.id = x.id where s.usuario_id <> '00000000-0000-0000-0000-0000000000a1') then
    v_f := v_f || format(E'\n  el término raro trae %s seguimientos en el bloque y %s en el drawer; esperaba sólo el de Ana',
      (select count(*) from _raros where donde = 'seguimiento'), (select count(*) from _raros where donde = 'drawer'));
  end if;
  if v_f <> '' then raise exception 'La búsqueda en la ficha del lead rompe su presupuesto:%', v_f; end if;
end $$;
rollback;
