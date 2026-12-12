-- La lista de proyectos de repuestos para reconocer cada uno de un vistazo (T929): de quién es (nombre y teléfono, con la regla de la ficha que quien mira puede abrir), de qué
-- vehículo (VIN y portada, también del inventario) y, ordenada por «AP más próximo», lo que vence antes. La lectura sigue siendo la de siempre: cursor, la página más una y el
-- resumen por fase en la misma llamada.

-- ——— Índices del orden «AP más próximo» ———
-- Con AP, por (flujo, vencimiento, número); sin AP, por (flujo, número desc), sin recorrer los que sí lo tienen.
create index repuestos_proyectos_ap_idx on public.repuestos_proyectos using btree (flujo_id, ap_vence_el, numero)
  where eliminado_en is null and ap_vence_el is not null;
create index repuestos_proyectos_sin_ap_idx on public.repuestos_proyectos using btree (flujo_id, numero desc)
  where eliminado_en is null and ap_vence_el is null;

-- ——— La preferencia «Tabla | Tarjetas» de la lista de proyectos ———
alter table public.preferencias_usuario
  add constraint preferencias_vista_de_proyectos_valida
  check (clave <> 'repuestos.proyectos_vista' or valor = any (array['"tabla"'::jsonb, '"tarjetas"'::jsonb]));

-- ——— La lista ———
drop function public.repuestos_proyectos_listar(bigint, integer, text, text, uuid);

create function public.repuestos_proyectos_listar(
  p_cursor bigint, p_tamano integer, p_q text, p_estado text, p_flujo uuid default null, p_orden text default null, p_cursor_ap date default null)
returns table (id uuid, numero bigint, vehiculo_id uuid, vehiculo_titulo text, vehiculo_etiqueta text, vin text, cliente_nombre text,
  cerrado_en timestamptz, items integer, pendientes integer, en_stock integer, terminados integer, ultima_actividad timestamptz,
  actualizado_en timestamptz, ap_vence_el date, fases jsonb, cliente_oculto boolean, cliente_telefono text, cliente_telefono_cc text,
  vehiculo_portada text)
language plpgsql
stable
security definer
set search_path = ''
as $_$
#variable_conflict use_column
declare
  -- TAMANO_DE_PAGINA_POR_DEFECTO (50), máximo 100, más una para saber si hay otra.
  v_n integer := public._acotar_pagina(p_tamano, 50, 100) + 1;
  v_q text := nullif(btrim(p_q), '');
  v_numero bigint;
  v_patron text;
  v_ids uuid[];
  v_con uuid[];
  -- Los flujos de los orígenes apagados (decenas a lo sumo): sus proyectos cerrados no se listan; los abiertos, hasta cerrarse.
  v_apagados uuid[];
  -- El cliente por trabajo: con el proyecto abierto, quien tiene `repuestos.cliente.ver` ve a su cliente aunque no sea de su cartera.
  v_trabajo boolean;
begin
  perform public.assert_activo();
  if p_estado is not null and p_estado not in ('abiertos', 'cerrados') then
    raise exception 'El estado de la lista no es válido.' using errcode = '22023', hint = 'estado';
  end if;
  if p_orden is not null and p_orden not in ('ap') then
    raise exception 'El orden de la lista no es válido.' using errcode = '22023', hint = 'orden';
  end if;
  -- Un cursor de AP sólo existe con ese orden y su número.
  if p_cursor_ap is not null and (p_orden is distinct from 'ap' or p_cursor is null or not isfinite(p_cursor_ap)) then
    raise exception 'El cursor de la lista no es válido.' using errcode = '22023', hint = 'cursor';
  end if;
  if p_orden = 'ap' and p_flujo is null then
    raise exception 'Ordenar por AP pide el flujo de un origen.' using errcode = '22023', hint = 'flujo';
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
  v_trabajo := public.tiene_permiso('repuestos.cliente.ver');

  -- De un flujo, repuestos_proyectos_flujo_idx: (flujo_id, numero desc); de todos, repuestos_proyectos_numero_key: (numero). Una consulta por forma, para que
  -- el flujo y el cursor queden como condición de índice; estado y texto, como filtro.
  if p_orden = 'ap' then
    -- «AP más próximo»: primero los que tienen AP, por (vencimiento, número) de repuestos_proyectos_ap_idx (con cursor, la comparación de filas es condición de
    -- índice); después los que no, por número desc de repuestos_proyectos_sin_ap_idx. El cursor de la segunda parte es sólo el número.
    if p_cursor is null or p_cursor_ap is not null then
      if p_cursor is null then
        select array_agg(x.id order by x.ap_vence_el, x.numero) into v_con
        from (
          select p.id, p.ap_vence_el, p.numero from public.repuestos_proyectos p
          where p.flujo_id = p_flujo and p.eliminado_en is null and p.ap_vence_el is not null
            and (p_estado is null or (p_estado = 'cerrados') = (p.cerrado_en is not null))
            and (p.cerrado_en is null or p.flujo_id <> all (v_apagados))
            and (v_patron is null or p.numero = v_numero or p.vehiculo_etiqueta ilike v_patron or p.vin ilike v_patron or p.cliente_nombre ilike v_patron)
          order by p.ap_vence_el, p.numero
          limit v_n
        ) x;
      else
        select array_agg(x.id order by x.ap_vence_el, x.numero) into v_con
        from (
          select p.id, p.ap_vence_el, p.numero from public.repuestos_proyectos p
          where p.flujo_id = p_flujo and p.eliminado_en is null and p.ap_vence_el is not null
            and (p.ap_vence_el, p.numero) > (p_cursor_ap, p_cursor)
            and (p_estado is null or (p_estado = 'cerrados') = (p.cerrado_en is not null))
            and (p.cerrado_en is null or p.flujo_id <> all (v_apagados))
            and (v_patron is null or p.numero = v_numero or p.vehiculo_etiqueta ilike v_patron or p.vin ilike v_patron or p.cliente_nombre ilike v_patron)
          order by p.ap_vence_el, p.numero
          limit v_n
        ) x;
      end if;
    end if;
    if coalesce(cardinality(v_con), 0) < v_n then
      if p_cursor is null or p_cursor_ap is not null then
        select array_agg(x.id order by x.numero desc) into v_ids
        from (
          select p.id, p.numero from public.repuestos_proyectos p
          where p.flujo_id = p_flujo and p.eliminado_en is null and p.ap_vence_el is null
            and (p_estado is null or (p_estado = 'cerrados') = (p.cerrado_en is not null))
            and (p.cerrado_en is null or p.flujo_id <> all (v_apagados))
            and (v_patron is null or p.numero = v_numero or p.vehiculo_etiqueta ilike v_patron or p.vin ilike v_patron or p.cliente_nombre ilike v_patron)
          order by p.numero desc
          limit v_n - coalesce(cardinality(v_con), 0)
        ) x;
      else
        select array_agg(x.id order by x.numero desc) into v_ids
        from (
          select p.id, p.numero from public.repuestos_proyectos p
          where p.flujo_id = p_flujo and p.eliminado_en is null and p.ap_vence_el is null and p.numero < p_cursor
            and (p_estado is null or (p_estado = 'cerrados') = (p.cerrado_en is not null))
            and (p.cerrado_en is null or p.flujo_id <> all (v_apagados))
            and (v_patron is null or p.numero = v_numero or p.vehiculo_etiqueta ilike v_patron or p.vin ilike v_patron or p.cliente_nombre ilike v_patron)
          order by p.numero desc
          limit v_n
        ) x;
      end if;
    end if;
    v_ids := coalesce(v_con, array[]::uuid[]) || coalesce(v_ids, array[]::uuid[]);
    if cardinality(v_ids) = 0 then
      v_ids := null;
    end if;
  elsif p_flujo is null and p_cursor is null then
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

  -- Las cuentas y los ítems por fase salen de un solo agrupado sobre los mismos ≤ 201 ítems por proyecto (repuestos_items_proyecto_id_idx): a lo sumo una
  -- entrada por fase del flujo, más la de los ítems sin fase (al final). Las cuentas por fase incluyen los ítems en stock. El cliente y el vehículo salen
  -- de la página, nunca de una lectura por proyecto: el lead por su PK, la portada por vehiculos_portada_unica.
  return query
    select p.id, p.numero, p.vehiculo_id,
           case when k.ve_vehiculo then v.titulo end,
           p.vehiculo_etiqueta,
           -- El VIN de un externo es el escrito; el de un vehículo del inventario, sólo si quien mira lo ve.
           case when p.vehiculo_id is null then p.vin when k.ve_vehiculo then v.vin end,
           -- Un proyecto con lead muestra al lead (el que ve o el que da el trabajo), nunca el nombre escrito: sin acceso, «oculto» y sin datos.
           case when p.lead_id is null then p.cliente_nombre when k.ve_lead or k.por_trabajo then l.nombre end,
           p.cerrado_en,
           coalesce(c.items, 0)::integer,
           (coalesce(c.items, 0) - coalesce(c.en_stock, 0) - coalesce(c.terminados, 0))::integer,
           coalesce(c.en_stock, 0)::integer,
           coalesce(c.terminados, 0)::integer,
           greatest(p.actualizado_en, c.ultima),
           p.actualizado_en,
           p.ap_vence_el,
           coalesce(c.fases, '[]'::jsonb),
           p.lead_id is not null and not (k.ve_lead or k.por_trabajo),
           -- La regla de la ficha que se puede abrir: en la cartera o por trabajo, completo; un lead que se ve fuera de la cartera, enmascarado.
           case when p.lead_id is null then p.cliente_telefono
                when k.por_trabajo then l.telefono_principal
                when k.ve_lead then public.telefono_lead(p.lead_id) end,
           case when p.lead_id is not null and (k.ve_lead or k.por_trabajo) then l.telefono_cc end,
           case when k.ve_vehiculo then
             (select i.ruta_miniatura from public.vehiculos_imagenes i where i.vehiculo_id = p.vehiculo_id and i.es_portada limit 1) end
      from unnest(v_ids) with ordinality as u(id, n)
      join public.repuestos_proyectos p on p.id = u.id
      left join public.vehiculos v on v.id = p.vehiculo_id
      left join public.leads l on l.id = p.lead_id
      cross join lateral (
        select coalesce(p.vehiculo_id is not null and public.puede_vehiculo(p.vehiculo_id, 'vehiculos.ver'), false) as ve_vehiculo,
               coalesce(p.lead_id is not null and public.puede_lead(p.lead_id, 'leads.ver'), false) as ve_lead,
               coalesce(p.lead_id is not null and v_trabajo and p.cerrado_en is null and l.id is not null and l.eliminado_en is null
                        and not public.lead_en_limbo(l.id), false) as por_trabajo
      ) k
      left join lateral (
        select sum(g.items) as items, sum(g.en_stock) as en_stock, sum(g.terminados) as terminados, max(g.ultima) as ultima,
               jsonb_agg(jsonb_build_object('fase_id', g.fase_id, 'nombre', g.nombre, 'color', g.color, 'items', g.items)
                         order by g.orden nulls last, g.nombre, g.fase_id) as fases
          from (
            select i.fase_id, f.nombre, f.color, f.orden,
                   count(*) as items,
                   count(*) filter (where i.en_stock_desde is not null) as en_stock,
                   count(*) filter (where i.en_stock_desde is null and f.es_final) as terminados,
                   max(i.actualizado_en) as ultima
              from (select i2.fase_id, i2.en_stock_desde, i2.actualizado_en
                      from public.repuestos_items i2
                     where i2.proyecto_id = p.id and i2.eliminado_en is null
                     limit 201) i
              left join public.fases f on f.id = i.fase_id
             group by i.fase_id, f.nombre, f.color, f.orden
          ) g
      ) c on true
     order by u.n;
end;
$_$;

alter function public.repuestos_proyectos_listar(bigint, integer, text, text, uuid, text, date) owner to postgres;

comment on function public.repuestos_proyectos_listar(bigint, integer, text, text, uuid, text, date) is
  'La lista de proyectos de repuestos: por cursor sobre numero desc, sólo vivos, de un flujo (p_flujo) o de todos, con las cuentas de hasta 201 ítems por proyecto, su vencimiento AP y esos ítems por fase (fases: [{fase_id, nombre, color, items}], los sin fase al final). p_orden = ''ap'' (con flujo) pone primero los que tienen AP, por (vencimiento, número) con cursor (p_cursor_ap, p_cursor), y después los que no, por número desc. Cada fila trae su cliente como lo vería quien mira (nombre y teléfono del lead si lo ve o lo da el trabajo; cliente_oculto si no; el teléfono enmascarado fuera de la cartera) y su vehículo con VIN y portada si lo ve. Sin los cerrados de un origen que ya no usa repuestos. Vacía sin repuestos.ver.';

revoke all on function public.repuestos_proyectos_listar(bigint, integer, text, text, uuid, text, date) from public, anon, authenticated;
grant execute on function public.repuestos_proyectos_listar(bigint, integer, text, text, uuid, text, date) to authenticated, service_role;
