-- La franja de la ficha del cliente por trabajo dice el número del lead como la ficha normal: `lead_ficha_por_trabajo()` suma el propio
-- (`numero_propio`, y `numero_propio_creador` si no es de quien mira) con la misma regla de quién lo ve que `leads_numeros_propios`: quien creó
-- el lead o quien tiene `leads.numero_global.ver`. Para el resto viajan nulos. El global no viaja. Es `security definer`: la regla va escrita.

CREATE OR REPLACE FUNCTION "public"."lead_ficha_por_trabajo"("p_lead" "uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
  l record;
  v_razon text;
  v_con_clave boolean;
  v_hay boolean;
  v_no_disponible boolean;
  v_ve_numeros boolean;
  v_numero_propio integer;
  v_numero_propio_creador text;
begin
  if p_lead is null or (select auth.uid()) is null then
    return null;
  end if;

  -- Logística: un vehículo vinculado al lead, vivo, no una subasta no ganada, en una fase con es_logistica del flujo de vehículos de su origen (lo
  -- mismo que logistica_cliente_telefonos), con la clave en ESE origen y la unidad visible. vehiculos_lead_id_idx, fases_pkey y flujos_pkey;
  -- «materialized»: los permisos por fila corren sólo sobre los que están en logística.
  v_con_clave := public.tiene_permiso('logistica.cliente.ver');
  if v_con_clave then
    v_hay := exists (
      with en_logistica as materialized (
        select ve.id, ve.origen_id
          from public.vehiculos ve
          join public.fases f on f.id = ve.fase_id
          join public.flujos fl on fl.id = f.flujo_id
         where ve.lead_id = p_lead and ve.eliminado_en is null and ve.situacion <> 'no_ganada'
           and f.es_logistica and fl.ambito = 'vehiculos' and fl.origen_id = ve.origen_id)
      select 1 from en_logistica e
       where public.tiene_permiso('logistica.cliente.ver', e.origen_id)
         and public.puede_vehiculo(e.id, 'logistica.ver')
         and public.puede_vehiculo(e.id, 'vehiculos.ver'));
    if v_hay then
      v_razon := 'logistica';
    end if;
  end if;

  -- Repuestos: un proyecto vivo y abierto con este lead, visible para quien llama (la policy de leer proyectos es `repuestos.ver`).
  -- repuestos_proyectos_lead_id_idx.
  if v_razon is null then
    v_con_clave := public.tiene_permiso('repuestos.ver') and public.tiene_permiso('repuestos.cliente.ver');
    if v_con_clave then
      v_hay := exists (select 1 from public.repuestos_proyectos p
                        where p.lead_id = p_lead and p.eliminado_en is null and p.cerrado_en is null);
      if v_hay then
        v_razon := 'repuestos';
      end if;
    end if;
  end if;

  -- Sin razón, null: no distingue «no existe» de «no puedes».
  if v_razon is null then
    return null;
  end if;

  -- leads_pkey. `atributos_publicos` es la copia sin lo «solo la cartera»: lo privado ni se lee.
  select le.id, le.nombre, le.telefono_principal, le.telefono_cc, le.tipo_lead_id, le.origen_lead_id, le.atributos_publicos, le.creado_en,
         le.eliminado_en
    into l
    from public.leads le
   where le.id = p_lead;
  if not found then
    return jsonb_build_object('estado', 'no_disponible');
  end if;
  v_no_disponible := l.eliminado_en is not null or public.lead_en_limbo(l.id);
  if v_no_disponible then
    return jsonb_build_object('estado', 'no_disponible');
  end if;

  -- El número propio, con la regla de la policy «leads_numeros_propios: leer» (la función es definidora y no la aplica sola): quien creó el
  -- lead o quien tiene leads.numero_global.ver. El nombre de quien lo creó, sólo si no es quien mira. leads_numeros_propios_pkey.
  v_ve_numeros := public.tiene_permiso('leads.numero_global.ver');
  select n.numero,
         case when n.creado_por <> (select auth.uid())
              then coalesce((select nullif(btrim(p.nombre), '') from public.perfiles p where p.id = n.creado_por), 'Otra persona') end
    into v_numero_propio, v_numero_propio_creador
    from public.leads_numeros_propios n
   where n.lead_id = l.id and (v_ve_numeros or n.creado_por = (select auth.uid()));

  -- Los extras, por (creado_en, id): leads_telefonos_unico (lead_id, telefono), como mucho 20 filas (el check de
  -- ajustes_leads.telefonos_extra_maximo). Quién lo tiene, sólo el nombre del dueño.
  return jsonb_build_object(
    'estado', 'lead',
    'razon', v_razon,
    'id', l.id,
    'nombre', l.nombre,
    'numero_propio', v_numero_propio,
    'numero_propio_creador', v_numero_propio_creador,
    'telefono', l.telefono_principal,
    'telefono_cc', l.telefono_cc,
    'tipo_lead_id', l.tipo_lead_id,
    'origen_lead_id', l.origen_lead_id,
    'atributos', coalesce(l.atributos_publicos, '{}'::jsonb),
    'creado_en', l.creado_en,
    'tiene_nombre', (select a.persona ->> 'nombre'
                       from jsonb_array_elements(public._lead_cartera_json(l.id)) a (persona)
                      where a.persona ->> 'tipo_acceso' = 'dueno'
                      limit 1),
    'telefonos', coalesce((select jsonb_agg(jsonb_build_object('id', t.id, 'telefono', t.telefono, 'etiqueta', t.etiqueta)
                                            order by t.creado_en, t.id)
                             from public.leads_telefonos t
                            where t.lead_id = l.id), '[]'::jsonb));
end;
$$;

COMMENT ON FUNCTION "public"."lead_ficha_por_trabajo"("p_lead" "uuid") IS 'La ficha del cliente por trabajo (docs/GLOSARIO.md › «Ficha del cliente por trabajo»): la lectura de un lead ajeno mientras dura la razón. razon logistica: con logistica.cliente.ver en el origen de un vehículo vinculado a ese lead, vivo, no ganada aparte, en una fase con es_logistica del flujo de vehículos de su origen, y la unidad visible (logistica.ver y vehiculos.ver por puede_vehiculo). razon repuestos: con repuestos.ver y repuestos.cliente.ver y un proyecto de repuestos vivo y abierto con ese lead. Con las dos, logistica. Devuelve {estado: lead, razon, id, nombre, numero_propio y numero_propio_creador (nulos si quien mira no lo creó ni tiene leads.numero_global.ver), telefono y telefonos sin enmascarar, telefono_cc, tipo_lead_id, origen_lead_id, atributos (sólo los públicos), creado_en, tiene_nombre}, o {estado: no_disponible} con el lead en la papelera o en limbo. Sin razón, null: no distingue «no existe» de «no puedes». Sólo lectura: no escribe la cartera y ninguna RPC de escritura la mira.';
