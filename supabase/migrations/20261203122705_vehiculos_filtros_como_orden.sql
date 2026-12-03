-- «Ordenar» en /vehiculos (docs/GLOSARIO.md › «Modo de los filtros»): el inventario sabe traer también el resto, los que no cumplen los filtros. La página hace dos
-- lecturas por cursor (src/shared/lib/filtros/tramos.ts): un `order by` por «cumple» no tendría índice y ordenaría el origen entero. `p_cumplen` va al final y nulo es lo de
-- siempre, para todos los llamadores. La búsqueda y `situacion_fuera_de` (la de siempre: sin las no ganadas) acotan los dos tramos; el origen, la papelera y la RLS, también.
drop function public.vehiculos_inventario(uuid, integer, jsonb, timestamptz, uuid, boolean, text, smallint);
drop function public._vehiculos_inventario_sql(jsonb, text, text, text, smallint);

-- ---------------------------------------------------------------------------------------------------
-- El armador del texto.
-- ---------------------------------------------------------------------------------------------------
create function public._vehiculos_inventario_sql(p_filtros jsonb, p_rutas text, p_sentido text, p_orden text default 'reciente', p_tramo smallint default null,
  p_cumplen boolean default null)
returns text language plpgsql stable set search_path = '' as $_$
declare
  v_cols constant text := 'v.id, v.numero, v.origen_id, v.titulo, v.marca, v.modelo, v.anio, v.vin, v.lote, v.plataforma, v.url_origen, v.precio, v.precio_negociable, '
    || 'v.acepta_permuta, v.placado, v.kilometraje, v.categoria_id, v.fase_id, v.atributos, v.lead_id, v.publicado_web, v.destacado_web, v.precio_web, v.precio_web_hasta, '
    || 'v.precio_web_nota, v.creado_por, v.creado_en, v.actualizado_en, v.estado_subasta, v.situacion, v.cierre_subasta_en';
  v_f jsonb := coalesce(p_filtros, '[]'::jsonb);
  v_d text; v_cursor text; v_pred text := ''; v_rutas text; v_sit integer; v_preds text[]; v_p text; v_ramas text[] := '{}'::text[]; k integer; v_resto boolean;
  -- Por el cierre: qué tramos puede traer cada rama ('0', '1', '2' en un texto), y lo de cada tramo.
  v_cierre boolean := false; v_tramos text[]; v_desde integer; v_hasta integer; v_tp text; v_c text; v_o text; v_a text; v_b text;
  -- El resto (`p_cumplen` falso): lo que ordena, junto, para negarlo entero.
  v_orden text;
begin
  if p_rutas is null or p_rutas not in ('origen', 'propios') or p_sentido is null or p_sentido not in ('primera', 'siguiente', 'anterior') then
    raise exception 'La forma del inventario no es válida.' using errcode = '22023', hint = 'forma';
  end if;
  if p_orden is null or p_orden not in ('reciente', 'cierre') then
    raise exception 'El orden del inventario no es válido.' using errcode = '22023', hint = 'orden';
  end if;
  -- El tramo sólo con un cursor del cierre, y entonces es obligatorio.
  if (p_tramo is not null) <> (p_orden = 'cierre' and p_sentido <> 'primera') or p_tramo not between 0 and 2 then
    raise exception 'El cursor del inventario está incompleto.' using errcode = '22023', hint = 'cursor';
  end if;
  perform public._vehiculos_inventario_validar(v_f);
  for i in 0 .. jsonb_array_length(v_f) - 1 loop
    if p_cumplen is false and v_f -> i ->> 'tipo' not in ('busqueda', 'situacion_fuera_de') then
      -- «Situación», en un solo `or` (sin partirla en rutas): lo que no está en ninguna de las pedidas es una sola rama.
      v_orden := concat_ws(' and ', v_orden, public._vehiculos_inventario_condicion(v_f -> i ->> 'tipo', case v_f -> i ->> 'tipo' when 'situacion_en' then null else v_f -> i ->> 'columna' end, i, v_f -> i));
    elsif v_f -> i ->> 'tipo' = 'situacion_en' then
      v_sit := i;
    else
      v_cierre := v_cierre or v_f -> i ->> 'tipo' = 'cierre_entre';
      v_pred := v_pred || ' and ' || public._vehiculos_inventario_condicion(v_f -> i ->> 'tipo', v_f -> i ->> 'columna', i, v_f -> i);
    end if;
  end loop;
  if p_cumplen is false then
    -- El complemento exacto: `is not true` y no `not`, que perdería a los que no tienen el dato (sin año, sin fase, sin el atributo). El resto de ningún filtro es nada.
    v_pred := v_pred || coalesce(' and ((' || v_orden || ') is not true)', ' and false');
  end if;
  -- «Situación» (a lo sumo una, lo validó): con una sola rama, su predicado va con los demás; con varias, una ruta completa por rama (`union all`, cada una con su `order by … limit`).
  -- Al lado, los tramos del cierre que puede traer cada rama: una situación propia es un valor cerrado (lo validó) y nunca entra al texto; sólo poda ramas que darían
  -- vacío y recorrerían un índice en vano.
  v_preds := array[v_pred];
  v_tramos := array['012'];
  if p_cumplen is false and (select count(*) = 1 and bool_and(c ->> 'tipo' = 'situacion_en' and c -> 'situaciones' = '["en_subasta"]' and c -> 'fases' = '[]' and c -> 'sinFase' = 'false')
                               from jsonb_array_elements(v_f) c where c ->> 'tipo' not in ('busqueda', 'situacion_fuera_de')) then
    -- El resto de «Todas las vivas» no tiene vivas: sin la poda, recorrería todos sus índices para descartarlas.
    v_tramos := array['2'];
  end if;
  if v_sit is not null then
    k := jsonb_array_length(v_f -> v_sit -> 'situaciones');
    v_resto := jsonb_array_length(v_f -> v_sit -> 'fases') > 0 or (v_f -> v_sit ->> 'sinFase')::boolean;
    if k + (v_resto::integer) <= 1 then
      v_preds := array[v_pred || ' and ' || public._vehiculos_inventario_condicion('situacion_en', null, v_sit, v_f -> v_sit)];
      v_tramos := array[case when v_f -> v_sit -> 'situaciones' ->> 0 = 'en_subasta' then '01' else '2' end];
    else
      v_preds := '{}'; v_tramos := '{}';
      for i in 0 .. k - 1 loop
        v_preds := v_preds || (v_pred || ' and ' || public._vehiculos_inventario_condicion('situacion_en', 'p' || i, v_sit, v_f -> v_sit));
        v_tramos := v_tramos || case when v_f -> v_sit -> 'situaciones' ->> i = 'en_subasta' then '01' else '2' end;
      end loop;
      if v_resto then
        v_preds := v_preds || (v_pred || ' and ' || public._vehiculos_inventario_condicion('situacion_en', 'resto', v_sit, v_f -> v_sit));
        v_tramos := v_tramos || '2'::text;
      end if;
    end if;
  end if;
  v_d := case p_sentido when 'anterior' then 'asc' else 'desc' end;
  v_cursor := case p_sentido when 'siguiente' then ' and (v.creado_en, v.id) < ($5, $6)' when 'anterior' then ' and (v.creado_en, v.id) > ($5, $6)' else '' end;
  -- `reciente`: una pasada sin tramo (-1). `cierre`: un tramo por pasada; hacia adelante, el del cursor y los que siguen; hacia atrás, el del cursor y los de antes.
  v_desde := case when p_orden = 'reciente' then -1 when p_sentido = 'siguiente' then p_tramo else 0 end;
  v_hasta := case when p_orden = 'reciente' then -1 when p_sentido = 'anterior' then p_tramo else 2 end;
  for i in 1 .. cardinality(v_preds) loop
    v_p := v_preds[i];
    for t in v_desde .. v_hasta loop
      if t = -1 then
        v_tp := ''; v_c := v_cursor; v_o := format('v.creado_en %1$s, v.id %1$s', v_d);
      else
        -- Una ventana (`cierre_entre`) sólo trae vivas con fecha.
        continue when position(t::text in v_tramos[i]) = 0 or v_cierre and t > 0;
        -- Los tramos, como `tramoDelCierre()` de src/modules/vehiculos/entities/cursor-del-cierre.ts (si se separan, el cursor saltea filas). La situación, literal:
        -- el 0 por vehiculos_subasta_viva_cierre_idx, el 1 por vehiculos_subasta_viva_sin_fecha_idx, el 2 por vehiculos_origen_listado_idx.
        v_tp := case t when 0 then ' and v.situacion = ''en_subasta'' and v.cierre_subasta_en is not null'
                       when 1 then ' and v.situacion = ''en_subasta'' and v.cierre_subasta_en is null'
                       else ' and v.situacion = any (array[''sin_resolver'', ''no_ganada'', ''fase''])' end;
        -- El cursor, sólo en su tramo: en el 0 es el cierre; en los otros, el alta.
        v_c := case when t <> p_tramo or p_tramo is null then ''
                    when t = 0 then case p_sentido when 'siguiente' then ' and (v.cierre_subasta_en, v.id) > ($5, $6)' else ' and (v.cierre_subasta_en, v.id) < ($5, $6)' end
                    else v_cursor end;
        v_o := case when t = 0 then format('v.cierre_subasta_en %1$s, v.id %1$s', case p_sentido when 'anterior' then 'desc' else 'asc' end)
                    else format('v.creado_en %1$s, v.id %1$s', v_d) end;
      end if;
      if p_rutas = 'origen' then
        -- R1: el índice del origen (o el de su tramo).
        v_ramas := v_ramas || format('(select %s, public.limpieza_el(v) as limpieza_el, false as releer from public.vehiculos v where v.origen_id = $2 and v.eliminado_en is null%s%s%s '
          || 'order by %s limit $3)', v_cols, v_c, v_p, v_tp, v_o);
      else
        -- R2: lo que creó quien mira, vehiculos_creador_idx. R3: su cartera que crearon otros (o nadie: `creado_por` admite nulo), un lateral por lead sobre vehiculos_lead_id_idx.
        v_ramas := v_ramas || format('(select %1$s, public.limpieza_el(v) as limpieza_el, false as releer from public.vehiculos v where v.creado_por = $4 and v.origen_id = $2 '
          || 'and v.eliminado_en is null%2$s%3$s%5$s order by %4$s limit $3) '
          || 'union all (select x.* from public.mis_leads() m (lead_id) cross join lateral (select %1$s, null::date as limpieza_el, true as releer from public.vehiculos v '
          || 'where v.lead_id = m.lead_id and v.origen_id = $2 '
          || 'and v.creado_por is distinct from $4 and v.eliminado_en is null%2$s%3$s%5$s order by %4$s limit $3) x)', v_cols, v_c, v_p, v_o, v_tp);
      end if;
    end loop;
  end loop;
  if cardinality(v_ramas) = 0 then
    -- Todo podado (una ventana con «Sin resolver», o un cursor más allá del último tramo): ninguna fila.
    v_ramas := array[format('(select %s, null::date as limpieza_el, false as releer from public.vehiculos v where false)', v_cols)];
  end if;
  v_rutas := array_to_string(v_ramas, ' union all ');
  if p_orden = 'reciente' then
    -- `limpieza_el` se calcula sobre la fila que la ruta ya leyó bajo la RLS: releerla por id paga otra pasada de la policy (sus InitPlans y un en_cartera por fila; Beto
    -- 10,3 → 8,6 ms, S0'' del 4.16-2a). R1 y R2 cortan en n + 1 antes de proyectar; R3 emite lo de toda la cartera, así que relee sólo las filas de la página, con una
    -- subconsulta escalar dentro de un `case` (sólo se evalúa si `releer`; una lateral con `where f.releer` relee igual). La portada, sólo para la página.
    return format('select %3$s, case when f.releer then (select public.limpieza_el(w) from public.vehiculos w where w.id = f.id) else f.limpieza_el end, p.ruta_miniatura '
      || 'from (select * from (%1$s) u order by u.creado_en %2$s, u.id %2$s limit $3) f '
      || 'left join lateral (select i.ruta_miniatura from public.vehiculos_imagenes i where i.vehiculo_id = f.id and i.es_portada limit 1) p on true '
      || 'order by f.creado_en %2$s, f.id %2$s', v_rutas, v_d, replace(v_cols, 'v.', 'f.'));
  end if;
  -- Por el cierre, afuera: el tramo y, dentro de él, su clave (el cierre ascendente en el 0; el alta descendente en los otros). Hacia atrás, todo al revés.
  v_a := case p_sentido when 'anterior' then 'desc' else 'asc' end;
  v_b := case p_sentido when 'anterior' then 'asc' else 'desc' end;
  return format('select %3$s, case when f.releer then (select public.limpieza_el(w) from public.vehiculos w where w.id = f.id) else f.limpieza_el end, p.ruta_miniatura '
    || 'from (select * from (%1$s) u order by %2$s limit $3) f '
    || 'left join lateral (select i.ruta_miniatura from public.vehiculos_imagenes i where i.vehiculo_id = f.id and i.es_portada limit 1) p on true '
    || 'order by %4$s', v_rutas,
    replace(format('(case when ¤.situacion = ''en_subasta'' and ¤.cierre_subasta_en is not null then 0 when ¤.situacion = ''en_subasta'' then 1 else 2 end) %1$s, '
      || 'case when ¤.situacion = ''en_subasta'' and ¤.cierre_subasta_en is not null then ¤.cierre_subasta_en end %1$s, '
      || 'case when ¤.situacion = ''en_subasta'' and ¤.cierre_subasta_en is not null then ¤.id end %1$s, '
      || 'case when not (¤.situacion = ''en_subasta'' and ¤.cierre_subasta_en is not null) then ¤.creado_en end %2$s, '
      || 'case when not (¤.situacion = ''en_subasta'' and ¤.cierre_subasta_en is not null) then ¤.id end %2$s', v_a, v_b), '¤', 'u'),
    replace(v_cols, 'v.', 'f.'),
    replace(format('(case when ¤.situacion = ''en_subasta'' and ¤.cierre_subasta_en is not null then 0 when ¤.situacion = ''en_subasta'' then 1 else 2 end) %1$s, '
      || 'case when ¤.situacion = ''en_subasta'' and ¤.cierre_subasta_en is not null then ¤.cierre_subasta_en end %1$s, '
      || 'case when ¤.situacion = ''en_subasta'' and ¤.cierre_subasta_en is not null then ¤.id end %1$s, '
      || 'case when not (¤.situacion = ''en_subasta'' and ¤.cierre_subasta_en is not null) then ¤.creado_en end %2$s, '
      || 'case when not (¤.situacion = ''en_subasta'' and ¤.cierre_subasta_en is not null) then ¤.id end %2$s', v_a, v_b), '¤', 'f'));
end $_$;
revoke all on function public._vehiculos_inventario_sql(jsonb, text, text, text, smallint, boolean) from public, anon;
grant execute on function public._vehiculos_inventario_sql(jsonb, text, text, text, smallint, boolean) to authenticated, service_role;
comment on function public._vehiculos_inventario_sql(jsonb, text, text, text, smallint, boolean) is 'El texto de la consulta de vehiculos_inventario(): las rutas, el sentido, el orden (reciente, o cierre por tramos con el tramo del cursor) y los predicados; con p_cumplen falso, los que no cumplen los filtros (la búsqueda y situacion_fuera_de acotan igual); depende sólo de la forma del pedido y ningún valor entra al texto. Invocadora; no lee tablas.';

-- ---------------------------------------------------------------------------------------------------
-- La página.
-- ---------------------------------------------------------------------------------------------------
create function public.vehiculos_inventario(p_origen uuid, p_tamano integer default null, p_filtros jsonb default '[]', p_cursor_en timestamptz default null,
  p_cursor_id uuid default null, p_hacia_atras boolean default false, p_orden text default 'reciente', p_cursor_tramo smallint default null, p_cumplen boolean default null)
returns table (id uuid, numero bigint, origen_id uuid, titulo text, marca text, modelo text, anio smallint, vin text, lote text, plataforma text, url_origen text,
  precio numeric, precio_negociable boolean, acepta_permuta boolean, placado boolean, kilometraje integer, categoria_id uuid, fase_id uuid,
  atributos jsonb, lead_id uuid, publicado_web boolean, destacado_web boolean, precio_web numeric, precio_web_hasta numeric, precio_web_nota text,
  creado_por uuid, creado_en timestamptz, actualizado_en timestamptz, estado_subasta public.estado_subasta, situacion text,
  cierre_subasta_en timestamptz, limpieza_el date, portada_ruta text)
language plpgsql stable set search_path = '' as $$
declare
  -- MAXIMO_DE_PAGINA_DE_VEHICULOS (src/modules/vehiculos/entities/vehiculo.ts), más una para saber si hay otra.
  v_n integer := public._acotar_pagina(p_tamano, 100, 100) + 1;
  v_uid uuid := (select auth.uid());
  v_filtros jsonb := coalesce(p_filtros, '[]'::jsonb);
  v_rutas text; v_sentido text; v_sql text;
begin
  if p_origen is null then
    raise exception 'Falta el origen del inventario.' using errcode = '22023', hint = 'origen';
  end if;
  if (p_cursor_en is null) <> (p_cursor_id is null) then
    raise exception 'El cursor del inventario está incompleto.' using errcode = '22023', hint = 'cursor';
  end if;
  v_sentido := case when p_cursor_en is null then 'primera' when p_hacia_atras then 'anterior' else 'siguiente' end;
  if p_origen = any (public.origenes_con_alcance('vehiculos.ver', 'todos')) then
    v_rutas := 'origen';
  elsif p_origen = any (public.origenes_con_alcance('vehiculos.ver', 'propios')) then
    -- Con más de 5.000 leads en la cartera, lo de hoy: el origen, y la RLS pregunta en_cartera() por fila.
    v_rutas := case when public.leads_cartera_corta() then 'propios' else 'origen' end;
  end if;
  -- Los filtros, el orden y el tramo se validan también sin ruta: un pedido que no vale falla igual para todos.
  v_sql := public._vehiculos_inventario_sql(v_filtros, coalesce(v_rutas, 'origen'), v_sentido, p_orden, p_cursor_tramo, p_cumplen);
  if v_rutas is null then
    return;
  end if;
  return query execute v_sql using v_filtros, p_origen, v_n, v_uid, p_cursor_en, p_cursor_id;
end $$;
revoke all on function public.vehiculos_inventario(uuid, integer, jsonb, timestamptz, uuid, boolean, text, smallint, boolean) from public, anon;
grant execute on function public.vehiculos_inventario(uuid, integer, jsonb, timestamptz, uuid, boolean, text, smallint, boolean) to authenticated, service_role;
comment on function public.vehiculos_inventario(uuid, integer, jsonb, timestamptz, uuid, boolean, text, smallint, boolean) is 'Una página del inventario de un origen, de lo más nuevo a lo más viejo (creado_en desc, id desc) o por el cierre más próximo, por tramos (p_orden = cierre: las vivas con fecha por su cierre, las vivas sin fecha y las demás por alta; el cursor lleva su tramo), por cursor (hacia atrás, en orden inverso), con los filtros del layout (Condicion[]) y, por fila, limpieza_el, la portada, el estado de la subasta, la situación y el cierre de la subasta viva. p_cumplen parte el inventario en dos: nulo o verdadero, los que cumplen los filtros; falso, el resto (la búsqueda y situacion_fuera_de acotan los dos). Corre como quien la llama: la RLS decide qué se ve; cada ruta (el origen, lo creado, la cartera de mis_leads()) y cada tramo van por su índice con su propio limit. Lo miden supabase/tests/medir-vehiculos-inventario.sql, medir-vehiculos-inventario-cierre.sql y medir-vehiculos-inventario-ordenar.sql.';
