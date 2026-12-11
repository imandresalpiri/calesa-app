-- El stock de repuestos con lo que lleva la hoja de la persona (T931): de qué vehículo y cliente vino, dónde está (la fase del ítem), el precio, el tipo y la condición y las
-- observaciones; y dos filtros que acota la base: «dónde está» (`p_fase`) y «desde antes de» (`p_antes_de`, para «Más de 30 días»). La lectura y el orden siguen siendo los
-- de siempre (`repuestos_items_en_stock_idx`, cursor `(en_stock_desde, id)`): quien llama sigue sin saber un total.
drop function public.repuestos_stock_listar(uuid, timestamptz, uuid, integer);

create function public.repuestos_stock_listar(
  p_flujo uuid,
  p_cursor_en timestamptz,
  p_cursor_id uuid,
  p_tamano integer,
  p_fase uuid default null,
  p_antes_de timestamptz default null
) returns table (
  id uuid,
  descripcion text,
  stock_cantidad integer,
  en_stock_desde timestamptz,
  proyecto_id uuid,
  proyecto_numero bigint,
  proyecto_cerrado_en timestamptz,
  vehiculo_id uuid,
  vehiculo_titulo text,
  vehiculo_etiqueta text,
  vehiculo_vin text,
  cliente_nombre text,
  cliente_oculto boolean,
  precio_cliente numeric,
  moneda text,
  fase_id uuid,
  fase_nombre text,
  fase_color text,
  tipo_pieza text,
  condicion text,
  notas text
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  -- TAMANO_DE_PAGINA_POR_DEFECTO (50), máximo 100, más una para saber si hay otra.
  v_n integer := public._acotar_pagina(p_tamano, 50, 100) + 1;
  v_max uuid := 'ffffffff-ffff-ffff-ffff-ffffffffffff'::uuid;
  -- Sin cursor, desde el final; «desde antes de» sólo achica ese tramo: en variables, la comparación de filas sigue siendo condición de índice.
  v_en timestamptz := coalesce(p_cursor_en, 'infinity'::timestamptz);
  v_id uuid := coalesce(p_cursor_id, v_max);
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
  if p_antes_de is not null and (p_antes_de, v_max) < (v_en, v_id) then
    v_en := p_antes_de;
    v_id := v_max;
  end if;

  -- repuestos_items_en_stock_idx: (en_stock_desde desc, id desc) where en_stock_desde is not null and eliminado_en is null; el flujo, del proyecto por su PK; «dónde está» es
  -- un filtro sobre lo que el índice ya trae. Crece con el stock de todos los flujos, no con los ítems: lo que sale de stock deja el índice.
  select array_agg(x.id order by x.en_stock_desde desc, x.id desc) into v_ids
  from (
    select i.id, i.en_stock_desde from public.repuestos_items i
    join public.repuestos_proyectos p on p.id = i.proyecto_id
    where i.en_stock_desde is not null and i.eliminado_en is null and p.flujo_id = p_flujo
      and (i.en_stock_desde, i.id) < (v_en, v_id)
      and (p_fase is null or i.fase_id = p_fase)
    order by i.en_stock_desde desc, i.id desc
    limit v_n
  ) x;
  if v_ids is null then
    return;
  end if;

  return query
    select i.id, i.descripcion, i.stock_cantidad, i.en_stock_desde, p.id, p.numero, p.cerrado_en, p.vehiculo_id,
           case when p.vehiculo_id is not null and public.puede_vehiculo(p.vehiculo_id, 'vehiculos.ver') then v.titulo end,
           p.vehiculo_etiqueta,
           case when p.vehiculo_id is null then p.vin
                when public.puede_vehiculo(p.vehiculo_id, 'vehiculos.ver') then v.vin end,
           -- El cliente de un proyecto con lead es el lead, si quien mira lo ve; si no, «oculto» y sin nombre (nunca el escrito ni el teléfono).
           case when p.lead_id is null then p.cliente_nombre
                when public.puede_lead(p.lead_id, 'leads.ver') then l.nombre end,
           p.lead_id is not null and not public.puede_lead(p.lead_id, 'leads.ver'),
           i.precio_cliente, i.moneda::text, i.fase_id, f.nombre, f.color, tp.nombre, co.nombre,
           left(i.notas, 300)
      from unnest(v_ids) with ordinality as u(id, n)
      join public.repuestos_items i on i.id = u.id
      join public.repuestos_proyectos p on p.id = i.proyecto_id
      left join public.vehiculos v on v.id = p.vehiculo_id
      left join public.leads l on l.id = p.lead_id
      left join public.fases f on f.id = i.fase_id
      left join public.repuestos_catalogos tp on tp.id = i.tipo_pieza_id
      left join public.repuestos_catalogos co on co.id = i.condicion_id
     order by u.n;
end;
$$;

comment on function public.repuestos_stock_listar(uuid, timestamptz, uuid, integer, uuid, timestamptz) is
  'El stock de repuestos de un flujo: ítems vivos en stock por cursor (en_stock_desde desc, id desc), la página más una, con su vehículo, VIN, cliente, fase, precio, tipo, condición y observaciones; filtra por fase y «desde antes de». Vacía sin repuestos.ver.';

revoke all on function public.repuestos_stock_listar(uuid, timestamptz, uuid, integer, uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.repuestos_stock_listar(uuid, timestamptz, uuid, integer, uuid, timestamptz) to authenticated, service_role;
