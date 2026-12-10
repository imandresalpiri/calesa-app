-- El lead o el vehículo elegido al marcar final que ya no se puede usar se rechaza con su campo en `hint` (`lead`, `vehiculo`), para que el diálogo lo marque. Lo demás de
-- `cotizacion_marcar_final()` queda igual. docs/COTIZADOR.md › «Marcar final».

create or replace function public.cotizacion_marcar_final(p_cotizacion uuid, p_lead uuid default null, p_vehiculo uuid default null)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  c public.cotizaciones; c2 public.cotizaciones; v_vuelta int := 0; v_tomadas uuid[]; v_lead_del_vehiculo uuid;
  v_lead uuid; v_veh uuid; v_otro_origen boolean;
begin
  perform public.assert_activo();
  loop
    v_vuelta := v_vuelta + 1;
    -- C1. Sin candado: lo que no se ve da lo mismo que lo inexistente y no espera nada.
    select * into c from public.cotizaciones x where x.id = p_cotizacion and x.eliminado_en is null;
    if not found or not public.puede_cotizacion(p_cotizacion, 'cotizaciones.ver') then
      raise exception 'No tienes acceso a esta cotización.' using errcode = '42501';
    end if;
    if not public.tiene_permiso('cotizaciones.final.gestionar', c.origen_id) then
      raise exception 'No tienes permiso para marcar la final.' using errcode = '42501';
    end if;
    -- Lo que le falta (el lead, el vehículo) se completa con lo pedido; lo que ya tiene no se cambia al marcarla (el mismo se acepta).
    if c.lead_id is null and p_lead is null then
      raise exception 'Elige el cliente para marcarla final.' using errcode = '22023', hint = 'lead';
    end if;
    if c.lead_id is not null and p_lead is not null and p_lead <> c.lead_id then
      raise exception 'Esta cotización ya tiene cliente: no se cambia al marcarla final.' using errcode = '22023', hint = 'ya_tiene';
    end if;
    if c.vehiculo_id is null and p_vehiculo is null then
      raise exception 'Elige el vehículo para marcarla final.' using errcode = '22023', hint = 'vehiculo';
    end if;
    if c.vehiculo_id is not null and p_vehiculo is not null and p_vehiculo <> c.vehiculo_id then
      raise exception 'Esta cotización ya tiene vehículo: no se cambia al marcarla final.' using errcode = '22023', hint = 'ya_tiene';
    end if;
    v_lead := coalesce(c.lead_id, p_lead);
    v_veh := coalesce(c.vehiculo_id, p_vehiculo);
    -- El vehículo pedido: visible, vivo y del origen de la cotización (por `vehiculos_pkey`).
    if c.vehiculo_id is null then
      if not public.puede_vehiculo(v_veh, 'vehiculos.ver')
         or not exists (select 1 from public.vehiculos v where v.id = v_veh and v.eliminado_en is null) then
        raise exception 'No tienes acceso a este vehículo.' using errcode = '42501', hint = 'vehiculo';
      end if;
      select v.origen_id <> c.origen_id into v_otro_origen from public.vehiculos v where v.id = v_veh;
      if v_otro_origen then
        raise exception 'El vehículo no es del origen de esta cotización.' using errcode = '22023', hint = 'vehiculo', detail = 'vehiculo_de_otro_origen';
      end if;
    end if;
    -- El lead pedido, antes que la papelera: uno que no se puede tomar (tampoco uno en la papelera) da lo mismo que uno inexistente.
    if c.lead_id is null and not public.puede_actuar_lead(v_lead, 'leads.editar') then
      raise exception 'No encontramos este lead o no tienes acceso.' using errcode = '42501', hint = 'lead';
    end if;
    if exists (select 1 from public.leads l where l.id = v_lead and l.eliminado_en is not null) then
      raise exception 'El lead de esta cotización está en la papelera. Restáuralo antes de marcarla final.' using errcode = '23514';
    end if;
    if not public.puede_actuar_lead(v_lead, 'leads.editar') then
      raise exception 'No encontramos este lead o no tienes acceso.' using errcode = '42501';
    end if;
    -- Las demás del vehículo y la hermana (que comparte el vehículo o lo recibe ahora) van a la papelera: que pueda mandarlas.
    if exists (select 1 from public.cotizaciones z
                where (z.vehiculo_id = v_veh or z.id = c.hermana_id) and z.eliminado_en is null and z.id <> c.id
                  and not (public.puede_cotizacion(z.id, 'cotizaciones.ver')
                           and case when z.clase = 'final' then public.tiene_permiso('cotizaciones.final.gestionar', z.origen_id)
                                    else public.puede_cotizacion(z.id, 'cotizaciones.editar') or public.tiene_permiso('cotizaciones.moderar') end)) then
      raise exception 'Este vehículo tiene preventas que no puedes mandar a la papelera. Pídeselo a quien las cotizó o a quien modera.' using errcode = '42501';
    end if;

    begin
      -- C2. (1) el lead, (2) el vehículo, (3) la cotización, su hermana y todas las vivas del vehículo en una pasada por id. Lo que ya no está vivo: otra vuelta.
      perform 1 from public.leads l where l.id = v_lead and l.eliminado_en is null for no key update;
      if not found then raise exception using errcode = 'PF425'; end if;
      perform 1 from public.vehiculos v where v.id = v_veh and v.eliminado_en is null for key share;
      if not found then raise exception using errcode = 'PF425'; end if;
      v_tomadas := array(select z.id from public.cotizaciones z
                          where (z.vehiculo_id = v_veh or z.id = c.id or z.id = c.hermana_id) and z.eliminado_en is null order by z.id for no key update);
      -- C3. Lo que cambió mientras se esperaba (guardar le puso o le cambió el vehículo o el lead, o se fue a la papelera): otra vuelta. La siguiente mira lo
      --     confirmado: si otro le puso uno distinto del pedido, `ya_tiene`.
      select * into c2 from public.cotizaciones x where x.id = c.id;
      if c2.eliminado_en is not null or c2.vehiculo_id is distinct from c.vehiculo_id or c2.lead_id is distinct from c.lead_id
         or c2.hermana_id is distinct from c.hermana_id or not (c.id = any (v_tomadas)) then
        raise exception using errcode = 'PF425';
      end if;
      c := c2;
      -- Con todo tomado, sobre lo confirmado: (i) el lead, (ii) ver, (iii) P3 a, (iv) el vínculo, leído ahora (otro marcar pudo escribirlo).
      if not public.puede_actuar_lead(v_lead, 'leads.editar') then
        raise exception 'No encontramos este lead o no tienes acceso.' using errcode = '42501';
      end if;
      if not public.puede_cotizacion(c.id, 'cotizaciones.ver') then
        raise exception 'No tienes acceso a esta cotización.' using errcode = '42501';
      end if;
      if exists (select 1 from public.cotizaciones z
                  where z.id = any (v_tomadas) and z.id <> c.id
                    and not (public.puede_cotizacion(z.id, 'cotizaciones.ver')
                             and case when z.clase = 'final' then public.tiene_permiso('cotizaciones.final.gestionar', z.origen_id)
                                      else public.puede_cotizacion(z.id, 'cotizaciones.editar') or public.tiene_permiso('cotizaciones.moderar') end)) then
        raise exception 'Este vehículo tiene preventas que no puedes mandar a la papelera. Pídeselo a quien las cotizó o a quien modera.' using errcode = '42501';
      end if;
      select v.lead_id into v_lead_del_vehiculo from public.vehiculos v where v.id = v_veh;
      if v_lead_del_vehiculo is not null and v_lead_del_vehiculo <> v_lead then
        raise exception 'Este vehículo está vinculado a otro lead. Desvincúlalo antes de marcar la final.' using errcode = '23514';
      end if;
      -- C5. Los efectos, con todo tomado. Lo completado viaja en el registro: `_final_aplicar` lo escribe con la clase (una sola revisión).
      c.lead_id := v_lead;
      c.vehiculo_id := v_veh;
      perform public._final_aplicar(c, v_tomadas);
      return;
    exception when sqlstate 'PF425' then
      if v_vuelta >= 3 then
        raise exception 'La cotización cambió mientras la marcabas. Vuelve a intentarlo.' using errcode = 'PT409';
      end if;
    end;
  end loop;
end;
$$;

comment on function public.cotizacion_marcar_final(uuid, uuid, uuid) is 'Marca una cotización como final (4.25-1): mira sin candado (ver, cotizaciones.final.gestionar; el lead y el vehículo, los suyos o los pedidos si le faltan: sin el que falta, 22023 hint lead o vehiculo; uno distinto del que tiene, 22023 hint ya_tiene; el vehículo pedido visible, vivo y del mismo origen, si no 42501 hint vehiculo o 22023 detail vehiculo_de_otro_origen; el lead vivo y en la cartera con leads.editar (el pedido que no lo es: 42501 hint lead); que pueda mandar las demás del vehículo y la hermana a la papelera); toma lead (no key update) → vehículo (key share) → la cotización, su hermana y las vivas del vehículo en una pasada por id; si algo cambió, otra vuelta (a la tercera, PT409); con todo tomado vuelve a mirar y el vínculo (otro lead: 23514); los efectos, en _final_aplicar, que escribe lo completado con la clase. No recalcula ni toca el título.';
