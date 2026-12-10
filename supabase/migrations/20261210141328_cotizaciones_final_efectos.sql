-- Lo que hará marcar o quitar la final (glosario: «Efectos de la final»), para decirlo antes de confirmar. Sólo lee: la pantalla no puede leer la anotación de la
-- final (sin grants) ni sabe cuántas preventas tiene el vehículo. Quien escribe sigue siendo `cotizacion_marcar_final()` y `cotizacion_quitar_final()`, que
-- vuelven a mirar todo con sus candados: lo de aquí informa, no decide. docs/COTIZADOR.md › «Marcar final» y «Quitar la final».

create function public.cotizacion_final_efectos(p_cotizacion uuid, p_lead uuid default null, p_vehiculo uuid default null)
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare
  c record;
  v_yo uuid := (select auth.uid());
  v_lead uuid; v_vehiculo uuid; v_n integer; v_lead_a_cliente boolean; v_con_comprobante boolean;
  v_con_anotacion boolean; v_lote uuid; v_aprobada_anterior uuid; v_paso_a_cliente boolean;
  v_lead_a_prospecto boolean := false; v_comprobante jsonb; v_aprobada bigint;
begin
  perform public.assert_activo();
  -- Lo que no se ve da lo mismo que lo inexistente.
  select x.id, x.origen_id, x.clase, x.lead_id, x.vehiculo_id, x.hermana_id into c
    from public.cotizaciones x where x.id = p_cotizacion and x.eliminado_en is null;
  if not found or not public.puede_cotizacion(p_cotizacion, 'cotizaciones.ver') then
    raise exception 'No tienes acceso a esta cotización.' using errcode = '42501';
  end if;
  if not public.tiene_permiso('cotizaciones.final.gestionar', c.origen_id) then
    raise exception 'No tienes permiso para gestionar la final.' using errcode = '42501';
  end if;

  if c.clase = 'preventa' then
    -- El lead y el vehículo con que quedaría: los suyos o, si le faltan, los elegidos que quien mira puede usar.
    v_lead := coalesce(c.lead_id, case when public.puede_actuar_lead(p_lead, 'leads.editar') then p_lead end);
    v_vehiculo := coalesce(c.vehiculo_id, case when public.puede_vehiculo(p_vehiculo, 'vehiculos.ver') then p_vehiculo end);
    -- Las que irían a la papelera: las demás vivas del vehículo (la final de antes baja y va con ellas) y la hermana, sin comprobante; las que quien mira ve,
    -- acotadas (cotizaciones_vehiculo_creado_idx y la PK).
    select count(*) into v_n from (
      select 1 from public.cotizaciones x
       where v_vehiculo is not null and (x.vehiculo_id = v_vehiculo or x.id = c.hermana_id) and x.id <> c.id and x.eliminado_en is null
         and public.puede_cotizacion(x.id, 'cotizaciones.ver')
         and not exists (select 1 from public.comprobantes k where k.cotizacion_id = x.id)
       limit 101) q;
    -- Otra del vehículo con comprobante vigente: marcar la rechaza hasta anularlo.
    v_con_comprobante := exists (
      select 1 from public.cotizaciones x
        join public.comprobantes k on k.cotizacion_id = x.id and k.anulado_en is null
       where x.vehiculo_id = v_vehiculo and x.id <> c.id and x.eliminado_en is null and public.puede_cotizacion(x.id, 'cotizaciones.ver'));
    if v_lead is not null and public.puede_lead(v_lead, 'leads.ver') then
      select t.clase <> 'cliente' into v_lead_a_cliente from public.leads l join public.tipos_lead t on t.id = l.tipo_lead_id where l.id = v_lead;
    end if;
    return jsonb_build_object('clase', 'preventa', 'origen_id', c.origen_id, 'lead_id', v_lead, 'vehiculo_id', v_vehiculo, 'preventas', least(v_n, 100), 'hay_mas', v_n > 100,
                              'lead_a_cliente', coalesce(v_lead_a_cliente, false), 'otra_con_comprobante', v_con_comprobante);
  end if;

  -- Una final: lo que quitarla deshace, según su anotación. Quitarla pide además poder editar a su lead (como `cotizacion_quitar_final`): se dice al abrir.
  if c.lead_id is not null and not public.puede_actuar_lead(c.lead_id, 'leads.editar') then
    raise exception 'Para quitar la final necesitas poder editar a su lead. Pídeselo a quien lo atiende.' using errcode = '42501';
  end if;
  select n.con_anotacion, n.lote_papelera_id, n.aprobada_anterior_id, n.lead_a_cliente into v_con_anotacion, v_lote, v_aprobada_anterior, v_paso_a_cliente
    from public.cotizaciones_final_anotaciones n where n.cotizacion_id = c.id;
  -- El lote cuenta sólo si sigue pendiente.
  select l.id into v_lote from public.lotes_papelera l where l.id = v_lote and l.restaurado_en is null and l.purgado_en is null;
  -- Como al restaurar: las privadas ajenas vuelven sin contarse (cotizaciones_lote_papelera_idx, a lo sumo 200 por lote).
  select count(*) into v_n from (
    select 1 from public.cotizaciones x
     where x.lote_papelera_id = v_lote and x.eliminado_en is not null
       and (not x.privada or x.creado_por = v_yo or public.tiene_permiso('cotizaciones.privadas.ver', x.origen_id))
     limit 101) q;
  -- El lead vuelve si marcar lo pasó a cliente, sigue cliente y no tiene otra final viva (cotizaciones_lead_creado_idx).
  if coalesce(v_paso_a_cliente, false) and public.puede_lead(c.lead_id, 'leads.ver') then
    select t.clase = 'cliente' into v_lead_a_prospecto from public.leads l join public.tipos_lead t on t.id = l.tipo_lead_id where l.id = c.lead_id;
    v_lead_a_prospecto := coalesce(v_lead_a_prospecto, false) and not exists (
      select 1 from public.cotizaciones x where x.lead_id = c.lead_id and x.clase = 'final' and x.eliminado_en is null and x.id <> c.id);
  end if;
  select jsonb_build_object('serie', k.serie, 'numero', k.numero) into v_comprobante
    from public.comprobantes k where k.cotizacion_id = c.id and k.anulado_en is null;
  -- La aprobada anterior, si volvería a serlo: viva (o por volver del lote), del vehículo, no inválida, pública y que quien mira ve.
  select x.numero into v_aprobada from public.cotizaciones x
   where x.id = v_aprobada_anterior and x.vehiculo_id = c.vehiculo_id and x.estado <> 'invalida' and not x.privada
     and ((x.eliminado_en is null and public.puede_cotizacion(x.id, 'cotizaciones.ver'))
          or (x.lote_papelera_id = v_lote and case public.alcance_de('cotizaciones.ver', x.origen_id)
                when 'todos' then true when 'propios' then x.creado_por = v_yo or public.en_cartera(x.lead_id) else false end));
  return jsonb_build_object('clase', 'final', 'origen_id', c.origen_id, 'lead_id', c.lead_id, 'vehiculo_id', c.vehiculo_id, 'preventas', least(v_n, 100), 'hay_mas', v_n > 100,
                            'lead_a_prospecto', v_lead_a_prospecto, 'comprobante', v_comprobante, 'aprobada', v_aprobada,
                            'sin_anotacion', not coalesce(v_con_anotacion, false));
end;
$$;

revoke all on function public.cotizacion_final_efectos(uuid, uuid, uuid) from public, anon;
grant execute on function public.cotizacion_final_efectos(uuid, uuid, uuid) to authenticated, service_role;
comment on function public.cotizacion_final_efectos(uuid, uuid, uuid) is 'Lo que hará marcar (una preventa) o quitar (una final) la final, para decirlo antes de confirmar. Sólo lee; pide ver la cotización y cotizaciones.final.gestionar del origen, y en una final poder editar a su lead (42501). Preventa: {clase, origen_id, lead_id, vehiculo_id (los suyos o los pedidos que quien mira puede usar), preventas (≤ 100, con hay_mas: las que irían a la papelera, de las que ve), lead_a_cliente, otra_con_comprobante}. Final: {clase, origen_id, lead_id, vehiculo_id, preventas (las del lote que volverían), hay_mas, lead_a_prospecto, comprobante {serie, numero} | null (el vigente, que se anularía), aprobada (el número de la que volvería a serlo) | null, sin_anotacion}. No decide nada: cotizacion_marcar_final y cotizacion_quitar_final vuelven a mirar. docs/COTIZADOR.md › «Marcar final».';
