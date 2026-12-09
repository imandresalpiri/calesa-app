-- Medición de lo que la tarjeta de /leads pide por página (`leads_de_la_pagina(ids)`: las abiertas de quien mira, el dueño, la pista de etapas y
-- los embudos con una abierta) con `:max_leads` ids: `pnpm db:medir:volumen`, contra el Supabase LOCAL con la siembra de volumen (la dueña y Ana
-- de `sembrar.sql`). Todo en una transacción que se revierte.
--
-- El terreno: `:max_leads` leads de la cartera de Ana, cada uno con 12 abiertas de Ana repartidas en sus dos embudos (más que el `limit 10`:
-- duplicadas de antes de «una abierta por embudo», el peor caso), 12 cerradas de Ana y 12 de la dueña; un lead L más con 1.000 abiertas de Ana;
-- y 20.000 de fondo en otros leads.
--
-- Asserta:
--   - Assert 1, el plan (la consulta de la función tal cual, como sentencia preparada con el plan genérico): `Index Scan` por
--     `oportunidades_lead_abiertas_idx`, sin `Seq Scan` de `oportunidades` y sin un `Sort` de más de 10 filas por vuelta;
--   - Assert 2, sobre la llamada real y por relación (`pg_stat_get_xact_blocks_fetched`, el promedio de las 5 calientes): con L en la página, lo leído
--     de `oportunidades` y sus índices es a lo sumo 1,2 × lo de la página sin L + 20 (no crece con las abiertas de un lead), y ningún otro índice
--     de `oportunidades` tiene bloques;
--   - Assert 3, la llamada con la página entera, de Ana y de la dueña, contra la de antes de la pista (sólo abiertas y dueño, la misma
--     página): a lo sumo 1,5 × antes + 10 ms, y nunca más de 100 ms.
-- La guarda: sin `oportunidades_lead_abiertas_idx` el Assert 1 cae («guarda: cae»); si no cayera, «la guarda no muerde».
\set ON_ERROR_STOP 1
\set carga `cat /proc/loadavg`
vacuum public.oportunidades;
begin;
select set_config('medir.carga', :'carga', true), set_config('medir.n', :max_leads::text, true) \g /dev/null

do $$ begin
  if not exists (select 1 from public.perfiles where id = '00000000-0000-0000-0000-0000000000d1') or not exists (select 1 from public.perfiles where id = '00000000-0000-0000-0000-0000000000a1') then
    raise exception 'faltan la dueña y Ana de la siembra de volumen: corre pnpm db:sembrar-volumen (y después pnpm db:reset)';
  end if;
  if transaction_timestamp() = statement_timestamp() then
    raise exception 'la medición tiene que correr dentro de su begin';
  end if;
  raise notice 'nota|Carga (/proc/loadavg) al empezar a medir las tarjetas de /leads: %|', current_setting('medir.carga');
end $$;

-- ---------------------------------------------------------------------------------------------------------------------------------
-- El terreno, como postgres (sin triggers de oportunidades: fijan el estado y la hora)
-- ---------------------------------------------------------------------------------------------------------------------------------
create temp table _p (clave text primary key, id uuid not null);
insert into _p values ('duena', '00000000-0000-0000-0000-0000000000d1'), ('ana', '00000000-0000-0000-0000-0000000000a1');
-- La página: los `n` leads más recientes de la cartera de Ana (dueña de cada uno).
create temp table _pag as
select a.lead_id as id from public.leads_asesores a
 where a.usuario_id = '00000000-0000-0000-0000-0000000000a1' and a.tipo_acceso = 'dueno' and a.revocado_en is null
 order by a.lead_creado_en desc, a.lead_id desc limit current_setting('medir.n')::int;
create temp table _l (id uuid primary key);
do $$
declare v_web uuid := (select id from public.origenes_lead where clave = 'web');
begin
  if (select count(*) from _pag) < current_setting('medir.n')::int then
    raise exception 'Ana tiene menos de % leads en su cartera: la siembra de volumen no está', current_setting('medir.n');
  end if;
  perform public._embudo_defecto_de('00000000-0000-0000-0000-0000000000d1');
  perform public._embudo_defecto_de('00000000-0000-0000-0000-0000000000a1');
  -- El segundo embudo de Ana, para que la pista elija entre dos.
  perform set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000000a1', true);
  set local role authenticated;
  perform public.embudo_crear(gen_random_uuid(), 'Medir postventa');
  reset role;
  insert into public.leads (nombre, telefono_principal, creado_por, origen_lead_id, atributos)
  values ('Medir tarjetas L', '69339101', '00000000-0000-0000-0000-0000000000a1', v_web, '{}');
  insert into _l select id from public.leads where nombre = 'Medir tarjetas L';
end $$;
-- `p_n` oportunidades de `p_quien` en `p_lead`, abiertas o cerradas, alternando sus embudos, cada una con su instante.
create function pg_temp.sembrar(p_quien uuid, p_lead uuid, p_n int, p_abiertas boolean, p_desfase int) returns void language plpgsql as $$
begin
  set local session_replication_role = replica;
  insert into public.oportunidades (lead_id, usuario_id, embudo_id, etapa_id, estado, titulo, moneda, ultima_actividad_en)
  select p_lead, p_quien, e.id, (select se.id from public.embudos_etapas se where se.embudo_id = e.id and se.es_inicial),
         case when p_abiertas then 'abierta' when g % 2 = 0 then 'ganada' else 'cancelada' end::public.estado_oportunidad,
         'Medir ' || g, 'USD', timestamptz '2026-01-01 00:00:00+00' + (g * 3 + p_desfase) * interval '1 minute 7 microseconds'
    from generate_series(1, p_n) g
    join lateral (select x.id from public.embudos x where x.usuario_id = p_quien order by x.es_default desc, x.id
                   offset (g % (select count(*) from public.embudos y where y.usuario_id = p_quien)) limit 1) e on true;
  set local session_replication_role = origin;
end $$;
do $$
declare r record;
begin
  for r in select id, row_number() over (order by id) as k from _pag loop
    perform pg_temp.sembrar('00000000-0000-0000-0000-0000000000a1', r.id, 12, true, r.k::int);
    perform pg_temp.sembrar('00000000-0000-0000-0000-0000000000a1', r.id, 12, false, r.k::int + 1);
    perform pg_temp.sembrar('00000000-0000-0000-0000-0000000000d1', r.id, 12, true, r.k::int + 2);
  end loop;
  perform pg_temp.sembrar('00000000-0000-0000-0000-0000000000a1', (select id from _l), 1000, true, 0);
  -- El fondo: 20.000 en 200 leads fuera de la página, mitad de Ana y mitad de la dueña, la mitad abiertas.
  for r in select l.id, row_number() over (order by l.id) as k from public.leads l
            where l.id not in (select id from _pag) and l.id not in (select id from _l) order by l.id limit 200 loop
    perform pg_temp.sembrar('00000000-0000-0000-0000-0000000000a1', r.id, 25, true, r.k::int);
    perform pg_temp.sembrar('00000000-0000-0000-0000-0000000000a1', r.id, 25, false, r.k::int);
    perform pg_temp.sembrar('00000000-0000-0000-0000-0000000000d1', r.id, 25, true, r.k::int);
    perform pg_temp.sembrar('00000000-0000-0000-0000-0000000000d1', r.id, 25, false, r.k::int);
  end loop;
end $$;
-- L, en la cartera de Ana.
insert into public.leads_asesores (lead_id, usuario_id, tipo_acceso)
select id, '00000000-0000-0000-0000-0000000000a1', 'dueno' from _l
on conflict do nothing;
analyze public.oportunidades;
do $$ begin
  if (select count(*) from public.oportunidades o join _pag p on p.id = o.lead_id
       where o.usuario_id = '00000000-0000-0000-0000-0000000000a1' and o.estado = 'abierta' and o.titulo like 'Medir %') <> 12 * current_setting('medir.n')::int then
    raise exception 'la página debía tener 12 abiertas de Ana por lead';
  end if;
  if (select count(*) from public.oportunidades where titulo like 'Medir %' and lead_id not in (select id from _pag) and lead_id not in (select id from _l)) < 19000 then
    raise exception 'el fondo no llegó a 19.000';
  end if;
end $$;
-- Las relaciones de `oportunidades`: el heap, su TOAST y cada índice.
create temp table _rel as
select c.oid, case when c.oid = 'public.oportunidades'::regclass then 'heap' else c.relname::text end as nombre from pg_class c
 where c.oid = 'public.oportunidades'::regclass or c.oid in (select indexrelid from pg_index where indrelid = 'public.oportunidades'::regclass)
union all select t.reltoastrelid, 'toast' from pg_class t where t.oid = 'public.oportunidades'::regclass and t.reltoastrelid <> 0;
-- Los ids de cada caso: la página, y la página con L en lugar del último.
create temp table _ids (caso text primary key, ids uuid[] not null);
insert into _ids values
  ('pagina', (select array_agg(id order by id) from _pag)),
  ('con_l', (select array_agg(id order by id) from (select id from _pag order by id limit current_setting('medir.n')::int - 1) x) || (select id from _l));
create temp table _med (quien text, caso text, ms numeric, bloques jsonb, total numeric, filas int);
create temp table _plan (fase text, indices jsonb, sort_grande boolean, seq boolean);
grant select on _rel, _p, _ids to authenticated;
grant all on _med, _plan to authenticated;

-- La de antes de la pista (sólo las abiertas y el dueño), para medir lo que la pista suma. Se revierte con todo.
create function public.medir_tarjetas_antes(p_leads uuid[]) returns table (lead_id uuid, oportunidades_abiertas integer, dueno_nombre text)
language sql stable security definer set search_path = '' as $f$
  select l.id,
         (select count(*)::integer
            from (select 1 from public.oportunidades o
                   where o.lead_id = l.id and o.usuario_id = (select auth.uid())
                     and o.estado = 'abierta' and o.eliminado_en is null
                   limit 10) x),
         (select coalesce(nullif(btrim(p.nombre), ''), 'Sin nombre')
            from public.leads_asesores a
            join public.perfiles p on p.id = a.usuario_id
           where a.lead_id = l.id and a.tipo_acceso = 'dueno' and a.revocado_en is null
             and a.usuario_id <> all ((select public._bajas_en_curso())::uuid[])
           limit 1)
    from unnest(p_leads[1:100]) as ids (id)
    join public.leads l on l.id = ids.id
   where (select auth.uid()) is not null
     and public.puede_lead(l.id, 'leads.ver')
$f$;
grant execute on function public.medir_tarjetas_antes(uuid[]) to authenticated;

-- ---------------------------------------------------------------------------------------------------------------------------------
-- Las funciones de medición. Corren como quien las llama (authenticated), con el plan genérico.
-- ---------------------------------------------------------------------------------------------------------------------------------
create function pg_temp.como(p_quien text) returns void language sql as $$
  select set_config('request.jwt.claim.sub', (select id from _p where clave = p_quien)::text, true),
         set_config('request.jwt.claims', json_build_object('sub', (select id from _p where clave = p_quien), 'role', 'authenticated')::text, true);
$$;

-- Una llamada, 7 veces (las 2 primeras calientan): la mediana de ms de las calientes, el promedio de bloques leídos por relación de
-- `oportunidades` y las filas que devolvió.
create function pg_temp.medir(p_quien text, p_caso text, p_funcion text default 'leads_de_la_pagina') returns void language plpgsql as $$
declare v_sql text; v_plan jsonb; v_ms numeric[] := '{}'; i int; b0 jsonb; b1 jsonb; v_suma jsonb := '{}'; k text; v_bloques jsonb;
begin
  perform pg_temp.como(p_quien);
  v_sql := format('select * from public.%I(%L::uuid[])', p_funcion, (select ids from _ids where caso = p_caso));
  for i in 1 .. 7 loop
    select jsonb_object_agg(r.nombre, pg_stat_get_xact_blocks_fetched(r.oid)) into b0 from _rel r;
    execute 'explain (analyze, format json) ' || v_sql into v_plan;
    select jsonb_object_agg(r.nombre, pg_stat_get_xact_blocks_fetched(r.oid)) into b1 from _rel r;
    continue when i <= 2;
    v_ms := v_ms || (v_plan -> 0 ->> 'Execution Time')::numeric;
    for k in select jsonb_object_keys(b1) loop
      v_suma := v_suma || jsonb_build_object(k, coalesce((v_suma ->> k)::numeric, 0) + (b1 ->> k)::numeric - (b0 ->> k)::numeric);
    end loop;
  end loop;
  v_bloques := (select jsonb_object_agg(key, round(value::numeric / 5, 1)) from jsonb_each_text(v_suma));
  insert into _med values (p_quien, p_caso || case when p_funcion = 'leads_de_la_pagina' then '' else '_antes' end, (select percentile_cont(0.5) within group (order by m) from unnest(v_ms) m), v_bloques,
                           (select sum(value::numeric) from jsonb_each_text(v_bloques)), (v_plan -> 0 -> 'Plan' ->> 'Actual Rows')::int);
end $$;

-- El plan de la consulta de la función: su texto tal cual (`prosrc`, con `p_leads` como `$1`), como sentencia preparada con el plan genérico. Corre
-- como postgres, el dueño de la función (corre con sus privilegios), con la sesión de Ana.
create function pg_temp.plan(p_fase text) returns void language plpgsql as $$
declare v_src text; v_plan jsonb; i int;
begin
  perform pg_temp.como('ana');
  v_src := (select prosrc from pg_proc where oid = 'public.leads_de_la_pagina(uuid[])'::regprocedure);
  deallocate all;
  execute 'prepare q_pagina(uuid[]) as ' || replace(v_src, 'p_leads', '$1');
  for i in 1 .. 3 loop
    execute format('explain (analyze, format json) execute q_pagina(%L::uuid[])', (select ids from _ids where caso = 'pagina')) into v_plan;
  end loop;
  if (v_plan -> 0 -> 'Plan' ->> 'Actual Rows')::int <> current_setting('medir.n')::int then
    raise exception 'el plan devolvió % filas y esperaba %', v_plan -> 0 -> 'Plan' ->> 'Actual Rows', current_setting('medir.n');
  end if;
  insert into _plan values (p_fase,
    coalesce((select jsonb_agg(distinct m[1]) from regexp_matches(v_plan::text, '"Index Name": "([^"]+)"', 'g') m), '[]'::jsonb),
    exists (select 1 from jsonb_path_query(v_plan, 'lax $.**') n
             where n ->> 'Node Type' in ('Sort', 'Incremental Sort') and (n ->> 'Actual Rows')::numeric > 10),
    v_plan::text ~ '"Node Type": "Seq Scan"[^{}]*?"Relation Name": "oportunidades"');
  deallocate all;
end $$;
grant execute on all functions in schema pg_temp to authenticated;

create function pg_temp.fallas_del_plan(p_fase text) returns text language plpgsql as $$
declare r record; v_f text := '';
begin
  select * into r from _plan where fase = p_fase;
  if not r.indices ? 'oportunidades_lead_abiertas_idx' then v_f := v_f || format(E'\n  no camina oportunidades_lead_abiertas_idx: %s', r.indices); end if;
  if r.seq then v_f := v_f || E'\n  recorre oportunidades entera (Seq Scan)'; end if;
  if r.sort_grande then v_f := v_f || E'\n  ordena más de 10 filas por vuelta (Sort)'; end if;
  return v_f;
end $$;

-- ---------------------------------------------------------------------------------------------------------------------------------
-- Medir y asertar
-- ---------------------------------------------------------------------------------------------------------------------------------
set local plan_cache_mode = force_generic_plan;
select pg_temp.plan('hoy');
set local role authenticated;
select pg_temp.medir('ana', 'pagina');
select pg_temp.medir('ana', 'con_l');
select pg_temp.medir('duena', 'pagina');
select pg_temp.medir('ana', 'pagina', 'medir_tarjetas_antes');
select pg_temp.medir('duena', 'pagina', 'medir_tarjetas_antes');
reset role;
do $$
declare
  r record; v_f text := pg_temp.fallas_del_plan('hoy'); v_sin numeric; v_con numeric; v_otro text; v_n int := current_setting('medir.n')::int;
  v_antes numeric;
  c_caso constant jsonb := jsonb_build_object('pagina', format('página de %s', current_setting('medir.n')),
                                              'con_l', 'página con un lead de 1.000 abiertas',
                                              'pagina_antes', format('página de %s, antes de la pista', current_setting('medir.n')));
begin
  for r in select * from _med order by quien, caso loop
    raise notice 'medicion|Tarjetas de /leads · % · % (ms)|%', case r.quien when 'ana' then 'Ana' else 'la dueña' end, c_caso ->> r.caso, round(r.ms, 2);
    raise notice 'medicion|Tarjetas de /leads · % · % (bloques de oportunidades)|%', case r.quien when 'ana' then 'Ana' else 'la dueña' end,
      c_caso ->> r.caso, round(r.total, 1);
    if r.filas <> v_n then v_f := v_f || format(E'\n  %s/%s: devolvió %s filas y esperaba %s', r.quien, r.caso, r.filas, v_n); end if;
    -- Assert 3: lo que la pista suma a la llamada de antes, y un techo.
    if r.caso <> 'pagina_antes' then
      select ms into v_antes from _med where quien = r.quien and caso = 'pagina_antes';
      if r.ms > 1.5 * v_antes + 10 then
        v_f := v_f || format(E'\n  %s/%s: %s ms, y la de antes de la pista %s ms (tope: 1,5 × antes + 10)', r.quien, r.caso, round(r.ms, 1), round(v_antes, 1));
      end if;
      if r.ms > 100 then v_f := v_f || format(E'\n  %s/%s: %s ms, el techo es 100', r.quien, r.caso, round(r.ms, 1)); end if;
    end if;
    for v_otro in select k from jsonb_object_keys(r.bloques) k where k not in ('heap', 'toast', 'oportunidades_lead_abiertas_idx', 'oportunidades_pkey') loop
      if (r.bloques ->> v_otro)::numeric > 0 then v_f := v_f || format(E'\n  %s/%s: leyó %s (%s bloques)', r.quien, r.caso, v_otro, r.bloques ->> v_otro); end if;
    end loop;
  end loop;
  select total into v_sin from _med where quien = 'ana' and caso = 'pagina';
  select total into v_con from _med where quien = 'ana' and caso = 'con_l';
  if v_con > 1.2 * v_sin + 20 then v_f := v_f || format(E'\n  crece con las abiertas de un lead: %s bloques sin L y %s con L', v_sin, v_con); end if;
  for r in select * from _plan loop
    raise notice 'nota|Plan de la página: % |', r.indices;
  end loop;
  if v_f <> '' then raise exception 'Las tarjetas de /leads rompen su presupuesto:%', v_f; end if;
end $$;

-- La guarda: sin el parcial de las abiertas, el Assert 1 tiene que caer.
drop index public.oportunidades_lead_abiertas_idx;
analyze public.oportunidades;
select pg_temp.plan('sin');
do $$
declare v_sin text := pg_temp.fallas_del_plan('sin');
begin
  if v_sin !~ 'no camina' then raise exception 'la guarda no muerde: sin el parcial la página cumple (fallas:%)', coalesce(nullif(v_sin, ''), ' ninguna'); end if;
  raise notice 'nota|guarda: cae (sin oportunidades_lead_abiertas_idx: %)|', replace(split_part(trim(both E'\n' from v_sin), E'\n', 1), '|', '/');
end $$;
rollback;
vacuum public.oportunidades;
