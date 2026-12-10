-- Medición de las destacadas de la ficha del lead (`cotizaciones_destacadas_del_lead()`) con 50.000 y con 250.000 cotizaciones: `pnpm db:medir:volumen`, contra el Supabase
-- LOCAL con la siembra de volumen (la dueña y Ana de `sembrar.sql`). Todo en una transacción que se revierte: ninguna cotización queda. La forma es la de
-- `medir-cotizaciones-de-este-vehiculo.sql`.
--
-- El terreno: un lead «caliente» de la dueña con 5.000 cotizaciones (50 finales, de las más viejas: fuera de las 10 recientes) y 30 que son la aprobada de su vehículo (20 de esas finales y 10 preventas); uno de
-- Ana con 100 (3 finales); y uno sin finales ni aprobadas con 100. El resto, de otros 200 leads, con sus finales; 2.000 aprobadas en total.
--
-- Asserta con los dos volúmenes: la dueña, en el caliente, lee `cotizaciones_lead_finales_idx`, `cotizaciones_aprobadas_lead_idx` y `cotizaciones_pkey` y ningún otro índice de
-- `cotizaciones`; ningún recorrido entero; ≤ 10 ms y ≤ 150 bloques de `cotizaciones`; y no crece con N (el tiempo a lo sumo `greatest(1,5 × t, t + 3 ms)`, los bloques
-- 1,2 × + 20). Ana, ≤ 100 ms. Comprueba que mide: la dueña recibe 11 finales y 10 aprobadas; Ana, sus 3 finales; el lead sin nada, ninguna.
\set ON_ERROR_STOP 1
\set carga `cat /proc/loadavg`
vacuum public.cotizaciones;
begin;
select set_config('medir.carga', :'carga', true) \g /dev/null
select set_config('medir.pagina', :tarjetas_ficha::text, true) \g /dev/null

do $$ begin
  if not exists (select 1 from public.perfiles where id = '00000000-0000-0000-0000-0000000000d1') or not exists (select 1 from public.perfiles where id = '00000000-0000-0000-0000-0000000000a1') then
    raise exception 'faltan la dueña y Ana de la siembra de volumen: corre pnpm db:sembrar-volumen (y después pnpm db:reset)';
  end if;
  if transaction_timestamp() = statement_timestamp() then
    raise exception 'la medición tiene que correr dentro de su begin: vaciar las cotizaciones fuera de una transacción borraría la siembra';
  end if;
  raise notice 'nota|La medición vacía las % cotizaciones de la base en su transacción (se revierte)|', (select count(*) from public.cotizaciones);
  truncate public.cotizaciones cascade;
  raise notice 'nota|Carga (/proc/loadavg) al empezar a medir las destacadas del lead: %|', current_setting('medir.carga');
end $$;

-- ---------------------------------------------------------------------------------------------------------------------------------
-- El terreno, como postgres (sin triggers)
-- ---------------------------------------------------------------------------------------------------------------------------------
create temp table _p (clave text primary key, id uuid not null);
insert into _p values ('duena', '00000000-0000-0000-0000-0000000000d1'), ('ana', '00000000-0000-0000-0000-0000000000a1');
create temp table _o as select o.id as origen, f.id as formula from public.origenes o join public.formulas f on f.origen_id = o.id and f.estado = 'publicada' where o.clave = 'subasta_usa';
do $$ begin if (select count(*) from _o) <> 1 then raise exception 'esperaba el origen sembrado subasta_usa con su fórmula publicada'; end if; end $$;

-- Los leads: 0 el caliente, 1 el de Ana, 2 el que no tiene finales ni aprobadas, 3..202 el fondo. Los vehículos: 2.300.
set local session_replication_role = replica;
insert into public.leads (nombre, telefono_principal, creado_por, origen_lead_id, tipo_lead_id, atributos, cartera)
select 'Medir destacadas ' || g, '6955' || lpad(g::text, 6, '0'), p.id, (select id from public.origenes_lead where clave = 'web'), (select id from public.tipos_lead order by id limit 1), '{}', array[p.id]
  from generate_series(0, 202) g join _p p on p.clave = case when g = 1 then 'ana' else 'duena' end;
create temp table _l as select replace(nombre, 'Medir destacadas ', '')::int as i, id, creado_por, creado_en from public.leads where nombre like 'Medir destacadas %';
create unique index on _l (i);
insert into public.leads_asesores (lead_id, usuario_id, tipo_acceso, desde, lead_creado_en, lead_reciente_en)
select id, creado_por, 'dueno', now(), creado_en, creado_en from _l;
insert into public.vehiculos (origen_id, titulo, creado_por)
select (select origen from _o), 'Medir destacadas V' || g, '00000000-0000-0000-0000-0000000000d1' from generate_series(1, 2300) g;
create temp table _v as select replace(titulo, 'Medir destacadas V', '')::int as i, id from public.vehiculos where titulo like 'Medir destacadas V%';
create unique index on _v (i);
set local session_replication_role = origin;
grant select on _p, _o, _l, _v to authenticated;

-- Las filas g ∈ [desde, hasta], más nuevas cuanto mayor es g. Las 5.000 primeras son del caliente, las 100 siguientes de Ana, las 100 siguientes del lead sin nada y las demás del fondo.
-- Finales (una por vehículo): del caliente, las g ∈ [1, 50] sobre los vehículos 1..50; de Ana, g ∈ [5001, 5003] sobre 51..53; del fondo, 1.000 sobre 101..1100.
create function pg_temp.rellenar(p_desde int, p_hasta int) returns void language plpgsql as $$
begin
  set local session_replication_role = replica;
  insert into public.cotizaciones (origen_id, creado_por, formula_id, lead_id, vehiculo_id, clase, valores, fuentes, tipos_cambio, totales, total_base, titulo, creado_en, actualizado_en)
  select o.origen, l.creado_por, o.formula, l.id, v.id,
         case when x.final then 'final' else 'preventa' end::public.clase_cotizacion,
         '{}', '{}', '{}', '{}', 1234.5, 'Destacadas ' || g,
         timestamptz '2026-01-01 00:00:00+00' + g * interval '10 seconds', timestamptz '2026-01-01 00:00:00+00' + g * interval '10 seconds'
    from generate_series(p_desde, p_hasta) g
    cross join lateral (select g <= 50 or g between 5001 and 5003 or g between 5201 and 6200 as final) x
    join _l l on l.i = case when g <= 5000 then 0 when g <= 5100 then 1 when g <= 5200 then 2 else 3 + g % 200 end
    join _v v on v.i = case when g <= 50 then g when g between 5001 and 5003 then g - 4950 when g between 5201 and 6200 then g - 5100
                            when g between 5101 and 5200 then 2001 + g % 100 else 1101 + g % 900 end
    cross join _o o;
  set local session_replication_role = origin;
end $$;

-- Lo que se mide por relación: el heap de `cotizaciones`, cada índice suyo y los de `cotizaciones_aprobadas`.
create temp table _rel as
select c.oid, case when c.oid = 'public.cotizaciones'::regclass then 'heap' else c.relname::text end as nombre from pg_class c
 where c.oid = 'public.cotizaciones'::regclass or c.oid in (select indexrelid from pg_index where indrelid in ('public.cotizaciones'::regclass, 'public.cotizaciones_aprobadas'::regclass));
grant select on _rel to authenticated;
create temp table _med (fase text, caso text, quien text, ms numeric, buffers bigint, bloques jsonb, seq bigint, finales int, filas int);
grant all on _med to authenticated;

-- Una consulta 7 veces (las 2 primeras calientan): la mediana de ms y de buffers, el promedio de lo leído por relación, los recorridos enteros y las llamadas de la última.
create function pg_temp.medir(p_sql text) returns jsonb language plpgsql as $$
declare
  v_plan jsonb; v_ms numeric[] := '{}'; v_buf bigint[] := '{}'; i int; b0 jsonb; b1 jsonb; l0 jsonb; l1 jsonb; s0 bigint; v_seq bigint := 0; v_suma jsonb := '{}'; v_llam jsonb; k text;
  v_heap constant oid := 'public.cotizaciones'::regclass;
begin
  for i in 1 .. 7 loop
    select jsonb_object_agg(r.nombre, pg_stat_get_xact_blocks_fetched(r.oid)) into b0 from _rel r;
    select coalesce(jsonb_object_agg(funcname, calls), '{}') into l0 from pg_stat_xact_user_functions where schemaname = 'public';
    s0 := pg_stat_get_xact_numscans(v_heap);
    execute 'explain (analyze, buffers, format json) ' || p_sql into v_plan;
    select jsonb_object_agg(r.nombre, pg_stat_get_xact_blocks_fetched(r.oid)) into b1 from _rel r;
    select coalesce(jsonb_object_agg(funcname, calls), '{}') into l1 from pg_stat_xact_user_functions where schemaname = 'public';
    v_seq := v_seq + pg_stat_get_xact_numscans(v_heap) - s0;
    continue when i <= 2;
    v_ms := v_ms || (v_plan -> 0 ->> 'Execution Time')::numeric;
    v_buf := v_buf || (coalesce((v_plan -> 0 -> 'Plan' ->> 'Shared Hit Blocks')::bigint, 0) + coalesce((v_plan -> 0 -> 'Plan' ->> 'Shared Read Blocks')::bigint, 0));
    for k in select jsonb_object_keys(b1) loop
      v_suma := v_suma || jsonb_build_object(k, coalesce((v_suma ->> k)::numeric, 0) + (b1 ->> k)::numeric - (b0 ->> k)::numeric);
    end loop;
    select coalesce(jsonb_object_agg(x, coalesce((l1 ->> x)::bigint, 0) - coalesce((l0 ->> x)::bigint, 0)), '{}') into v_llam
      from jsonb_object_keys(l1) x where coalesce((l1 ->> x)::bigint, 0) - coalesce((l0 ->> x)::bigint, 0) > 0;
  end loop;
  return jsonb_build_object('ms', (select percentile_cont(0.5) within group (order by m) from unnest(v_ms) m),
                            'buffers', (select percentile_disc(0.5) within group (order by b) from unnest(v_buf) b),
                            'bloques', (select jsonb_object_agg(key, round(value::numeric / 5, 1)) from jsonb_each_text(v_suma) where value::numeric > 0),
                            'seq', v_seq, 'llamadas', v_llam);
end $$;

create function pg_temp.como(p_quien text) returns void language sql as $$
  select set_config('request.jwt.claim.sub', (select id from _p where clave = p_quien)::text, true),
         set_config('request.jwt.claims', json_build_object('sub', (select id from _p where clave = p_quien), 'role', 'authenticated')::text, true);
$$;

-- Un caso: quién mira y de qué lead (el índice de `_l`).
create function pg_temp.ruta(p_fase text, p_caso text, p_quien text, p_lead int) returns void language plpgsql as $$
declare v_q text; v_m jsonb; v_filas int; v_finales int;
begin
  perform pg_temp.como(p_quien);
  v_q := format('select * from public.cotizaciones_destacadas_del_lead(%L::uuid, %s)', (select id from _l where i = p_lead), current_setting('medir.pagina'));
  execute format('select count(*), count(*) filter (where x.clase = ''final'') from (%s) x', v_q) into v_filas, v_finales;
  v_m := pg_temp.medir(v_q);
  insert into _med values (p_fase, p_caso, p_quien, (v_m ->> 'ms')::numeric, (v_m ->> 'buffers')::bigint, coalesce(v_m -> 'bloques', '{}'), (v_m ->> 'seq')::bigint, v_finales, v_filas);
end $$;

create function pg_temp.fase(p_fase text) returns void language plpgsql as $$
begin
  perform pg_temp.ruta(p_fase, 'caliente', 'duena', 0);
  perform pg_temp.ruta(p_fase, 'de Ana', 'ana', 1);
  perform pg_temp.ruta(p_fase, 'sin destacadas', 'duena', 2);
end $$;
grant execute on all functions in schema pg_temp to authenticated;

-- ---------------------------------------------------------------------------------------------------------------------------------
-- Fase 1: 50.000 cotizaciones; fase 2: 250.000. Las aprobadas: una por vehículo con cotización; del caliente, las de sus finales 31..50 (20) y las de 10 preventas suyas (vehículos 1101..1110).
-- ---------------------------------------------------------------------------------------------------------------------------------
select pg_temp.rellenar(1, 50000);
insert into public.cotizaciones_aprobadas (vehiculo_id, cotizacion_id, origen_id, creado_por, lead_id, monto, moneda)
select distinct on (c.vehiculo_id) c.vehiculo_id, c.id, c.origen_id, c.creado_por, c.lead_id, 1234.5, 'USD'
  from public.cotizaciones c join _v v on v.id = c.vehiculo_id
 where v.i between 31 and 2000 and (v.i > 100 or c.clase = 'final')
 order by c.vehiculo_id, (c.clase = 'final') desc, (v.i between 1101 and 1110 and c.lead_id = (select id from _l where i = 0)) desc, c.creado_en desc;
analyze public.cotizaciones; analyze public.cotizaciones_aprobadas; analyze public.leads;
set local track_functions = 'all';
set local plan_cache_mode = force_generic_plan;
set local role authenticated;
select pg_temp.fase('50.000');
reset role;

select pg_temp.rellenar(50001, 250000);
analyze public.cotizaciones;
do $$ begin
  if (select count(*) from public.cotizaciones) <> 250000 then raise exception 'esperaba 250.000 cotizaciones y hay %', (select count(*) from public.cotizaciones); end if;
end $$;
set local role authenticated;
select pg_temp.fase('250.000');
reset role;

do $$
declare r record; g record; v_fallas text := ''; v_cot numeric; v_c50 numeric; v_c250 numeric; k text; v_tope numeric;
begin
  for r in select * from _med order by fase, caso loop
    select coalesce(sum(value::numeric), 0) into v_cot from jsonb_each_text(r.bloques) where key = 'heap' or (key like 'cotizaciones\_%' and key not like 'cotizaciones\_aprobadas%');
    raise notice 'medicion|Destacadas del lead, % · % · % (ms)|%', r.fase, r.caso, r.quien, round(r.ms, 2);
    raise notice 'medicion|Destacadas del lead, % · % · % (buffers, sin assert)|%', r.fase, r.caso, r.quien, r.buffers;
    raise notice 'medicion|Destacadas del lead, % · % · % (bloques de cotizaciones)|%', r.fase, r.caso, r.quien, v_cot;
    if r.seq > 0 then v_fallas := v_fallas || format(E'\n  %s · %s recorre cotizaciones entera', r.fase, r.caso); end if;
    -- El `case` va a una variable: un `if` termina en el primer `then`.
    v_tope := case r.quien when 'ana' then 100 else 10 end;
    if r.ms > v_tope then v_fallas := v_fallas || format(E'\n  %s · %s: %s ms', r.fase, r.caso, round(r.ms, 1)); end if;
    if v_cot > 150 then v_fallas := v_fallas || format(E'\n  %s · %s: %s bloques de cotizaciones, el presupuesto es 150', r.fase, r.caso, v_cot); end if;
    if r.caso = 'caliente' then
      if r.finales <> 11 or r.filas <> 21 then v_fallas := v_fallas || format(E'\n  %s · caliente: %s finales y %s filas, esperaba 11 y 21', r.fase, r.finales, r.filas); end if;
      foreach k in array array['cotizaciones_lead_finales_idx', 'cotizaciones_aprobadas_lead_idx', 'cotizaciones_pkey'] loop
        if not r.bloques ? k then v_fallas := v_fallas || format(E'\n  %s · caliente no lee %s: %s', r.fase, k, r.bloques); end if;
      end loop;
      for k in select jsonb_object_keys(r.bloques) loop
        if k not in ('heap', 'cotizaciones_lead_finales_idx', 'cotizaciones_pkey', 'cotizaciones_aprobadas_lead_idx', 'cotizaciones_aprobadas_cotizacion_id_key') then
          v_fallas := v_fallas || format(E'\n  %s · caliente lee otro índice: %s', r.fase, k);
        end if;
      end loop;
    elsif r.caso = 'de Ana' and r.finales <> 3 then
      v_fallas := v_fallas || format(E'\n  %s · de Ana: %s finales, esperaba sus 3', r.fase, r.finales);
    elsif r.caso = 'sin destacadas' and r.filas <> 0 then
      v_fallas := v_fallas || format(E'\n  %s · sin destacadas: %s filas', r.fase, r.filas);
    end if;
  end loop;
  for g in select a.caso, a.ms as ms_50, b.ms as ms_250, a.bloques as b_50, b.bloques as b_250
             from _med a join _med b on b.caso = a.caso and a.fase = '50.000' and b.fase = '250.000' where a.quien = 'duena' loop
    select coalesce(sum(value::numeric), 0) into v_c50 from jsonb_each_text(g.b_50) where key in ('heap', 'cotizaciones_lead_finales_idx', 'cotizaciones_pkey');
    select coalesce(sum(value::numeric), 0) into v_c250 from jsonb_each_text(g.b_250) where key in ('heap', 'cotizaciones_lead_finales_idx', 'cotizaciones_pkey');
    if g.ms_250 > greatest(1.5 * g.ms_50, g.ms_50 + 3) then v_fallas := v_fallas || format(E'\n  %s crece con N: %s ms y %s', g.caso, round(g.ms_50, 1), round(g.ms_250, 1)); end if;
    if v_c250 > 1.2 * v_c50 + 20 then v_fallas := v_fallas || format(E'\n  %s crece con N: %s bloques y %s', g.caso, v_c50, v_c250); end if;
  end loop;
  if v_fallas <> '' then raise exception 'Las destacadas del lead rompen su presupuesto:%', v_fallas; end if;
end $$;
rollback;
vacuum public.cotizaciones;
