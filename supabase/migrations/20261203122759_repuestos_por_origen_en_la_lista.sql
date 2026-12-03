-- /repuestos por origen: la lista de proyectos y la de stock de un flujo, los flujos que conservan stock y el «Último origen» de Repuestos.

-- El «Último origen» de Repuestos (docs/GLOSARIO.md › «Último origen»): el id de un origen o 'sin-vehiculo'.
alter table public.preferencias_usuario add constraint preferencias_repuestos_ultimo_origen_valida check (
  clave <> 'repuestos.ultimo_origen'
  or (jsonb_typeof(valor) = 'string'
      and ((valor #>> '{}') = 'sin-vehiculo' or (valor #>> '{}') ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'))
);

-- Suma los orígenes apagados que sólo conservan stock: sin ellos ese stock no tendría desde dónde verse. Proyectos y Cadena los descartan.
create or replace function public.repuestos_flujos_visibles()
returns table (flujo_id uuid, origen_id uuid, nombre text, color text, usa_repuestos boolean, tiene_abiertos boolean)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  perform public.assert_activo();
  if not public.tiene_permiso('repuestos.ver') then
    return;
  end if;
  -- flujos_origen_repuestos_unico y, por flujo, un exists sobre repuestos_proyectos_flujo_abiertos_idx. El del stock sólo corre en los apagados sin abiertos.
  return query
    select t.id, t.origen, t.nombre, t.color, t.usa, t.abiertos
      from (select f.id, o.id as origen, coalesce(o.nombre, 'Sin vehículo') as nombre, o.color, coalesce(o.usa_repuestos, true) as usa, o.orden,
                   exists (select 1 from public.repuestos_proyectos p where p.flujo_id = f.id and p.cerrado_en is null and p.eliminado_en is null) as abiertos
              from public.flujos f left join public.origenes o on o.id = f.origen_repuestos_id
             where f.ambito = 'repuestos') t
     where t.usa or t.abiertos
        or exists (select 1 from public.repuestos_proyectos p
                     join public.repuestos_items i on i.proyecto_id = p.id
                    where p.flujo_id = t.id and i.en_stock_desde is not null and i.eliminado_en is null)
     order by t.origen is null, t.orden, t.nombre, t.id
     limit 201;
end;
$$;
comment on function public.repuestos_flujos_visibles() is 'Los flujos de repuestos de /repuestos: los de los orígenes que usan repuestos, los de los apagados mientras tengan proyectos abiertos (tiene_abiertos) o stock, en el orden de los orígenes, y al final el de los proyectos sin vehículo (origen_id nulo). Un apagado sin abiertos está sólo por su stock. Con repuestos.ver; sin él, vacía.';

-- La lista de proyectos admite un flujo (p_flujo); sin él, todos (el buscador del proyecto destino del stock).
drop function public.repuestos_proyectos_listar(bigint, integer, text, text);

create function public.repuestos_proyectos_listar(p_cursor bigint, p_tamano integer, p_q text, p_estado text, p_flujo uuid default null)
returns table (id uuid, numero bigint, vehiculo_id uuid, vehiculo_titulo text, vehiculo_etiqueta text, vin text, cliente_nombre text, cerrado_en timestamptz,
               items integer, pendientes integer, en_stock integer, terminados integer, ultima_actividad timestamptz, actualizado_en timestamptz)
language plpgsql stable security definer set search_path = '' as $_$
#variable_conflict use_column
declare
  -- TAMANO_DE_PAGINA_POR_DEFECTO (50), máximo 100, más una para saber si hay otra.
  v_n integer := public._acotar_pagina(p_tamano, 50, 100) + 1;
  v_q text := nullif(btrim(p_q), '');
  v_numero bigint;
  v_patron text;
  v_ids uuid[];
  -- Los flujos de los orígenes apagados (decenas a lo sumo): sus proyectos cerrados no se listan; los abiertos, hasta cerrarse.
  v_apagados uuid[];
begin
  perform public.assert_activo();
  if p_estado is not null and p_estado not in ('abiertos', 'cerrados') then
    raise exception 'El estado de la lista no es válido.' using errcode = '22023', hint = 'estado';
  end if;
  if not public.tiene_permiso('repuestos.ver') then
    return;
  end if;
  if v_q ~ '^[0-9]{1,18}$' then
    v_numero := v_q::bigint;
  end if;
  if v_q is not null and (v_numero is not null or char_length(v_q) >= 3) then
    v_patron := '%' || replace(replace(replace(v_q, '\', '\\'), '%', '\%'), '_', '\_') || '%';
  end if;

  v_apagados := coalesce((select array_agg(fl.id) from public.flujos fl join public.origenes o on o.id = fl.origen_repuestos_id where not o.usa_repuestos),
                         array[]::uuid[]);

  -- De un flujo, repuestos_proyectos_flujo_idx: (flujo_id, numero desc); de todos, repuestos_proyectos_numero_key: (numero). Una consulta por forma, para que
  -- el flujo y el cursor queden como condición de índice; estado y texto, como filtro.
  if p_flujo is null and p_cursor is null then
    select array_agg(x.id order by x.numero desc) into v_ids
    from (
      select p.id, p.numero from public.repuestos_proyectos p
      where p.eliminado_en is null
        and (p_estado is null or (p_estado = 'cerrados') = (p.cerrado_en is not null))
        and (p.cerrado_en is null or p.flujo_id <> all (v_apagados))
        and (v_patron is null or p.numero = v_numero or p.vehiculo_etiqueta ilike v_patron or p.vin ilike v_patron or p.cliente_nombre ilike v_patron)
      order by p.numero desc
      limit v_n
    ) x;
  elsif p_flujo is null then
    select array_agg(x.id order by x.numero desc) into v_ids
    from (
      select p.id, p.numero from public.repuestos_proyectos p
      where p.numero < p_cursor and p.eliminado_en is null
        and (p_estado is null or (p_estado = 'cerrados') = (p.cerrado_en is not null))
        and (p.cerrado_en is null or p.flujo_id <> all (v_apagados))
        and (v_patron is null or p.numero = v_numero or p.vehiculo_etiqueta ilike v_patron or p.vin ilike v_patron or p.cliente_nombre ilike v_patron)
      order by p.numero desc
      limit v_n
    ) x;
  elsif p_cursor is null then
    select array_agg(x.id order by x.numero desc) into v_ids
    from (
      select p.id, p.numero from public.repuestos_proyectos p
      where p.flujo_id = p_flujo and p.eliminado_en is null
        and (p_estado is null or (p_estado = 'cerrados') = (p.cerrado_en is not null))
        and (p.cerrado_en is null or p.flujo_id <> all (v_apagados))
        and (v_patron is null or p.numero = v_numero or p.vehiculo_etiqueta ilike v_patron or p.vin ilike v_patron or p.cliente_nombre ilike v_patron)
      order by p.numero desc
      limit v_n
    ) x;
  else
    select array_agg(x.id order by x.numero desc) into v_ids
    from (
      select p.id, p.numero from public.repuestos_proyectos p
      where p.flujo_id = p_flujo and p.numero < p_cursor and p.eliminado_en is null
        and (p_estado is null or (p_estado = 'cerrados') = (p.cerrado_en is not null))
        and (p.cerrado_en is null or p.flujo_id <> all (v_apagados))
        and (v_patron is null or p.numero = v_numero or p.vehiculo_etiqueta ilike v_patron or p.vin ilike v_patron or p.cliente_nombre ilike v_patron)
      order by p.numero desc
      limit v_n
    ) x;
  end if;
  if v_ids is null then
    return;
  end if;

  return query
    select p.id, p.numero, p.vehiculo_id,
           case when p.vehiculo_id is not null and public.puede_vehiculo(p.vehiculo_id, 'vehiculos.ver') then v.titulo end,
           p.vehiculo_etiqueta, p.vin, p.cliente_nombre, p.cerrado_en,
           coalesce(c.items, 0)::integer,
           (coalesce(c.items, 0) - coalesce(c.en_stock, 0) - coalesce(c.terminados, 0))::integer,
           coalesce(c.en_stock, 0)::integer,
           coalesce(c.terminados, 0)::integer,
           greatest(p.actualizado_en, c.ultima),
           p.actualizado_en
      from unnest(v_ids) with ordinality as u(id, n)
      join public.repuestos_proyectos p on p.id = u.id
      left join public.vehiculos v on v.id = p.vehiculo_id
      left join lateral (
        select count(*) as items,
               count(*) filter (where i.en_stock_desde is not null) as en_stock,
               count(*) filter (where i.en_stock_desde is null and f.es_final) as terminados,
               max(i.actualizado_en) as ultima
          from (select i2.fase_id, i2.en_stock_desde, i2.actualizado_en
                  from public.repuestos_items i2
                 where i2.proyecto_id = p.id and i2.eliminado_en is null
                 limit 201) i
          left join public.fases f on f.id = i.fase_id
      ) c on true
     order by u.n;
end;
$_$;
comment on function public.repuestos_proyectos_listar(bigint, integer, text, text, uuid) is 'La lista de proyectos de repuestos: por cursor sobre numero desc, sólo vivos, de un flujo (p_flujo) o de todos, con las cuentas de hasta 201 ítems por proyecto. Sin los cerrados de un origen que ya no usa repuestos. Vacía sin repuestos.ver.';
revoke all on function public.repuestos_proyectos_listar(bigint, integer, text, text, uuid) from public, anon;
grant execute on function public.repuestos_proyectos_listar(bigint, integer, text, text, uuid) to authenticated, service_role;

-- El stock es el de un flujo: el de los proyectos de ese origen, o el de los proyectos sin vehículo.
drop function public.repuestos_stock_listar(timestamp with time zone, uuid, integer);

create function public.repuestos_stock_listar(p_flujo uuid, p_cursor_en timestamptz, p_cursor_id uuid, p_tamano integer)
returns table (id uuid, descripcion text, stock_cantidad integer, en_stock_desde timestamptz, proyecto_id uuid, proyecto_numero bigint,
               proyecto_cerrado_en timestamptz, vehiculo_id uuid, vehiculo_titulo text, vehiculo_etiqueta text)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
declare
  -- TAMANO_DE_PAGINA_POR_DEFECTO (50), máximo 100, más una para saber si hay otra.
  v_n integer := public._acotar_pagina(p_tamano, 50, 100) + 1;
  v_ids uuid[];
begin
  perform public.assert_activo();
  if (p_cursor_en is null) <> (p_cursor_id is null) then
    raise exception 'El cursor de la lista no es válido.' using errcode = '22023', hint = 'cursor';
  end if;
  if p_flujo is null then
    raise exception 'Falta el flujo del stock.' using errcode = '22023', hint = 'flujo';
  end if;
  if not public.tiene_permiso('repuestos.ver') then
    return;
  end if;

  -- repuestos_items_en_stock_idx: (en_stock_desde desc, id desc) where en_stock_desde is not null and eliminado_en is null; el flujo, del proyecto por su PK.
  -- Crece con el stock de todos los flujos, no con los ítems: lo que sale de stock deja el índice.
  if p_cursor_en is null then
    select array_agg(x.id order by x.en_stock_desde desc, x.id desc) into v_ids
    from (
      select i.id, i.en_stock_desde from public.repuestos_items i
      join public.repuestos_proyectos p on p.id = i.proyecto_id
      where i.en_stock_desde is not null and i.eliminado_en is null and p.flujo_id = p_flujo
      order by i.en_stock_desde desc, i.id desc
      limit v_n
    ) x;
  else
    select array_agg(x.id order by x.en_stock_desde desc, x.id desc) into v_ids
    from (
      select i.id, i.en_stock_desde from public.repuestos_items i
      join public.repuestos_proyectos p on p.id = i.proyecto_id
      where i.en_stock_desde is not null and i.eliminado_en is null and p.flujo_id = p_flujo
        and (i.en_stock_desde, i.id) < (p_cursor_en, p_cursor_id)
      order by i.en_stock_desde desc, i.id desc
      limit v_n
    ) x;
  end if;
  if v_ids is null then
    return;
  end if;

  return query
    select i.id, i.descripcion, i.stock_cantidad, i.en_stock_desde, p.id, p.numero, p.cerrado_en, p.vehiculo_id,
           case when p.vehiculo_id is not null and public.puede_vehiculo(p.vehiculo_id, 'vehiculos.ver') then v.titulo end,
           p.vehiculo_etiqueta
      from unnest(v_ids) with ordinality as u(id, n)
      join public.repuestos_items i on i.id = u.id
      join public.repuestos_proyectos p on p.id = i.proyecto_id
      left join public.vehiculos v on v.id = p.vehiculo_id
     order by u.n;
end;
$$;
comment on function public.repuestos_stock_listar(uuid, timestamp with time zone, uuid, integer) is 'El stock de repuestos de un flujo: ítems vivos en stock por cursor (en_stock_desde desc, id desc), la página más una; vacía sin repuestos.ver.';
revoke all on function public.repuestos_stock_listar(uuid, timestamp with time zone, uuid, integer) from public, anon;
grant execute on function public.repuestos_stock_listar(uuid, timestamp with time zone, uuid, integer) to authenticated, service_role;
