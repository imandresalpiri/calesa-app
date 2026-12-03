-- «Ordenar» en /cotizaciones (docs/GLOSARIO.md › «Modo de los filtros»): las tres lecturas del listado saben traer también el resto, lo que no cumple la
-- clase ni «mías». La página hace dos lecturas por cursor (src/shared/lib/filtros/tramos.ts): un `order by` por «cumple» no tendría índice y ordenaría la
-- tabla entera. `p_cumplen` va al final y nulo es lo de siempre, para todos los llamadores; origen, vehículo, lead y texto acotan los dos tramos.
-- ---------------------------------------------------------------------------------------------------
-- Las filas sueltas.
-- ---------------------------------------------------------------------------------------------------
drop function public.cotizaciones_listado(integer, uuid, public.clase_cotizacion, boolean, uuid, timestamptz, uuid, boolean, uuid);
create function public.cotizaciones_listado(p_tamano integer, p_origen uuid default null, p_clase public.clase_cotizacion default null, p_mias boolean default false,
  p_vehiculo uuid default null, p_cursor_en timestamptz default null, p_cursor_id uuid default null, p_hacia_atras boolean default false,
  p_lead uuid default null, p_cumplen boolean default null)
returns table (id uuid, numero bigint, origen_id uuid, lead_id uuid, vehiculo_id uuid, creado_por uuid, clase public.clase_cotizacion,
  estado public.estado_cotizacion, titulo text, total_base numeric, moneda_mostrar character, creado_en timestamptz, vence_el date, vencida boolean, privada boolean)
language plpgsql stable set search_path = '' as $$
#variable_conflict use_column
declare
  -- MAXIMO_DE_PAGINA_DE_COTIZACIONES (src/modules/cotizaciones/entities/listado/listado.ts) por defecto; hasta 100, lo medido; más una para saber si hay otra.
  v_n integer := public._acotar_pagina(p_tamano, 50, 100) + 1;
  v_uid uuid := (select auth.uid());
  v_t uuid[] := public.origenes_con_alcance('cotizaciones.ver', 'todos');
  v_p uuid[] := public.origenes_con_alcance('cotizaciones.ver', 'propios');
  -- Qué tramo se pide (`p_cumplen`): nulo o verdadero, lo que cumple la clase y «mías»; falso, el resto. El resto de la clase sola es la otra clase (el enum
  -- tiene dos valores), por sus mismas rutas; con «mías», se recorre todo y `v_resto` quita lo que cumple.
  v_resto boolean := p_cumplen is false and coalesce(p_mias, false);
  v_mias boolean := coalesce(p_mias, false) and not v_resto;
  v_clase public.clase_cotizacion := case when p_cumplen is distinct from false then p_clase when v_resto then null
                                          when p_clase = 'final' then 'preventa' when p_clase = 'preventa' then 'final' end;
  v_clases public.clase_cotizacion[] := case when v_clase is null then enum_range(null::public.clase_cotizacion) else array[v_clase] end;
  v_mias_en uuid[]; v_ver uuid[]; v_zona text; v_dias integer; v_hoy date;
  -- Con el lead, la ruta es la del lead y el vehículo, si llega, es un filtro sobre sus filas (4.17-4a).
  v_final boolean := v_clase is not distinct from 'final'; v_por_lead boolean := p_lead is not null; v_por_vehiculo boolean := p_vehiculo is not null and p_lead is null; v_todos boolean;
  v_listado boolean; v_finales boolean; v_por_origen boolean; v_origen_finales boolean; v_propias boolean; v_cartera boolean;
begin
  if (p_cursor_en is null) <> (p_cursor_id is null) then
    raise exception 'El cursor del listado está incompleto.' using errcode = '22023', hint = 'cursor';
  end if;
  -- El resto de ningún filtro es nada.
  if p_cumplen is false and p_clase is null and not coalesce(p_mias, false) then
    return;
  end if;
  v_p := array(select x from unnest(v_p) x where x <> all (v_t));
  if p_origen is not null then
    v_t := case when p_origen = any (v_t) then array[p_origen] else '{}' end;
    v_p := case when p_origen = any (v_p) then array[p_origen] else '{}' end;
    v_todos := false;
  else
    v_todos := cardinality(v_t) > 0 and not exists (select 1 from public.origenes o where o.id <> all (v_t));
  end if;
  v_ver := v_t || v_p;
  v_mias_en := case when v_mias then v_ver else v_p end;
  -- La clase nunca es columna de un índice (`enum_eq` no es leakproof: bajo la RLS no sería condición de índice): la final va por sus parciales, con `'final'` literal.
  v_listado := not v_mias and not v_por_vehiculo and not v_por_lead and v_todos and not v_final;
  v_finales := not v_mias and not v_por_vehiculo and not v_por_lead and v_todos and v_final;
  v_por_origen := not v_mias and not v_por_vehiculo and not v_por_lead and not v_todos and cardinality(v_t) > 0 and not v_final;
  v_origen_finales := not v_mias and not v_por_vehiculo and not v_por_lead and not v_todos and cardinality(v_t) > 0 and v_final;
  -- Lo propio no está en el resto de «mías» sin clase: no se recorre para descartarlo entero.
  v_propias := not v_por_vehiculo and not v_por_lead and cardinality(v_mias_en) > 0 and not (v_resto and p_clase is null);
  v_cartera := not v_mias and not v_por_vehiculo and not v_por_lead and cardinality(v_p) > 0;
  select e.zona_horaria, e.vigencia_dias into v_zona, v_dias from public.ajustes_empresa e where e.id = 1;
  v_hoy := (now() at time zone v_zona)::date;

  if p_cursor_en is null then
    return query
    with filas as (
      (select c.id, c.numero, c.origen_id, c.lead_id, c.vehiculo_id, c.creado_por, c.clase, c.estado, c.titulo, c.total_base, c.moneda_mostrar, c.creado_en, c.privada
         from public.cotizaciones c where v_listado and c.clase = any (v_clases) and (not v_resto or c.creado_por <> v_uid or c.clase <> p_clase) order by c.creado_en desc, c.id desc limit v_n)  -- cotizaciones_listado_idx
      union all
      (select c.id, c.numero, c.origen_id, c.lead_id, c.vehiculo_id, c.creado_por, c.clase, c.estado, c.titulo, c.total_base, c.moneda_mostrar, c.creado_en, c.privada
         from public.cotizaciones c where v_finales and c.eliminado_en is null and c.clase = 'final' order by c.creado_en desc, c.id desc limit v_n)  -- cotizaciones_finales_idx
      union all
      (select x.* from unnest(v_t) o (id) cross join lateral (
         select c.id, c.numero, c.origen_id, c.lead_id, c.vehiculo_id, c.creado_por, c.clase, c.estado, c.titulo, c.total_base, c.moneda_mostrar, c.creado_en, c.privada
           from public.cotizaciones c where c.origen_id = o.id and c.clase = any (v_clases) and (not v_resto or c.creado_por <> v_uid or c.clase <> p_clase) order by c.creado_en desc, c.id desc limit v_n) x  -- cotizaciones_origen_creado_idx
        where v_por_origen)
      union all
      (select x.* from unnest(v_t) o (id) cross join lateral (
         select c.id, c.numero, c.origen_id, c.lead_id, c.vehiculo_id, c.creado_por, c.clase, c.estado, c.titulo, c.total_base, c.moneda_mostrar, c.creado_en, c.privada
           from public.cotizaciones c where c.origen_id = o.id and c.eliminado_en is null and c.clase = 'final' order by c.creado_en desc, c.id desc limit v_n) x  -- cotizaciones_origen_finales_idx
        where v_origen_finales)
      union all
      (select c.id, c.numero, c.origen_id, c.lead_id, c.vehiculo_id, c.creado_por, c.clase, c.estado, c.titulo, c.total_base, c.moneda_mostrar, c.creado_en, c.privada
         from public.cotizaciones c where v_propias and c.creado_por = v_uid and c.origen_id = any (v_mias_en) and c.clase = any (v_clases) and (not v_resto or c.creado_por <> v_uid or c.clase <> p_clase)
        order by c.creado_en desc, c.id desc limit v_n)  -- cotizaciones_creador_idx
      union all
      (select x.* from public.mis_leads() m (lead_id) cross join lateral (
         select c.id, c.numero, c.origen_id, c.lead_id, c.vehiculo_id, c.creado_por, c.clase, c.estado, c.titulo, c.total_base, c.moneda_mostrar, c.creado_en, c.privada
           from public.cotizaciones c where c.lead_id = m.lead_id and c.creado_por <> v_uid and c.origen_id = any (v_p) and c.clase = any (v_clases) and (not v_resto or c.creado_por <> v_uid or c.clase <> p_clase)
          order by c.creado_en desc, c.id desc limit v_n) x  -- cotizaciones_lead_creado_idx
        where v_cartera)
      union all
      (select c.id, c.numero, c.origen_id, c.lead_id, c.vehiculo_id, c.creado_por, c.clase, c.estado, c.titulo, c.total_base, c.moneda_mostrar, c.creado_en, c.privada
         from public.cotizaciones c where v_por_vehiculo and c.vehiculo_id = p_vehiculo and c.origen_id = any (v_ver) and c.clase = any (v_clases) and (not v_resto or c.creado_por <> v_uid or c.clase <> p_clase)
          and (not v_mias or c.creado_por = v_uid) order by c.creado_en desc, c.id desc limit v_n)  -- cotizaciones_vehiculo_creado_idx
      union all
      (select c.id, c.numero, c.origen_id, c.lead_id, c.vehiculo_id, c.creado_por, c.clase, c.estado, c.titulo, c.total_base, c.moneda_mostrar, c.creado_en, c.privada
         from public.cotizaciones c where v_por_lead and c.lead_id = p_lead and c.origen_id = any (v_ver) and c.clase = any (v_clases) and (not v_resto or c.creado_por <> v_uid or c.clase <> p_clase)
          and (not v_mias or c.creado_por = v_uid) and (p_vehiculo is null or c.vehiculo_id = p_vehiculo) order by c.creado_en desc, c.id desc limit v_n)  -- cotizaciones_lead_creado_idx
    )
    select f.id, f.numero, f.origen_id, f.lead_id, f.vehiculo_id, f.creado_por, f.clase, f.estado, f.titulo, f.total_base, f.moneda_mostrar, f.creado_en,
           (f.creado_en at time zone v_zona)::date + v_dias, (f.creado_en at time zone v_zona)::date + v_dias < v_hoy, f.privada
      from filas f order by f.creado_en desc, f.id desc limit v_n;
  elsif not p_hacia_atras then
    return query
    with filas as (
      (select c.id, c.numero, c.origen_id, c.lead_id, c.vehiculo_id, c.creado_por, c.clase, c.estado, c.titulo, c.total_base, c.moneda_mostrar, c.creado_en, c.privada
         from public.cotizaciones c where v_listado and c.clase = any (v_clases) and (not v_resto or c.creado_por <> v_uid or c.clase <> p_clase) and (c.creado_en, c.id) < (p_cursor_en, p_cursor_id) order by c.creado_en desc, c.id desc limit v_n)
      union all
      (select c.id, c.numero, c.origen_id, c.lead_id, c.vehiculo_id, c.creado_por, c.clase, c.estado, c.titulo, c.total_base, c.moneda_mostrar, c.creado_en, c.privada
         from public.cotizaciones c where v_finales and c.eliminado_en is null and c.clase = 'final' and (c.creado_en, c.id) < (p_cursor_en, p_cursor_id) order by c.creado_en desc, c.id desc limit v_n)
      union all
      (select x.* from unnest(v_t) o (id) cross join lateral (
         select c.id, c.numero, c.origen_id, c.lead_id, c.vehiculo_id, c.creado_por, c.clase, c.estado, c.titulo, c.total_base, c.moneda_mostrar, c.creado_en, c.privada
           from public.cotizaciones c where c.origen_id = o.id and c.clase = any (v_clases) and (not v_resto or c.creado_por <> v_uid or c.clase <> p_clase) and (c.creado_en, c.id) < (p_cursor_en, p_cursor_id) order by c.creado_en desc, c.id desc limit v_n) x
        where v_por_origen)
      union all
      (select x.* from unnest(v_t) o (id) cross join lateral (
         select c.id, c.numero, c.origen_id, c.lead_id, c.vehiculo_id, c.creado_por, c.clase, c.estado, c.titulo, c.total_base, c.moneda_mostrar, c.creado_en, c.privada
           from public.cotizaciones c where c.origen_id = o.id and c.eliminado_en is null and c.clase = 'final' and (c.creado_en, c.id) < (p_cursor_en, p_cursor_id) order by c.creado_en desc, c.id desc limit v_n) x
        where v_origen_finales)
      union all
      (select c.id, c.numero, c.origen_id, c.lead_id, c.vehiculo_id, c.creado_por, c.clase, c.estado, c.titulo, c.total_base, c.moneda_mostrar, c.creado_en, c.privada
         from public.cotizaciones c where v_propias and c.creado_por = v_uid and c.origen_id = any (v_mias_en) and c.clase = any (v_clases) and (not v_resto or c.creado_por <> v_uid or c.clase <> p_clase) and (c.creado_en, c.id) < (p_cursor_en, p_cursor_id)
        order by c.creado_en desc, c.id desc limit v_n)
      union all
      (select x.* from public.mis_leads() m (lead_id) cross join lateral (
         select c.id, c.numero, c.origen_id, c.lead_id, c.vehiculo_id, c.creado_por, c.clase, c.estado, c.titulo, c.total_base, c.moneda_mostrar, c.creado_en, c.privada
           from public.cotizaciones c where c.lead_id = m.lead_id and c.creado_por <> v_uid and c.origen_id = any (v_p) and c.clase = any (v_clases) and (not v_resto or c.creado_por <> v_uid or c.clase <> p_clase) and (c.creado_en, c.id) < (p_cursor_en, p_cursor_id)
          order by c.creado_en desc, c.id desc limit v_n) x
        where v_cartera)
      union all
      (select c.id, c.numero, c.origen_id, c.lead_id, c.vehiculo_id, c.creado_por, c.clase, c.estado, c.titulo, c.total_base, c.moneda_mostrar, c.creado_en, c.privada
         from public.cotizaciones c where v_por_vehiculo and c.vehiculo_id = p_vehiculo and c.origen_id = any (v_ver) and c.clase = any (v_clases) and (not v_resto or c.creado_por <> v_uid or c.clase <> p_clase)
          and (not v_mias or c.creado_por = v_uid) and (c.creado_en, c.id) < (p_cursor_en, p_cursor_id) order by c.creado_en desc, c.id desc limit v_n)
      union all
      (select c.id, c.numero, c.origen_id, c.lead_id, c.vehiculo_id, c.creado_por, c.clase, c.estado, c.titulo, c.total_base, c.moneda_mostrar, c.creado_en, c.privada
         from public.cotizaciones c where v_por_lead and c.lead_id = p_lead and c.origen_id = any (v_ver) and c.clase = any (v_clases) and (not v_resto or c.creado_por <> v_uid or c.clase <> p_clase)
          and (not v_mias or c.creado_por = v_uid) and (p_vehiculo is null or c.vehiculo_id = p_vehiculo) and (c.creado_en, c.id) < (p_cursor_en, p_cursor_id)
        order by c.creado_en desc, c.id desc limit v_n))
    select f.id, f.numero, f.origen_id, f.lead_id, f.vehiculo_id, f.creado_por, f.clase, f.estado, f.titulo, f.total_base, f.moneda_mostrar, f.creado_en,
           (f.creado_en at time zone v_zona)::date + v_dias, (f.creado_en at time zone v_zona)::date + v_dias < v_hoy, f.privada
      from filas f order by f.creado_en desc, f.id desc limit v_n;
  else
    -- Hacia atrás: lo estrictamente anterior, en orden ascendente (`armarPagina` lo da vuelta).
    return query
    with filas as (
      (select c.id, c.numero, c.origen_id, c.lead_id, c.vehiculo_id, c.creado_por, c.clase, c.estado, c.titulo, c.total_base, c.moneda_mostrar, c.creado_en, c.privada
         from public.cotizaciones c where v_listado and c.clase = any (v_clases) and (not v_resto or c.creado_por <> v_uid or c.clase <> p_clase) and (c.creado_en, c.id) > (p_cursor_en, p_cursor_id) order by c.creado_en, c.id limit v_n)
      union all
      (select c.id, c.numero, c.origen_id, c.lead_id, c.vehiculo_id, c.creado_por, c.clase, c.estado, c.titulo, c.total_base, c.moneda_mostrar, c.creado_en, c.privada
         from public.cotizaciones c where v_finales and c.eliminado_en is null and c.clase = 'final' and (c.creado_en, c.id) > (p_cursor_en, p_cursor_id) order by c.creado_en, c.id limit v_n)
      union all
      (select x.* from unnest(v_t) o (id) cross join lateral (
         select c.id, c.numero, c.origen_id, c.lead_id, c.vehiculo_id, c.creado_por, c.clase, c.estado, c.titulo, c.total_base, c.moneda_mostrar, c.creado_en, c.privada
           from public.cotizaciones c where c.origen_id = o.id and c.clase = any (v_clases) and (not v_resto or c.creado_por <> v_uid or c.clase <> p_clase) and (c.creado_en, c.id) > (p_cursor_en, p_cursor_id) order by c.creado_en, c.id limit v_n) x
        where v_por_origen)
      union all
      (select x.* from unnest(v_t) o (id) cross join lateral (
         select c.id, c.numero, c.origen_id, c.lead_id, c.vehiculo_id, c.creado_por, c.clase, c.estado, c.titulo, c.total_base, c.moneda_mostrar, c.creado_en, c.privada
           from public.cotizaciones c where c.origen_id = o.id and c.eliminado_en is null and c.clase = 'final' and (c.creado_en, c.id) > (p_cursor_en, p_cursor_id) order by c.creado_en, c.id limit v_n) x
        where v_origen_finales)
      union all
      (select c.id, c.numero, c.origen_id, c.lead_id, c.vehiculo_id, c.creado_por, c.clase, c.estado, c.titulo, c.total_base, c.moneda_mostrar, c.creado_en, c.privada
         from public.cotizaciones c where v_propias and c.creado_por = v_uid and c.origen_id = any (v_mias_en) and c.clase = any (v_clases) and (not v_resto or c.creado_por <> v_uid or c.clase <> p_clase) and (c.creado_en, c.id) > (p_cursor_en, p_cursor_id)
        order by c.creado_en, c.id limit v_n)
      union all
      (select x.* from public.mis_leads() m (lead_id) cross join lateral (
         select c.id, c.numero, c.origen_id, c.lead_id, c.vehiculo_id, c.creado_por, c.clase, c.estado, c.titulo, c.total_base, c.moneda_mostrar, c.creado_en, c.privada
           from public.cotizaciones c where c.lead_id = m.lead_id and c.creado_por <> v_uid and c.origen_id = any (v_p) and c.clase = any (v_clases) and (not v_resto or c.creado_por <> v_uid or c.clase <> p_clase) and (c.creado_en, c.id) > (p_cursor_en, p_cursor_id)
          order by c.creado_en, c.id limit v_n) x
        where v_cartera)
      union all
      (select c.id, c.numero, c.origen_id, c.lead_id, c.vehiculo_id, c.creado_por, c.clase, c.estado, c.titulo, c.total_base, c.moneda_mostrar, c.creado_en, c.privada
         from public.cotizaciones c where v_por_vehiculo and c.vehiculo_id = p_vehiculo and c.origen_id = any (v_ver) and c.clase = any (v_clases) and (not v_resto or c.creado_por <> v_uid or c.clase <> p_clase)
          and (not v_mias or c.creado_por = v_uid) and (c.creado_en, c.id) > (p_cursor_en, p_cursor_id) order by c.creado_en, c.id limit v_n)
      union all
      (select c.id, c.numero, c.origen_id, c.lead_id, c.vehiculo_id, c.creado_por, c.clase, c.estado, c.titulo, c.total_base, c.moneda_mostrar, c.creado_en, c.privada
         from public.cotizaciones c where v_por_lead and c.lead_id = p_lead and c.origen_id = any (v_ver) and c.clase = any (v_clases) and (not v_resto or c.creado_por <> v_uid or c.clase <> p_clase)
          and (not v_mias or c.creado_por = v_uid) and (p_vehiculo is null or c.vehiculo_id = p_vehiculo) and (c.creado_en, c.id) > (p_cursor_en, p_cursor_id)
        order by c.creado_en, c.id limit v_n))
    select f.id, f.numero, f.origen_id, f.lead_id, f.vehiculo_id, f.creado_por, f.clase, f.estado, f.titulo, f.total_base, f.moneda_mostrar, f.creado_en,
           (f.creado_en at time zone v_zona)::date + v_dias, (f.creado_en at time zone v_zona)::date + v_dias < v_hoy, f.privada
      from filas f order by f.creado_en, f.id limit v_n;
  end if;
end $$;

revoke all on function public.cotizaciones_listado(integer, uuid, public.clase_cotizacion, boolean, uuid, timestamptz, uuid, boolean, uuid, boolean) from public, anon;
grant execute on function public.cotizaciones_listado(integer, uuid, public.clase_cotizacion, boolean, uuid, timestamptz, uuid, boolean, uuid, boolean) to authenticated, service_role;
comment on function public.cotizaciones_listado(integer, uuid, public.clase_cotizacion, boolean, uuid, timestamptz, uuid, boolean, uuid, boolean) is 'Una página del listado /cotizaciones de la más nueva a la más vieja (creado_en desc, id desc), por cursor (hacia atrás, en orden ascendente), con los filtros origen, clase, mías (las que creó quien mira), vehículo y lead, y la vigencia (vence_el, vencida) de cotizacion_hoja_guardada. Corre como quien la llama: la RLS decide qué se ve; cada ruta (lo de «todos», lo propio, la cartera de mis_leads(), el vehículo, el lead) va por su índice; con el lead, una sola ruta y el vehículo como filtro. Sin el snapshot; con la marca privada. Una privada (`privada`) la ven sólo quien la creó y quien tiene cotizaciones.privadas.ver de su origen: para el resto no existe (lo decide la RLS). Con p_cumplen falso trae el resto: las que no cumplen a la vez la clase y «mías» dentro del mismo alcance (nulo o verdadero, las que cumplen; sin ninguno de los dos filtros el resto es vacío). Lo mide supabase/tests/medir-cotizaciones-listado.sql.';

-- ---------------------------------------------------------------------------------------------------
-- La búsqueda.
-- ---------------------------------------------------------------------------------------------------
drop function public.cotizaciones_buscar(text, integer, uuid, public.clase_cotizacion, boolean, uuid, uuid, timestamptz, uuid, boolean);
create function public.cotizaciones_buscar(p_texto text, p_tamano integer, p_origen uuid default null, p_clase public.clase_cotizacion default null, p_mias boolean default false,
  p_vehiculo uuid default null, p_lead uuid default null, p_cursor_en timestamptz default null, p_cursor_id uuid default null,
  p_hacia_atras boolean default false, p_cumplen boolean default null)
returns table (id uuid, numero bigint, origen_id uuid, lead_id uuid, vehiculo_id uuid, creado_por uuid, clase public.clase_cotizacion,
  estado public.estado_cotizacion, titulo text, total_base numeric, moneda_mostrar character, creado_en timestamptz, vence_el date, vencida boolean, acotada boolean, privada boolean)
language plpgsql stable set search_path = '' as $_$
#variable_conflict use_column
declare
  -- MAXIMO_DE_PAGINA_DE_COTIZACIONES (src/modules/cotizaciones/entities/listado/listado.ts) por defecto; hasta 100, lo medido; más una para saber si hay otra.
  v_n integer := public._acotar_pagina(p_tamano, 50, 100) + 1;
  -- TOPE_DE_COINCIDENCIAS (src/modules/cotizaciones/entities/listado/listado.ts): cuántos clientes, vehículos o autores nombra una búsqueda.
  v_tope constant integer := 50;
  v_uid uuid := (select auth.uid());
  -- Los orígenes donde quien busca ve «todos» y todos los que ve: lo ajeno sólo se busca por autor donde ve «todos» (abajo).
  v_todos uuid[] := coalesce((select public.origenes_con_alcance('cotizaciones.ver', 'todos')), '{}');
  v_ver uuid[] := coalesce((select public.origenes_con_alcance('cotizaciones.ver', 'propios')), '{}');
  b record;
  v_patron text;
  v_candidatos uuid[];
  v_leads uuid[] := '{}'::uuid[];
  v_vehiculos uuid[] := '{}'::uuid[];
  v_autores uuid[] := '{}'::uuid[];
  v_titulos uuid[] := '{}'::uuid[];
  v_acotada boolean;
  -- Qué tramo se pide (`p_cumplen`): nulo o verdadero, lo que cumple la clase y «mías»; falso, el resto. El resto de la clase sola es la otra clase (el enum
  -- tiene dos valores), por sus mismas rutas; con «mías», se recorre todo y `v_resto` quita lo que cumple.
  v_resto boolean := p_cumplen is false and coalesce(p_mias, false);
  v_mias boolean := coalesce(p_mias, false) and not v_resto;
  v_clase public.clase_cotizacion := case when p_cumplen is distinct from false then p_clase when v_resto then null
                                          when p_clase = 'final' then 'preventa' when p_clase = 'preventa' then 'final' end;
  v_clases public.clase_cotizacion[] := case when v_clase is null then enum_range(null::public.clase_cotizacion) else array[v_clase] end;
  v_zona text; v_dias integer; v_hoy date;
  v_sentido text := case when p_hacia_atras then 'asc' else 'desc' end;
  v_cursor text := case
    when p_cursor_en is null then ''
    when p_hacia_atras then 'and (c.creado_en, c.id) > ($12, $13)'
    else 'and (c.creado_en, c.id) < ($12, $13)' end;
  v_filtros text;
  v_columnas constant text := 'c.id, c.numero, c.origen_id, c.lead_id, c.vehiculo_id, c.creado_por, c.clase, c.estado, c.titulo, c.total_base, c.moneda_mostrar, c.creado_en, c.privada';
  v_ruta text;
begin
  if (p_cursor_en is null) <> (p_cursor_id is null) then
    raise exception 'El cursor del listado está incompleto.' using errcode = '22023', hint = 'cursor';
  end if;
  -- El resto de ningún filtro es nada.
  if p_cumplen is false and p_clase is null and not coalesce(p_mias, false) then
    return;
  end if;
  if v_uid is null then
    return;
  end if;
  -- Qué se busca: un número (con o sin #) y/o un texto de 3 letras o dígitos seguidos (`_buscador_interpretar`, el mismo mínimo del buscador).
  select i.numero, i.texto into b from public._buscador_interpretar(p_texto) i;
  if b.numero is null and b.texto is null then
    return;
  end if;
  if b.texto is not null then
    v_patron := '%' || replace(replace(replace(b.texto, '\', '\\'), '%', '\%'), '_', '\_') || '%';
    -- Los clientes: la ventana de `leads_candidatos()` (índice de trigramas de `leads.nombre`) con sólo el texto, pasada por `leads_vista_por_ids()`: la RLS de
    -- leads es el único filtro. Sin `leads.ver` no hay candidatos.
    v_candidatos := array(
      select j.x::uuid
        from jsonb_array_elements_text(public.leads_candidatos(jsonb_build_object('texto', b.texto, 'sentido', 'siguiente')) -> 'ids') with ordinality j (x, o)
       order by j.o);
    v_leads := array(
      select u.id from unnest(v_candidatos) with ordinality u (id, o)
       where u.id in (select v.id from public.leads_vista_por_ids(v_candidatos) v)
       order by u.o limit v_tope + 1);
    -- Los vehículos que quien busca ve, por origen, por `vehiculos_origen_listado_idx (origen_id, creado_en desc, id desc) where eliminado_en is null`.
    v_vehiculos := array(
      select v.id
        from unnest(public.origenes_con_alcance('vehiculos.ver', 'propios')) o (id)
       cross join lateral (
         select x.id, x.creado_en from public.vehiculos x
          where x.origen_id = o.id and x.eliminado_en is null
            and (x.titulo ilike v_patron or x.vin ilike v_patron or x.lote ilike v_patron)
          order by x.creado_en desc, x.id desc
          limit v_tope + 1) v
       order by v.creado_en desc, v.id desc
       limit v_tope + 1);
    -- Las personas del equipo por nombre (decenas de filas: sin índice propio), sin tildes.
    v_autores := array(
      select p.id from public.perfiles p
       where public._sin_tildes(p.nombre) ilike public._sin_tildes(v_patron)
       order by p.nombre, p.id
       limit v_tope + 1);
    -- Las cotizaciones por su título (T307): un ayudante definer por `cotizaciones_titulo_trgm` (bajo la RLS el `ilike` no es condición de índice) que sólo
    -- nombra las que quien busca ve, hasta v_tope + 1. Abajo se leen otra vez por la PK, bajo la RLS.
    v_titulos := public._cotizaciones_ids_por_titulo(p_texto, p_origen);
  end if;
  v_acotada := cardinality(v_leads) > v_tope or cardinality(v_vehiculos) > v_tope or cardinality(v_autores) > v_tope
               or cardinality(v_titulos) > v_tope;
  v_leads := v_leads[1:v_tope];
  v_vehiculos := v_vehiculos[1:v_tope];
  v_autores := v_autores[1:v_tope];
  v_titulos := v_titulos[1:v_tope];
  select e.zona_horaria, e.vigencia_dias into v_zona, v_dias from public.ajustes_empresa e where e.id = 1;
  v_hoy := (now() at time zone v_zona)::date;
  -- Lo que todas las rutas comparten: los filtros del listado y el cursor. Los valores van por `using`.
  v_filtros := ' and c.clase = any ($6) and ($5 is null or c.origen_id = $5) and (not $7 or c.creado_por = $8) and ($9 is null or c.vehiculo_id = $9) and ($10 is null or c.lead_id = $10)'
    || ' and (not $21 or c.creado_por <> $8 or c.clase <> $22) ' || v_cursor || ' order by c.creado_en ' || v_sentido || ', c.id ' || v_sentido || ' limit $11';
  v_ruta := 'select ' || v_columnas || ' from public.cotizaciones c where ';
  return query execute
    'with filas as ('
    -- El número, por `cotizaciones_numero_key`.
    || '(' || v_ruta || 'c.numero = $1' || v_filtros || ')'
    -- Cada cliente, por `cotizaciones_lead_creado_idx (lead_id, creado_en desc, id desc)`.
    || ' union all (select x.* from unnest($2) l (id) cross join lateral (' || v_ruta || 'c.lead_id = l.id' || v_filtros || ') x)'
    -- Cada vehículo, por `cotizaciones_vehiculo_creado_idx (vehiculo_id, creado_en desc, id desc) where eliminado_en is null`.
    || ' union all (select x.* from unnest($3) v (id) cross join lateral (' || v_ruta || 'c.vehiculo_id = v.id' || v_filtros || ') x)'
    -- Cada autor, por `cotizaciones_creador_idx (creado_por, creado_en desc, id desc) where eliminado_en is null`. Las propias, en todo lo que se ve; las de otra persona, sólo donde se
    -- ve «todos»: con «propios» se verían las de su cartera, y encontrarlas pagaría `en_cartera()` por cada cotización de esa persona (7.000 de un asesor: 98 ms y 6.900 llamadas
    -- para no encontrar nada). Sin ningún origen donde buscar, ni se lee el índice; si no, `origen_id = any(...)` (un operador seguro) corre antes que la RLS.
    || ' union all (select x.* from unnest($4) a (id) cross join lateral (select o from (select case when a.id = $8 then $19 else $18 end as o) y where cardinality(y.o) > 0) z cross join lateral ('
    || v_ruta || 'c.creado_por = a.id and c.origen_id = any (z.o)' || v_filtros || ') x)'
    -- Cada cotización nombrada por su título, por la PK.
    || ' union all (select x.* from unnest($20) t (id) cross join lateral (' || v_ruta || 'c.id = t.id' || v_filtros || ') x)'
    || ') select d.id, d.numero, d.origen_id, d.lead_id, d.vehiculo_id, d.creado_por, d.clase, d.estado, d.titulo, d.total_base, d.moneda_mostrar, d.creado_en,'
    || ' (d.creado_en at time zone $14)::date + $15, (d.creado_en at time zone $14)::date + $15 < $16, $17, d.privada'
    || ' from (select distinct on (f.id) f.* from filas f) d'
    || ' order by d.creado_en ' || v_sentido || ', d.id ' || v_sentido || ' limit $11'
    using b.numero, v_leads, v_vehiculos, v_autores, p_origen, v_clases, v_mias, v_uid, p_vehiculo, p_lead, v_n, p_cursor_en, p_cursor_id,
          v_zona, v_dias, v_hoy, v_acotada, v_todos, v_ver || v_todos, v_titulos,
          v_resto, p_clase;
end $_$;

revoke all on function public.cotizaciones_buscar(text, integer, uuid, public.clase_cotizacion, boolean, uuid, uuid, timestamptz, uuid, boolean, boolean) from public, anon;
grant execute on function public.cotizaciones_buscar(text, integer, uuid, public.clase_cotizacion, boolean, uuid, uuid, timestamptz, uuid, boolean, boolean) to authenticated, service_role;
comment on function public.cotizaciones_buscar(text, integer, uuid, public.clase_cotizacion, boolean, uuid, uuid, timestamptz, uuid, boolean, boolean) is 'La búsqueda del listado /cotizaciones: por número exacto (cotizaciones_numero_key), por cliente (leads_candidatos y leads_vista_por_ids, cotizaciones_lead_creado_idx), por vehículo (título, VIN o lote, vehiculos_origen_listado_idx y cotizaciones_vehiculo_creado_idx), por quien la creó (por nombre en perfiles, cotizaciones_creador_idx) y por el título de la cotización (_cotizaciones_ids_por_titulo, cotizaciones_titulo_trgm, y la página por la PK), de la más nueva a la más vieja (creado_en desc, id desc), sin repetir, por cursor y con los filtros del listado. Invocadora: la RLS decide qué se ve (también la marca privada) y qué se puede nombrar. Cada fuente nombra hasta 50 ids (el más nuevo primero); acotada dice si alguna se pasó. Por autor, la de otra persona sólo se busca donde se ve «todos» (con «propios» se verían las de la cartera, a un en_cartera() por cotización). Mínimo de _buscador_interpretar. Con p_cumplen falso trae el resto: las que no cumplen a la vez la clase y «mías» dentro del mismo alcance (nulo o verdadero, las que cumplen; sin ninguno de los dos filtros el resto es vacío). Lo mide supabase/tests/medir-cotizaciones-buscar.sql.';

-- ---------------------------------------------------------------------------------------------------
-- Agrupada por vehículo.
-- ---------------------------------------------------------------------------------------------------
drop function public.cotizaciones_listado_por_vehiculo(integer, uuid, public.clase_cotizacion, boolean, uuid, timestamptz, uuid, boolean);
create function public.cotizaciones_listado_por_vehiculo(p_tamano integer, p_origen uuid default null, p_clase public.clase_cotizacion default null, p_mias boolean default false,
  p_lead uuid default null, p_cursor_en timestamptz default null, p_cursor_id uuid default null, p_hacia_atras boolean default false,
  p_cumplen boolean default null)
returns table (tipo text, orden_en timestamptz, orden_id uuid, id uuid, numero bigint, origen_id uuid, lead_id uuid, vehiculo_id uuid, creado_por uuid,
  clase public.clase_cotizacion, estado public.estado_cotizacion, titulo text, total_base numeric, moneda_mostrar character, creado_en timestamptz,
  vence_el date, vencida boolean, grupo_n integer, privada boolean)
language plpgsql stable set search_path = '' as $$
#variable_conflict use_column
declare
  -- MAXIMO_DE_PAGINA_DE_COTIZACIONES (src/modules/cotizaciones/entities/listado/listado.ts), más una para saber si hay otra.
  v_meta integer := public._acotar_pagina(p_tamano, 50, 50) + 1;
  -- Lo más que se recorre para una página: sin completarla, `cortada`.
  c_recorrido constant integer := 2020;
  v_uid uuid := (select auth.uid());
  -- Qué tramo se pide (`p_cumplen`): nulo o verdadero, lo que cumple la clase y «mías»; falso, el resto. El resto de la clase sola es la otra clase (el enum
  -- tiene dos valores), por sus mismas rutas; con «mías», se recorre todo y `v_resto` quita lo que cumple.
  v_resto boolean := p_cumplen is false and coalesce(p_mias, false);
  v_mias boolean := coalesce(p_mias, false) and not v_resto;
  v_clase public.clase_cotizacion := case when p_cumplen is distinct from false then p_clase when v_resto then null
                                          when p_clase = 'final' then 'preventa' when p_clase = 'preventa' then 'final' end;
  v_clases public.clase_cotizacion[] := case when v_clase is null then enum_range(null::public.clase_cotizacion) else array[v_clase] end;
  -- El conteo de un grupo: con los filtros (sin tramo) o, al pedir un tramo, todas las del alcance (arriba, el grupo trae también las suyas que no cumplen).
  v_clases_n public.clase_cotizacion[] := case when p_cumplen is null then v_clases else enum_range(null::public.clase_cotizacion) end;
  v_mias_n boolean := v_mias and p_cumplen is null;
  v_ids uuid[] := array[]::uuid[];
  v_lote integer;
  v_pedidas integer;
  v_vino integer;
  v_leidas integer := 0;
  v_en timestamptz := p_cursor_en;
  v_id uuid := p_cursor_id;
  v_cortada boolean := false;
  -- Hacia adelante: los vehículos ya vistos en esta lectura y cuántas suyas se leyeron, y si se leyó todo (sin cursor y hasta el final: el conteo sale de ahí).
  v_vistos uuid[] := array[]::uuid[];
  v_cuantas integer[] := array[]::integer[];
  v_todo boolean := false;
  v_pos integer;
  v_hay boolean;
  -- Las candidatas de un lote del resto: se preguntan juntas, al final del lote.
  v_candidatas uuid[];
  v_de_que_vehiculo uuid[];
  v_zona text;
  v_dias integer;
  v_hoy date;
  r record;
begin
  if (p_cursor_en is null) <> (p_cursor_id is null) then
    raise exception 'El cursor del listado está incompleto.' using errcode = '22023', hint = 'cursor';
  end if;
  -- El resto de ningún filtro es nada.
  if p_cumplen is false and p_clase is null and not coalesce(p_mias, false) then
    return;
  end if;
  v_lote := 4 * v_meta;
  loop
    v_pedidas := least(v_lote, c_recorrido - v_leidas);
    v_vino := 0;
    v_candidatas := array[]::uuid[];
    v_de_que_vehiculo := array[]::uuid[];
    -- Con y sin sentido, dos consultas: cada una recorre su lote en su orden. Una cotización sin vehículo es una suelta; una con vehículo es cabeza si quien mira no
    -- ve otra más nueva del mismo vehículo que coincida. Hacia adelante se recorre de la más nueva a la más vieja: la primera de un vehículo en esta lectura es la
    -- única candidata (las siguientes tienen una más nueva que ya pasó), y sólo hace falta preguntar por las anteriores al cursor (la sonda, con `limit 1`: nunca
    -- `exists`); sin cursor, ni eso.
    if not p_hacia_atras then
      for r in
        select l.id, l.vehiculo_id, l.creado_en
          from public._cotizaciones_lote_del_listado(v_pedidas, p_origen, v_clase, v_mias, p_lead, v_en, v_id, false) l
         order by l.creado_en desc, l.id desc
      loop
        v_vino := v_vino + 1;
        v_en := r.creado_en;
        v_id := r.id;
        if r.vehiculo_id is null then
          if p_cumplen is false then
            v_candidatas := v_candidatas || r.id;
            v_de_que_vehiculo := v_de_que_vehiculo || null::uuid;
          else
            v_ids := v_ids || r.id;
          end if;
        else
          v_pos := array_position(v_vistos, r.vehiculo_id);
          if v_pos is not null then
            v_cuantas[v_pos] := v_cuantas[v_pos] + 1;
          else
            v_vistos := v_vistos || r.vehiculo_id;
            v_cuantas := v_cuantas || 1;
            if p_cumplen is false then
              v_candidatas := v_candidatas || r.id;
              v_de_que_vehiculo := v_de_que_vehiculo || r.vehiculo_id;
              continue;
            end if;
            v_hay := null;
            if p_cursor_en is not null then
              select true into v_hay from public.cotizaciones c2
               where c2.vehiculo_id = r.vehiculo_id and (c2.creado_en, c2.id) >= (p_cursor_en, p_cursor_id)
                 and c2.clase = any (v_clases) and (p_origen is null or c2.origen_id = p_origen)
                 and (not v_mias or c2.creado_por = v_uid) and (p_lead is null or c2.lead_id = p_lead)
               order by c2.creado_en, c2.id limit 1;  -- cotizaciones_vehiculo_creado_idx
            end if;
            if v_hay is null then
              v_ids := v_ids || r.id;
            end if;
          end if;
        end if;
        exit when cardinality(v_ids) >= v_meta;
      end loop;
    else
      for r in
        select l.id, l.vehiculo_id, l.creado_en, s.hay
          from public._cotizaciones_lote_del_listado(v_pedidas, p_origen, v_clase, v_mias, p_lead, v_en, v_id, true) l
          left join lateral (
            select true as hay from public.cotizaciones c2
             where c2.vehiculo_id = l.vehiculo_id and (c2.creado_en, c2.id) > (l.creado_en, l.id)
               and c2.clase = any (v_clases) and (p_origen is null or c2.origen_id = p_origen)
               and (not v_mias or c2.creado_por = v_uid) and (p_lead is null or c2.lead_id = p_lead)
             order by c2.creado_en, c2.id limit 1) s on true  -- cotizaciones_vehiculo_creado_idx
         order by l.creado_en, l.id
      loop
        v_vino := v_vino + 1;
        v_en := r.creado_en;
        v_id := r.id;
        if r.vehiculo_id is null or r.hay is null then
          if p_cumplen is false then
            v_candidatas := v_candidatas || r.id;
            v_de_que_vehiculo := v_de_que_vehiculo || r.vehiculo_id;
          else
            v_ids := v_ids || r.id;
            exit when cardinality(v_ids) >= v_meta;
          end if;
        end if;
      end loop;
    end if;
    -- El resto: un vehículo con alguna que cumple está en el otro tramo, entero, y una suelta que cumple también. Se pregunta por todo el lote en UNA sentencia: cada
    -- sentencia vuelve a evaluar los permisos de la RLS, y una por candidata cuesta más que sus filas. Con los mismos laterales con `limit` que abajo.
    if cardinality(v_candidatas) > 0 then
      select v_ids || coalesce(array_agg(z.id order by z.k), array[]::uuid[]) into v_ids
        from (
          select u.id, u.k
            from unnest(v_candidatas, v_de_que_vehiculo) with ordinality u (id, vehiculo_id, k)
            -- Hacia adelante y con cursor, la sonda de siempre: otra suya que coincide y es anterior al cursor ya salió (hacia atrás la hizo el lote).
            left join lateral (
              select true as hay from public.cotizaciones c2
               where not p_hacia_atras and c2.vehiculo_id = u.vehiculo_id and (c2.creado_en, c2.id) >= (p_cursor_en, p_cursor_id)
                 and c2.clase = any (v_clases) and (p_origen is null or c2.origen_id = p_origen) and (p_lead is null or c2.lead_id = p_lead)
               order by c2.creado_en, c2.id limit 1) s on true  -- cotizaciones_vehiculo_creado_idx
            left join lateral (
              select true as hay from public.cotizaciones c2
               where c2.vehiculo_id = u.vehiculo_id and (not v_resto or c2.creado_por = v_uid) and (p_clase is null or c2.clase = p_clase)
                 and (p_origen is null or c2.origen_id = p_origen) and (p_lead is null or c2.lead_id = p_lead)
               order by c2.creado_en desc, c2.id desc limit 1) v on true  -- cotizaciones_vehiculo_creado_idx
            -- El resto de la clase sola ya viene sin las que cumplen: una suelta sólo se pregunta con «mías».
            left join lateral (
              select true as hay from public.cotizaciones c2
               where v_resto and u.vehiculo_id is null and c2.id = u.id and c2.creado_por = v_uid and (p_clase is null or c2.clase = p_clase)
               limit 1) q on true  -- cotizaciones_pkey
           where s.hay is null and v.hay is null and q.hay is null
           order by u.k limit v_meta - cardinality(v_ids)) z;
    end if;
    v_leidas := v_leidas + v_vino;
    -- La página está llena, o el lote vino incompleto: no hay más (y, sin cursor ni página llena, se leyó todo lo que coincide). Con los que cumplen de «Ordenar»,
    -- lo leído no es todo lo que se cuenta.
    v_todo := p_cumplen is distinct from true and not p_hacia_atras and p_cursor_en is null and cardinality(v_ids) < v_meta and v_vino < v_pedidas;
    exit when cardinality(v_ids) >= v_meta or v_vino < v_pedidas;
    if v_leidas >= c_recorrido then
      v_cortada := true;
      exit;
    end if;
    v_lote := least(2 * v_lote, c_recorrido - v_leidas);
  end loop;

  -- La vigencia, espejo de `cotizaciones_listado()`: si una cambia, cambia la otra.
  select e.zona_horaria, e.vigencia_dias into v_zona, v_dias from public.ajustes_empresa e where e.id = 1;
  v_hoy := (now() at time zone v_zona)::date;

  -- Lo derivado, sobre las ≤ 51 cabezas ya elegidas: la que representa al grupo (la aprobada que coincide, por cotizaciones_aprobadas_pkey, o la cabeza) por
  -- la PK, y el conteo acotado del grupo por cotizaciones_vehiculo_creado_idx (o lo leído, si se leyó todo). Todo con la RLS de quien mira. Cada lectura es un lateral con `limit`: así el
  -- planificador no la aplana en un hash join que recorre `cotizaciones` entera (con el plan genérico no sabe cuántas cabezas trae el arreglo).
  return query
  select case when n.vehiculo_id is null then 'suelta' else 'grupo' end,
         n.creado_en, n.id,
         h.id, h.numero, h.origen_id, h.lead_id, h.vehiculo_id, h.creado_por, h.clase, h.estado, h.titulo, h.total_base, h.moneda_mostrar, h.creado_en,
         (h.creado_en at time zone v_zona)::date + v_dias, (h.creado_en at time zone v_zona)::date + v_dias < v_hoy,
         case when n.vehiculo_id is null then null
              -- Se leyó todo lo que coincide: el conteo es lo leído de su vehículo (acotado como el otro), sin volver a pasar la RLS por sus filas.
              when v_todo then least(v_cuantas[array_position(v_vistos, n.vehiculo_id)], 101)
              else (select count(*)::integer
                      from (select 1 from public.cotizaciones c3
                             where c3.vehiculo_id = n.vehiculo_id
                               and c3.clase = any (v_clases_n) and (p_origen is null or c3.origen_id = p_origen)
                               and (not v_mias_n or c3.creado_por = v_uid) and (p_lead is null or c3.lead_id = p_lead)
                             order by c3.creado_en desc, c3.id desc limit 101) z)  -- cotizaciones_vehiculo_creado_idx
         end,
         h.privada
    from unnest(v_ids) with ordinality u (id, k)
   cross join lateral (
     select c.id, c.vehiculo_id, c.creado_en from public.cotizaciones c where c.id = u.id limit 1  -- cotizaciones_pkey
   ) n
   cross join lateral (
     (select a.id, a.numero, a.origen_id, a.lead_id, a.vehiculo_id, a.creado_por, a.clase, a.estado, a.titulo, a.total_base, a.moneda_mostrar, a.creado_en, a.privada
        from public.cotizaciones_aprobadas ap
       cross join lateral (
         select c.id, c.numero, c.origen_id, c.lead_id, c.vehiculo_id, c.creado_por, c.clase, c.estado, c.titulo, c.total_base, c.moneda_mostrar, c.creado_en, c.privada
           from public.cotizaciones c
          where c.id = ap.cotizacion_id  -- cotizaciones_pkey
            and c.clase = any (v_clases) and (p_origen is null or c.origen_id = p_origen)
            and (not v_mias or c.creado_por = v_uid) and (p_lead is null or c.lead_id = p_lead)
          limit 1) a
       where ap.vehiculo_id = n.vehiculo_id)  -- cotizaciones_aprobadas_pkey
     union all
     (select c.id, c.numero, c.origen_id, c.lead_id, c.vehiculo_id, c.creado_por, c.clase, c.estado, c.titulo, c.total_base, c.moneda_mostrar, c.creado_en, c.privada
        from public.cotizaciones c where c.id = n.id)  -- cotizaciones_pkey
     limit 1
   ) h
   order by u.k;

  if v_cortada then
    return query
    select 'cortada'::text, v_en, v_id, null::uuid, null::bigint, null::uuid, null::uuid, null::uuid, null::uuid, null::public.clase_cotizacion,
           null::public.estado_cotizacion, null::text, null::numeric, null::character, null::timestamptz, null::date, null::boolean, null::integer, null::boolean;
  end if;
end $$;

revoke all on function public.cotizaciones_listado_por_vehiculo(integer, uuid, public.clase_cotizacion, boolean, uuid, timestamptz, uuid, boolean, boolean) from public, anon;
grant execute on function public.cotizaciones_listado_por_vehiculo(integer, uuid, public.clase_cotizacion, boolean, uuid, timestamptz, uuid, boolean, boolean) to authenticated, service_role;
comment on function public.cotizaciones_listado_por_vehiculo(integer, uuid, public.clase_cotizacion, boolean, uuid, timestamptz, uuid, boolean, boolean) is 'Una página de la lista /cotizaciones agrupada por vehículo (docs/UX.md › «Cotizaciones»): grupos (la cabeza: la cotización más reciente de un vehículo que quien mira ve y coincide) y sueltas (sin vehículo), de la más nueva a la más vieja por cursor (orden_en, orden_id), con los filtros del listado. Recorre lotes de _cotizaciones_lote_del_listado (las rutas e índices de cotizaciones_listado()) con una sonda por cotizaciones_vehiculo_creado_idx, hasta llenar la página o leer 2.020 (entonces una fila cortada con dónde siguió). Cada grupo trae su aprobada si quien mira la ve y coincide (cotizaciones_aprobadas_pkey), si no la cabeza, y su conteo acotado a 101 (cotizaciones_vehiculo_creado_idx). No lee vehiculos. Corre como quien la llama: la RLS decide (también la marca privada). Con p_cumplen se pide un tramo: verdadero, los grupos con alguna que cumple la clase y «mías» (los de siempre, con el conteo de todo el alcance); falso, los que no tienen ninguna y las sueltas que no cumplen. Cada vehículo está en uno solo. Lo mide supabase/tests/medir-cotizaciones-listado-por-vehiculo.sql.';
