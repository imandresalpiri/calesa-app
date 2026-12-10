-- La búsqueda en el bloque «Vehículos» de la ficha del lead (`docs/GLOSARIO.md` › «Búsqueda en un bloque»): `lead_relacionados` y
-- `lead_relacionados_pagina` suman `p_texto` (nulo o corto: la lectura de siempre). Coincide el título, el VIN o el lote del vehículo, sin
-- tildes ni mayúsculas (`_patron_de_la_ficha`). Con término, cada ventana del resumen filtra visibilidad y texto antes de su `limit` y es de
-- 11 (el conteo llega a «10+»): lo que quien mira no ve no entra, así que ni coincide ni se cuenta (`ocultos` es 0; un VIN oculto no se
-- insinúa). Cada consulta sigue por su índice del lead.
drop function public.lead_relacionados(uuid, integer);

create function public.lead_relacionados(p_lead uuid, p_primeros integer default 3, p_texto text default null)
  returns jsonb
  language plpgsql stable security definer
  set search_path = ''
  set random_page_cost = 1.1
as $$
declare
  v_yo uuid := (select auth.uid());
  v_n int := public._acotar_pagina(p_primeros, 3, 5);
  v_patron text := public._patron_de_la_ficha(p_texto);
  -- La ventana de cada grupo: 101 (el conteo llega a «100+»); con término, 11 («10+»).
  v_ventana int := case when public._patron_de_la_ficha(p_texto) is null then 101 else 11 end;
  v_vtodos uuid[] := public.origenes_con_alcance('vehiculos.ver', 'todos');
  v_vpropios uuid[] := public.origenes_con_alcance('vehiculos.ver', 'propios');
  v_ctodos uuid[] := public.origenes_con_alcance('cotizaciones.ver', 'todos');
  v_cpropios uuid[] := public.origenes_con_alcance('cotizaciones.ver', 'propios');
  v_pv uuid[] := public.origenes_con_alcance('cotizaciones.privadas.ver', 'propios');
  v_cartera boolean := public.en_cartera(p_lead);
  v_vinculados jsonb;
  v_interesados jsonb;
  v_cotizados jsonb;
begin
  if not public.puede_lead(p_lead, 'leads.ver') or not public.tiene_permiso('vehiculos.ver') then
    raise exception 'No encontramos este lead o no tienes acceso.' using errcode = '42501';
  end if;

  -- Vinculado: la ventana por vehiculos_vinculos_lead_abierto_idx y la pk de vehiculos.
  with ventana as materialized (
    select k.vehiculo_id, k.desde,
           (v.origen_id = any (v_vtodos)
            or (v.origen_id = any (v_vpropios)
                and (v.creado_por = v_yo or (v.lead_id is not null and case when v.lead_id = p_lead then v_cartera else public.en_cartera(v.lead_id) end)))) as visible
      from public.vehiculos_vinculos k
      join public.vehiculos v on v.id = k.vehiculo_id and v.eliminado_en is null
     where k.lead_id = p_lead and k.hasta is null
       and (v_patron is null
            or ((public._sin_tildes(v.titulo) like v_patron or public._sin_tildes(v.vin) like v_patron or public._sin_tildes(v.lote) like v_patron)
                and (v.origen_id = any (v_vtodos)
                     or (v.origen_id = any (v_vpropios)
                         and (v.creado_por = v_yo or (v.lead_id is not null and case when v.lead_id = p_lead then v_cartera else public.en_cartera(v.lead_id) end))))))
     order by k.desde desc, k.vehiculo_id desc
     limit v_ventana)
  select jsonb_build_object(
           'leidos', count(*),
           'ocultos', count(*) filter (where not visible),
           'filas', coalesce((
             select jsonb_agg(public._vehiculo_resumen(v) || jsonb_build_object('desde', f.desde)
                              order by f.desde desc, f.vehiculo_id desc)
               from (select * from ventana w where w.visible order by w.desde desc, w.vehiculo_id desc limit v_n) f
               join public.vehiculos v on v.id = f.vehiculo_id),
             '[]'::jsonb))
    into v_vinculados
    from ventana;

  -- Interesado: vehiculos_interesados_lead_reciente_idx.
  with ventana as materialized (
    select i.vehiculo_id, i.nota, i.creado_en, i.usuario_id,
           (v.origen_id = any (v_vtodos)
            or (v.origen_id = any (v_vpropios)
                and (v.creado_por = v_yo or (v.lead_id is not null and case when v.lead_id = p_lead then v_cartera else public.en_cartera(v.lead_id) end)))) as visible
      from public.vehiculos_interesados i
      join public.vehiculos v on v.id = i.vehiculo_id and v.eliminado_en is null
     where i.lead_id = p_lead
       and (v_patron is null
            or ((public._sin_tildes(v.titulo) like v_patron or public._sin_tildes(v.vin) like v_patron or public._sin_tildes(v.lote) like v_patron)
                and (v.origen_id = any (v_vtodos)
                     or (v.origen_id = any (v_vpropios)
                         and (v.creado_por = v_yo or (v.lead_id is not null and case when v.lead_id = p_lead then v_cartera else public.en_cartera(v.lead_id) end))))))
     order by i.creado_en desc, i.vehiculo_id desc
     limit v_ventana)
  select jsonb_build_object(
           'leidos', count(*),
           'ocultos', count(*) filter (where not visible),
           'filas', coalesce((
             select jsonb_agg(public._vehiculo_resumen(v)
                              || jsonb_build_object('nota', f.nota, 'creado_en', f.creado_en,
                                   'por_nombre', (select p.nombre from public.perfiles p where p.id = f.usuario_id))
                              order by f.creado_en desc, f.vehiculo_id desc)
               from (select * from ventana w where w.visible order by w.creado_en desc, w.vehiculo_id desc limit v_n) f
               join public.vehiculos v on v.id = f.vehiculo_id),
             '[]'::jsonb))
    into v_interesados
    from ventana;

  -- Cotizado: sólo con cotizaciones.ver en algún origen. cotizaciones_relacion_lead_idx, agrupadas por vehículo. Con término, sólo las que
  -- quien mira ve, de un vehículo que ve y que coincide (por su pk).
  if cardinality(v_cpropios) > 0 then
    with ventana as materialized (
      select c.id, c.numero, c.clase, c.creado_en, c.vehiculo_id, c.origen_id, c.creado_por
        from public.cotizaciones c
       where c.lead_id = p_lead and c.vehiculo_id is not null
         and c.eliminado_en is null and c.estado in ('activa', 'reportada')
         and c.origen_id = any (v_cpropios)
         -- Una privada ajena que no se ve no entra a la ventana: no cuenta ni como oculta.
         and (not c.privada or c.creado_por = v_yo or c.origen_id = any (v_pv))
         and (v_patron is null
              or ((c.origen_id = any (v_ctodos) or (c.origen_id = any (v_cpropios) and (c.creado_por = v_yo or v_cartera)))
                  and exists (
                    select 1 from public.vehiculos v
                     where v.id = c.vehiculo_id and v.eliminado_en is null
                       and (public._sin_tildes(v.titulo) like v_patron or public._sin_tildes(v.vin) like v_patron or public._sin_tildes(v.lote) like v_patron)
                       and (v.origen_id = any (v_vtodos)
                            or (v.origen_id = any (v_vpropios)
                                and (v.creado_por = v_yo or (v.lead_id is not null and case when v.lead_id = p_lead then v_cartera else public.en_cartera(v.lead_id) end)))))))
       order by c.creado_en desc, c.id desc
       limit v_ventana),
    marcada as (
      select w.*,
             (v.origen_id = any (v_vtodos)
              or (v.origen_id = any (v_vpropios)
                  and (v.creado_por = v_yo or (v.lead_id is not null and case when v.lead_id = p_lead then v_cartera else public.en_cartera(v.lead_id) end)))) as vehiculo_visible,
             (w.origen_id = any (v_ctodos)
              or (w.origen_id = any (v_cpropios) and (w.creado_por = v_yo or v_cartera))) as cot_visible
        from ventana w
        join public.vehiculos v on v.id = w.vehiculo_id and v.eliminado_en is null),
    reps as (
      select distinct on (m.vehiculo_id) m.*
        from marcada m
       where m.vehiculo_visible and m.cot_visible
       order by m.vehiculo_id, m.creado_en desc, m.id desc)
    select jsonb_build_object(
             'ventana_llena', (select count(*) from ventana) >= v_ventana,
             'leidos', (select count(distinct m.vehiculo_id) from marcada m),
             'ocultos', (select count(distinct m.vehiculo_id) from marcada m) - (select count(*) from reps),
             'filas', coalesce((
               select jsonb_agg(public._vehiculo_resumen(v)
                                || jsonb_build_object('cotizacion', jsonb_build_object(
                                     'id', f.id, 'numero', f.numero, 'clase', f.clase, 'creado_en', f.creado_en))
                                order by f.creado_en desc, f.id desc)
                 from (select * from reps r order by r.creado_en desc, r.id desc limit v_n) f
                 join public.vehiculos v on v.id = f.vehiculo_id),
               '[]'::jsonb))
      into v_cotizados;
  end if;

  return jsonb_build_object(
    'puedo_actuar', public.puede_actuar_lead(p_lead, 'leads.editar'),
    'vinculados', v_vinculados,
    'interesados', v_interesados,
    'cotizados', v_cotizados);
end;
$$;

comment on function public.lead_relacionados(uuid, integer, text) is 'Los relacionados de un lead en una lectura: vinculados, interesados y cotizados (null sin cotizaciones.ver). Mismo molde que vehiculo_relacionados(). Con p_texto (2 caracteres o más: _patron_de_la_ficha), sólo los vehículos que quien mira ve y cuyo título, VIN o lote coincide, en ventanas de 11 (ocultos 0). 42501 si no ve el lead o no tiene vehiculos.ver.';

revoke all on function public.lead_relacionados(uuid, integer, text) from public, anon;
grant execute on function public.lead_relacionados(uuid, integer, text) to authenticated, service_role;

drop function public.lead_relacionados_pagina(uuid, text, timestamptz, uuid, integer);

create function public.lead_relacionados_pagina(
  p_lead uuid,
  p_tipo text,
  p_cursor_en timestamptz default null,
  p_cursor_id uuid default null,
  p_tamano integer default 20,
  p_texto text default null
) returns jsonb
  language plpgsql stable security definer
  set search_path = ''
  set random_page_cost = 1.1
as $$
declare
  v_yo uuid := (select auth.uid());
  v_n int := public._acotar_pagina(p_tamano, 20, 20) + 1;
  v_patron text := public._patron_de_la_ficha(p_texto);
  v_vtodos uuid[] := public.origenes_con_alcance('vehiculos.ver', 'todos');
  v_vpropios uuid[] := public.origenes_con_alcance('vehiculos.ver', 'propios');
  v_ctodos uuid[] := public.origenes_con_alcance('cotizaciones.ver', 'todos');
  v_cpropios uuid[] := public.origenes_con_alcance('cotizaciones.ver', 'propios');
  v_pv uuid[] := public.origenes_con_alcance('cotizaciones.privadas.ver', 'propios');
  v_cartera boolean := public.en_cartera(p_lead);
  c refcursor;
  r record;
  v_ids uuid[] := array[]::uuid[];
  v_filas jsonb := '[]'::jsonb;
  v_vistas int := 0;
  v_recorridas int := 0;
  v_lote int;
  v_c_en timestamptz := p_cursor_en;
  v_c_id uuid := p_cursor_id;
begin
  if p_tipo is null or p_tipo not in ('vinculado', 'interesado', 'cotizado') then
    raise exception 'El tipo de relación no es válido.' using errcode = '22023';
  end if;
  if not public.puede_lead(p_lead, 'leads.ver') or not public.tiene_permiso('vehiculos.ver') then
    raise exception 'No encontramos este lead o no tienes acceso.' using errcode = '42501';
  end if;
  if p_tipo = 'cotizado' and cardinality(v_cpropios) = 0 then
    return jsonb_build_object('filas', '[]'::jsonb, 'cortada', false);
  end if;
  if (p_cursor_en is null) <> (p_cursor_id is null) then
    raise exception 'El cursor está incompleto.' using errcode = '22023';
  end if;

  -- Con `p_texto`, cada consulta filtra además por el título, el VIN o el lote del vehículo (ya unido por su pk), antes de su `limit`.
  loop
    v_lote := 0;
    if p_tipo = 'vinculado' then
      if v_c_en is null then
        -- vehiculos_vinculos_lead_abierto_idx
        open c for
          select k.vehiculo_id as id, k.vehiculo_id, k.desde as creado_en, null::text as nota, null::uuid as usuario_id,
                 null::bigint as numero, null::public.clase_cotizacion as clase,
                 (v.origen_id = any (v_vtodos)
                  or (v.origen_id = any (v_vpropios)
                      and (v.creado_por = v_yo or (v.lead_id is not null and case when v.lead_id = p_lead then v_cartera else public.en_cartera(v.lead_id) end)))) as visible
            from public.vehiculos_vinculos k
            join public.vehiculos v on v.id = k.vehiculo_id and v.eliminado_en is null
           where k.lead_id = p_lead and k.hasta is null
             and (v_patron is null or public._sin_tildes(v.titulo) like v_patron or public._sin_tildes(v.vin) like v_patron or public._sin_tildes(v.lote) like v_patron)
           order by k.desde desc, k.vehiculo_id desc
           limit 100;
      else
        open c for
          select k.vehiculo_id as id, k.vehiculo_id, k.desde as creado_en, null::text as nota, null::uuid as usuario_id,
                 null::bigint as numero, null::public.clase_cotizacion as clase,
                 (v.origen_id = any (v_vtodos)
                  or (v.origen_id = any (v_vpropios)
                      and (v.creado_por = v_yo or (v.lead_id is not null and case when v.lead_id = p_lead then v_cartera else public.en_cartera(v.lead_id) end)))) as visible
            from public.vehiculos_vinculos k
            join public.vehiculos v on v.id = k.vehiculo_id and v.eliminado_en is null
           where k.lead_id = p_lead and k.hasta is null and (k.desde, k.vehiculo_id) < (v_c_en, v_c_id)
             and (v_patron is null or public._sin_tildes(v.titulo) like v_patron or public._sin_tildes(v.vin) like v_patron or public._sin_tildes(v.lote) like v_patron)
           order by k.desde desc, k.vehiculo_id desc
           limit 100;
      end if;
    elsif p_tipo = 'interesado' then
      if v_c_en is null then
        -- vehiculos_interesados_lead_reciente_idx
        open c for
          select i.vehiculo_id as id, i.vehiculo_id, i.creado_en, i.nota, i.usuario_id,
                 null::bigint as numero, null::public.clase_cotizacion as clase,
                 (v.origen_id = any (v_vtodos)
                  or (v.origen_id = any (v_vpropios)
                      and (v.creado_por = v_yo or (v.lead_id is not null and case when v.lead_id = p_lead then v_cartera else public.en_cartera(v.lead_id) end)))) as visible
            from public.vehiculos_interesados i
            join public.vehiculos v on v.id = i.vehiculo_id and v.eliminado_en is null
           where i.lead_id = p_lead
             and (v_patron is null or public._sin_tildes(v.titulo) like v_patron or public._sin_tildes(v.vin) like v_patron or public._sin_tildes(v.lote) like v_patron)
           order by i.creado_en desc, i.vehiculo_id desc
           limit 100;
      else
        open c for
          select i.vehiculo_id as id, i.vehiculo_id, i.creado_en, i.nota, i.usuario_id,
                 null::bigint as numero, null::public.clase_cotizacion as clase,
                 (v.origen_id = any (v_vtodos)
                  or (v.origen_id = any (v_vpropios)
                      and (v.creado_por = v_yo or (v.lead_id is not null and case when v.lead_id = p_lead then v_cartera else public.en_cartera(v.lead_id) end)))) as visible
            from public.vehiculos_interesados i
            join public.vehiculos v on v.id = i.vehiculo_id and v.eliminado_en is null
           where i.lead_id = p_lead and (i.creado_en, i.vehiculo_id) < (v_c_en, v_c_id)
             and (v_patron is null or public._sin_tildes(v.titulo) like v_patron or public._sin_tildes(v.vin) like v_patron or public._sin_tildes(v.lote) like v_patron)
           order by i.creado_en desc, i.vehiculo_id desc
           limit 100;
      end if;
    elsif v_c_en is null then
      -- cotizaciones_relacion_lead_idx; la sonda de «otra más nueva del mismo par» va por cotizaciones_relacion_par_idx.
      open c for
        select c1.id, c1.creado_en, null::text as nota, null::uuid as usuario_id, c1.numero, c1.clase, c1.vehiculo_id,
               (v.origen_id = any (v_vtodos)
                or (v.origen_id = any (v_vpropios)
                    and (v.creado_por = v_yo or (v.lead_id is not null and case when v.lead_id = p_lead then v_cartera else public.en_cartera(v.lead_id) end))))
               and (c1.origen_id = any (v_ctodos) or (c1.origen_id = any (v_cpropios) and (c1.creado_por = v_yo or v_cartera)))
               and (not c1.privada or c1.creado_por = v_yo or c1.origen_id = any (v_pv))
               and not exists (
                 select 1 from public.cotizaciones c2
                  where c2.vehiculo_id = c1.vehiculo_id and c2.lead_id = c1.lead_id
                    and c2.eliminado_en is null and c2.estado in ('activa', 'reportada')
                    and (c2.creado_en, c2.id) > (c1.creado_en, c1.id)
                    and (c2.origen_id = any (v_ctodos)
                         or (c2.origen_id = any (v_cpropios) and (c2.creado_por = v_yo or v_cartera)))
                    and (not c2.privada or c2.creado_por = v_yo or c2.origen_id = any (v_pv))) as visible
          from public.cotizaciones c1
          join public.vehiculos v on v.id = c1.vehiculo_id and v.eliminado_en is null
         where c1.lead_id = p_lead and c1.vehiculo_id is not null
           and c1.eliminado_en is null and c1.estado in ('activa', 'reportada')
           and (v_patron is null or public._sin_tildes(v.titulo) like v_patron or public._sin_tildes(v.vin) like v_patron or public._sin_tildes(v.lote) like v_patron)
         order by c1.creado_en desc, c1.id desc
         limit 100;
    else
      open c for
        select c1.id, c1.creado_en, null::text as nota, null::uuid as usuario_id, c1.numero, c1.clase, c1.vehiculo_id,
               (v.origen_id = any (v_vtodos)
                or (v.origen_id = any (v_vpropios)
                    and (v.creado_por = v_yo or (v.lead_id is not null and case when v.lead_id = p_lead then v_cartera else public.en_cartera(v.lead_id) end))))
               and (c1.origen_id = any (v_ctodos) or (c1.origen_id = any (v_cpropios) and (c1.creado_por = v_yo or v_cartera)))
               and (not c1.privada or c1.creado_por = v_yo or c1.origen_id = any (v_pv))
               and not exists (
                 select 1 from public.cotizaciones c2
                  where c2.vehiculo_id = c1.vehiculo_id and c2.lead_id = c1.lead_id
                    and c2.eliminado_en is null and c2.estado in ('activa', 'reportada')
                    and (c2.creado_en, c2.id) > (c1.creado_en, c1.id)
                    and (c2.origen_id = any (v_ctodos)
                         or (c2.origen_id = any (v_cpropios) and (c2.creado_por = v_yo or v_cartera)))
                    and (not c2.privada or c2.creado_por = v_yo or c2.origen_id = any (v_pv))) as visible
          from public.cotizaciones c1
          join public.vehiculos v on v.id = c1.vehiculo_id and v.eliminado_en is null
         where c1.lead_id = p_lead and c1.vehiculo_id is not null
           and c1.eliminado_en is null and c1.estado in ('activa', 'reportada')
           and (c1.creado_en, c1.id) < (v_c_en, v_c_id)
           and (v_patron is null or public._sin_tildes(v.titulo) like v_patron or public._sin_tildes(v.vin) like v_patron or public._sin_tildes(v.lote) like v_patron)
         order by c1.creado_en desc, c1.id desc
         limit 100;
    end if;

    loop
      fetch c into r;
      exit when not found;
      v_lote := v_lote + 1;
      v_recorridas := v_recorridas + 1;
      v_c_en := r.creado_en;
      v_c_id := r.id;
      if r.visible then
        v_vistas := v_vistas + 1;
        -- Cada fila que se devuelve: el id de su vehículo y lo propio de su tipo (la cotización, la nota, la fecha del vínculo).
        v_ids := v_ids || r.vehiculo_id;
        v_filas := v_filas || case p_tipo
          when 'vinculado' then jsonb_build_object('desde', r.creado_en)
          when 'interesado' then jsonb_build_object('nota', r.nota, 'creado_en', r.creado_en,
            'por_nombre', (select p.nombre from public.perfiles p where p.id = r.usuario_id))
          else jsonb_build_object('cotizacion', jsonb_build_object(
            'id', r.id, 'numero', r.numero, 'clase', r.clase, 'creado_en', r.creado_en))
        end;
        exit when v_vistas >= v_n;
      end if;
    end loop;
    close c;
    exit when v_vistas >= v_n or v_lote < 100 or v_recorridas >= 2000;
  end loop;

  -- A lo sumo `tamaño + 1` vehículos: sus datos, por pk, en el orden en que se recorrieron.
  return jsonb_build_object(
    'filas', coalesce((
      select jsonb_agg(public._vehiculo_resumen(v) || x.detalle order by i.n)
        from unnest(v_ids) with ordinality as i (id, n)
        join lateral (select v_filas -> (i.n::int - 1) as detalle) x on true
        join public.vehiculos v on v.id = i.id), '[]'::jsonb),
    'cortada', v_vistas < v_n and v_lote >= 100,
    'siguiente', case when v_vistas < v_n and v_lote >= 100 then jsonb_build_object('en', v_c_en, 'id', v_c_id) end);
end;
$$;

comment on function public.lead_relacionados_pagina(uuid, text, timestamptz, uuid, integer, text) is '«Ver todos» de vinculado | interesado | cotizado de un lead. Mismo molde que vehiculo_relacionados_pagina(). Con p_texto (2 caracteres o más: _patron_de_la_ficha), sólo los vehículos cuyo título, VIN o lote coincide. 22023 con otro tipo.';

revoke all on function public.lead_relacionados_pagina(uuid, text, timestamptz, uuid, integer, text) from public, anon;
grant execute on function public.lead_relacionados_pagina(uuid, text, timestamptz, uuid, integer, text) to authenticated, service_role;
