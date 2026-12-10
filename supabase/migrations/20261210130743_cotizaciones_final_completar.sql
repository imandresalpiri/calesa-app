-- Marcar final completa el lead o el vehículo que le faltan a la cotización (`p_lead`, `p_vehiculo`), en la misma sentencia que la pasa a final (y en su
-- hermana): sin el que falta, 22023 con `hint lead` o `vehiculo`; uno distinto del que ya tiene, 22023 `hint ya_tiene`. docs/COTIZADOR.md › «Marcar final».

-- Una firma nueva: sin el `drop` quedarían dos sobrecargas.
drop function public.cotizacion_marcar_final(uuid);

create function public.cotizacion_marcar_final(p_cotizacion uuid, p_lead uuid default null, p_vehiculo uuid default null)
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
        raise exception 'No tienes acceso a este vehículo.' using errcode = '42501';
      end if;
      select v.origen_id <> c.origen_id into v_otro_origen from public.vehiculos v where v.id = v_veh;
      if v_otro_origen then
        raise exception 'El vehículo no es del origen de esta cotización.' using errcode = '22023', hint = 'vehiculo', detail = 'vehiculo_de_otro_origen';
      end if;
    end if;
    -- El lead pedido, antes que la papelera: uno que no se puede tomar (tampoco uno en la papelera) da lo mismo que uno inexistente.
    if c.lead_id is null and not public.puede_actuar_lead(v_lead, 'leads.editar') then
      raise exception 'No encontramos este lead o no tienes acceso.' using errcode = '42501';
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

revoke all on function public.cotizacion_marcar_final(uuid, uuid, uuid) from public, anon;
grant execute on function public.cotizacion_marcar_final(uuid, uuid, uuid) to authenticated, service_role;

comment on function public.cotizacion_marcar_final(uuid, uuid, uuid) is 'Marca una cotización como final (4.25-1): mira sin candado (ver, cotizaciones.final.gestionar; el lead y el vehículo, los suyos o los pedidos si le faltan: sin el que falta, 22023 hint lead o vehiculo; uno distinto del que tiene, 22023 hint ya_tiene; el vehículo pedido visible, vivo y del mismo origen, si no 42501 o 22023 detail vehiculo_de_otro_origen; el lead vivo y en la cartera con leads.editar; que pueda mandar las demás del vehículo y la hermana a la papelera); toma lead (no key update) → vehículo (key share) → la cotización, su hermana y las vivas del vehículo en una pasada por id; si algo cambió, otra vuelta (a la tercera, PT409); con todo tomado vuelve a mirar y el vínculo (otro lead: 23514); los efectos, en _final_aplicar, que escribe lo completado con la clase. No recalcula ni toca el título.';

CREATE OR REPLACE FUNCTION "public"."_final_aplicar"("c" "public"."cotizaciones", "p_tomadas" "uuid"[]) RETURNS "void"
    LANGUAGE "plpgsql" SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare v_ids uuid[]; v_lote uuid; v_n int := 0; v_lead uuid; v_es_cliente boolean; v_tipo uuid; v_a_cliente boolean := false;
begin
  -- 0. (4.26-1, P7 a) Una tomada con un comprobante vigente no se reemplaza: hay que anularlo antes. Quien llama ya tomó esas filas y emitir toma la misma
  --    fila de la cotización, así que no se cuela un comprobante entre esta mirada y los `update`. El texto no dice cuál (su serie y su número): el
  --    inventario del número global de los leads tomaría a esta ayudante, y a quienes la llaman, por una fuente. La pantalla lo muestra en «Comprobantes».
  if exists (select 1 from public.comprobantes cp where cp.cotizacion_id = any (p_tomadas) and cp.cotizacion_id <> c.id and cp.anulado_en is null) then
    raise exception 'La final actual tiene un comprobante vigente: anúlalo antes de marcar otra final.' using errcode = '23514';
  end if;
  -- 1. La final anterior baja a preventa sólo si se tomó en la pasada: por id, nunca por el vehículo (una final que se confirmó después da 23505 en el paso 2).
  update public.cotizaciones x set clase = 'preventa'
   where x.id = any (p_tomadas) and x.id <> c.id and x.clase = 'final' and x.eliminado_en is null;
  -- 2. La cotización, final y pública (una final nunca es privada), con el lead y el vehículo de `c` (marcar los completa si le faltaban): una sola sentencia,
  --    una sola revisión. Una que ya está así no se toca. La hermana, por id, deja de ser privada con ella y recibe lo mismo (`trg_cotizaciones_hermanas`).
  update public.cotizaciones x set clase = 'final', privada = false, lead_id = c.lead_id, vehiculo_id = c.vehiculo_id
   where x.id = c.id and (x.clase <> 'final' or x.privada or x.lead_id is distinct from c.lead_id or x.vehiculo_id is distinct from c.vehiculo_id);
  update public.cotizaciones x set privada = false, lead_id = c.lead_id, vehiculo_id = c.vehiculo_id
   where x.id = c.hermana_id and (x.privada or x.lead_id is distinct from c.lead_id or x.vehiculo_id is distinct from c.vehiculo_id);
  -- 2b. La final es la aprobada de su vehículo (con su primer resultado congelado), aunque quien marca no tenga `cotizaciones.aprobar`: gestionar finales alcanza.
  --     El candado de la aprobada va después de los de las cotizaciones (el orden común: lead → vehículo → cotizaciones → aprobada).
  perform public._aprobada_candado(array[c.vehiculo_id]);
  perform public._aprobada_poner(c.vehiculo_id, c.id);
  -- 3. Las preventas tomadas (con la que bajó), a un lote de la papelera de quien marca, como `_cotizacion_a_papelera`. Una con comprobante (sólo anulados, por
  --    el paso 0) baja y queda viva: ninguna cotización con comprobante entra a la papelera (4.26-1, P7 a).
  v_ids := array(select x.id from public.cotizaciones x
                  where x.id = any (p_tomadas) and x.id <> c.id and x.clase = 'preventa' and x.eliminado_en is null
                    and not exists (select 1 from public.comprobantes cp where cp.cotizacion_id = x.id)
                  order by x.id);
  v_n := coalesce(array_length(v_ids, 1), 0);
  if v_n > 0 then
    insert into public.lotes_papelera (tipo, creado_por) values ('cotizaciones', (select auth.uid())) returning id into v_lote;
    update public.cotizaciones x set eliminado_en = now(), eliminado_por = (select auth.uid()), lote_papelera_id = v_lote where x.id = any (v_ids);
    update public.lotes_papelera l set resumen = jsonb_build_object('cantidad', v_n, 'restaurados', 0, 'purgados', 0) where l.id = v_lote;
    perform public._lote_papelera_tocar(v_lote);
    perform public.registrar_actividad('papelera.enviado', 'lotes_papelera', v_lote::text, null, jsonb_build_object('tipo', 'cotizaciones', 'cantidad', v_n));
  end if;
  -- 4. El vínculo (el historial lo escribe su trigger). Cinturón: si ya es de otro lead, el 23514 de P4 a; si ya es de éste, no se escribe.
  update public.vehiculos v set lead_id = c.lead_id where v.id = c.vehiculo_id and v.lead_id is null;
  if not found then
    select v.lead_id into v_lead from public.vehiculos v where v.id = c.vehiculo_id;
    if v_lead is distinct from c.lead_id then
      raise exception 'Este vehículo está vinculado a otro lead. Desvincúlalo antes de marcar la final.' using errcode = '23514';
    end if;
  end if;
  -- 5. El lead, a cliente: al primer tipo activo de esa clase por orden y nombre (el orden de `_tipo_lead_por_defecto`), si no era de esa clase.
  select t.clase = 'cliente' into v_es_cliente from public.leads l join public.tipos_lead t on t.id = l.tipo_lead_id where l.id = c.lead_id;
  if not coalesce(v_es_cliente, false) then
    select t.id into v_tipo from public.tipos_lead t where t.clase = 'cliente' and t.activo order by t.orden, t.nombre limit 1;
    if v_tipo is null then
      raise exception 'No hay un tipo de lead activo de la clase cliente.' using errcode = '23514';
    end if;
    update public.leads l set tipo_lead_id = v_tipo where l.id = c.lead_id;
    v_a_cliente := true;
  end if;
  -- 6. La actividad.
  perform public.registrar_actividad('cotizacion.final', 'cotizaciones', c.id::text, null,
    jsonb_build_object('vehiculo', c.vehiculo_id, 'preventas_a_papelera', v_n, 'lead_a_cliente', v_a_cliente));
end;
$$;

comment on function public._final_aplicar(public.cotizaciones, uuid[]) is 'Los efectos de marcar final, llamado con todo tomado (el lead, el vehículo y las cotizaciones p_tomadas): si otra tomada tiene un comprobante vigente, 23514 (4.26-1); la final anterior tomada baja a preventa, c pasa a final y pública con el lead y el vehículo del registro c (marcar los completa) en una sentencia, y su hermana igual, y es la aprobada de su vehículo (_aprobada_candado y _aprobada_poner, con su primer resultado congelado), las preventas tomadas sin comprobante van a un lote de la papelera de quien llama (con uno anulado bajan y quedan vivas), el vehículo sin lead queda con el de c (con otro lead, 23514), el lead pasa al primer tipo activo de la clase cliente y la actividad. No toma candados de filas y escribe cotizaciones sólo por id. De nadie: lo llama cotizacion_marcar_final (y el 4.25-1b, cotizacion_crear).';
