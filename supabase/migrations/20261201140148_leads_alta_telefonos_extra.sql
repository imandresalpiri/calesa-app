-- Los teléfonos extra entran al crear el lead (docs/GLOSARIO.md › «Teléfono extra»): «Nuevo lead» manda `telefonos_extra` dentro de
-- `p_lead` (`[{id, telefono}]`, hasta 20) y `_lead_crear` los guarda después de crear o tomar el lead, en la misma transacción, por la misma
-- puerta que la ficha (`lead_telefono_guardar`): su permiso (`leads.telefonos_extra.editar` con la cartera), su tope, los repetidos y, con
-- `telefonos_extra_como_principal`, el candado del número y la verificación. Un rechazo sube como 22023 con `hint` `telefonos_extra.<i>`
-- (desde 0) y revierte todo: no queda un lead sin sus teléfonos. Sin el permiso, 42501. La importación no manda la clave
-- (`_importacion_fila_lead` filtra las suyas). La firma no cambia.

create or replace function public._lead_crear(p_id uuid, p_lead jsonb, p_seguimiento jsonb, p_recordatorio jsonb, p_recordar_origen boolean)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_yo uuid := (select auth.uid());
  v_permitidas constant text[] := array['nombre', 'telefono_cc', 'telefono_principal', 'tipo_lead_id', 'origen_lead_id', 'atributos', 'adoptar',
                                              'telefonos_extra'];
  v_k text;
  v_cc text;
  v_cc_digitos text;
  v_tel text;
  v_nombre text;
  v_tipo uuid;
  v_origen uuid;
  v_activos text[];
  v_atributos jsonb := '{}'::jsonb;
  v_verif jsonb;
  v_estado text;
  v_id uuid;
  v_adoptado boolean := false;
  v_tipo_seg uuid;
  v_titulo text;
  v_detalle text;
  v_doc jsonb;
  v_id_previo uuid;
  v_ocurrido timestamptz := now();
  v_k2 text;
  v_msg text;
  v_recordar timestamptz;
  v_titulo_rec text;
  v_como boolean := coalesce((select aj.telefonos_extra_como_principal from public.ajustes_leads aj where aj.id = 1), false);
  -- Los teléfonos extra del alta: lo que llegó y, ya leídos, `[{id, telefono, numero}]` (lo escrito y el número normalizado).
  v_extras_crudo jsonb;
  v_extras jsonb := '[]'::jsonb;
  v_x jsonb;
  v_x_id uuid;
  v_x_tel text;
  v_n text;
  v_res jsonb;
begin
  if p_id is null then
    raise exception 'Falta el identificador del intento.' using errcode = '22023';
  end if;
  if p_lead is null or jsonb_typeof(p_lead) <> 'object' then
    raise exception 'Los datos del lead tienen que ser un objeto.' using errcode = '22023';
  end if;
  for v_k in select jsonb_object_keys(p_lead) loop
    if not (v_k = any (v_permitidas)) then
      raise exception 'El dato «%» no va suelto: los campos del lead se mandan dentro de «atributos».', v_k
        using errcode = '22023', hint = v_k;
    end if;
  end loop;

  -- ¿Ya entró este intento? Una respuesta perdida y un reintento: devuelve lo mismo, no duplica.
  select l.id into v_id from public.leads l where l.id = p_id and l.creado_por = v_yo;
  if found then
    return jsonb_build_object('resultado', 'creado', 'id', v_id, 'repetido', true) || public._lead_numeros_de(v_id);
  end if;
  -- ¿Ya entró por una adopción del limbo? Sólo un alta que adopta (`adoptar`) puede haber escrito ese intento, y la
  -- importación nunca adopta: sin `adoptar` no se busca. Buscarlo siempre costaba 0,15 µs por fila de `actividad` por cada
  -- alta (con `leads` grande el planificador recorría `actividad_pkey` entera en vez de `actividad_intento_adopcion_idx`):
  -- importar 500 filas con 126.000 de `actividad` tardaba 10,5 s. `docs/DECISIONES.md`, «Cierre 5a-fix-2».
  if (p_lead ->> 'adoptar') = 'true' then
    select l.id into v_id
      from public.actividad a join public.leads l on l.id::text = a.registro_id
     where a.accion = 'lead.adoptado_del_limbo' and a.actor_id = v_yo and a.detalle ->> 'intento' = p_id::text
     order by a.id desc limit 1;
    if found then
      return jsonb_build_object('resultado', 'adoptado', 'id', v_id, 'repetido', true) || public._lead_numeros_de(v_id);
    end if;
  end if;

  -- El teléfono, y lo que ya se sabe de él.
  v_cc := coalesce(nullif(btrim(p_lead ->> 'telefono_cc'), ''), (select e.telefono_cc from public.ajustes_empresa e where e.id = 1));
  v_tel := public.normalizar_telefono(v_cc, p_lead ->> 'telefono_principal');
  -- Los teléfonos extra: una lista de `{id, telefono}` (hasta 20; el tope de la empresa lo aplica `lead_telefono_guardar`). Cada
  -- número se lee acá para que un mal escrito se diga junto a su fila (`hint` `telefonos_extra.<i>`, desde 0) antes de escribir nada.
  if p_lead ? 'telefonos_extra' then
    v_extras_crudo := p_lead -> 'telefonos_extra';
    if jsonb_typeof(v_extras_crudo) is distinct from 'array' or jsonb_array_length(v_extras_crudo) > 20 then
      raise exception 'Los teléfonos extra van en una lista de hasta 20.' using errcode = '22023', hint = 'telefonos_extra';
    end if;
    for i in 0 .. jsonb_array_length(v_extras_crudo) - 1 loop
      v_x := v_extras_crudo -> i;
      if jsonb_typeof(v_x) is distinct from 'object'
         or exists (select 1 from jsonb_object_keys(v_x) k where k not in ('id', 'telefono')) then
        raise exception 'Cada teléfono extra lleva su id y su número.' using errcode = '22023', hint = 'telefonos_extra';
      end if;
      begin
        v_x_id := (v_x ->> 'id')::uuid;
      exception when invalid_text_representation then
        v_x_id := null;
      end;
      if v_x_id is null then
        raise exception 'Cada teléfono extra lleva su id y su número.' using errcode = '22023', hint = 'telefonos_extra';
      end if;
      begin
        v_x_tel := public.normalizar_telefono(v_cc, v_x ->> 'telefono');
      exception when sqlstate '22023' then
        get stacked diagnostics v_msg = message_text;
        raise exception '%', v_msg using errcode = '22023', hint = 'telefonos_extra.' || i;
      end;
      v_extras := v_extras || jsonb_build_array(jsonb_build_object('id', v_x_id, 'telefono', v_x ->> 'telefono', 'numero', v_x_tel));
    end loop;
  end if;
  -- Con la regla de los extras, el número se serializa: un índice único no abarca `leads_telefonos`. Su propia sentencia, antes de
  -- verificar, para que la verificación vea lo que otro confirmó mientras esperaba.
  if v_como then
  -- Antes, el candado de los embudos de quien crea (el orden de siempre: embudos y después teléfono): una importación que ya lo tiene y espera
  -- un número que esta alta retiene se cruzaría con ella (40P01).
  perform public._embudos_candado(v_yo);
  -- El principal y los extras, en una pasada ordenada: dos altas con números cruzados (el principal de una es el extra de la otra)
  -- se esperan en el mismo orden.
  for v_n in
    select distinct x.n collate "C" from unnest(array[v_tel] || array(select e ->> 'numero' from jsonb_array_elements(v_extras) e)) x (n)
     order by 1
  loop
    perform pg_advisory_xact_lock(hashtextextended('leads_telefono:' || v_n, 0));
  end loop;
  end if;
  v_verif := public._lead_verificar(v_tel);
  v_estado := v_verif ->> 'estado';
  if v_estado in ('existe', 'de_otro') or (v_estado = 'limbo' and (p_lead ->> 'adoptar') is distinct from 'true') then
    return jsonb_build_object('resultado', v_estado, 'verificacion', v_verif);
  end if;

  -- Lo demás que tiene que pasar, antes de escribir nada.
  v_nombre := btrim(coalesce(p_lead ->> 'nombre', ''));
  if v_nombre = '' then
    raise exception 'Escribe el nombre.' using errcode = '22023', hint = 'nombre';
  end if;
  if char_length(v_nombre) > 120 then
    raise exception 'El nombre admite hasta 120 caracteres.' using errcode = '22023', hint = 'nombre';
  end if;
  begin
    v_tipo := coalesce(nullif(p_lead ->> 'tipo_lead_id', '')::uuid, public._tipo_lead_por_defecto());
  exception when invalid_text_representation then
    raise exception 'Ese tipo de lead no existe.' using errcode = '22023', hint = 'tipo_lead_id';
  end;
  if v_tipo is null then
    raise exception 'Elige el tipo de lead.' using errcode = '22023', hint = 'tipo_lead_id';
  end if;
  perform public._tipo_lead_exigir_activo(v_tipo);
  begin
    v_origen := nullif(p_lead ->> 'origen_lead_id', '')::uuid;
  exception when invalid_text_representation then
    raise exception 'Ese origen del lead no existe.' using errcode = '22023', hint = 'origen_lead_id';
  end;
  if v_origen is not null then
    if not exists (select 1 from public.origenes_lead o where o.id = v_origen and o.activo) then
      raise exception 'Ese origen del lead está desactivado o ya no existe.' using errcode = '22023', hint = 'origen_lead_id';
    end if;
  elsif exists (select 1 from public.origenes_lead o where o.activo) then
    raise exception 'Elige de dónde viene el lead.' using errcode = '22023', hint = 'origen_lead_id';
  end if;

  select coalesce(array_agg(c.clave), '{}') into v_activos from public.leads_campos c where c.activo;
  if p_lead ? 'atributos' then
    v_atributos := public._atributos_fusionar('{}'::jsonb, p_lead -> 'atributos', v_activos,
      'Los atributos de un lead tienen que ser un objeto.',
      'El campo «%s» no es un campo de los leads o está desactivado.');
  end if;

  if p_seguimiento is not null then
    if jsonb_typeof(p_seguimiento) <> 'object' then
      raise exception 'El seguimiento tiene que ser un objeto.' using errcode = '22023', hint = 'seguimiento.titulo';
    end if;
    -- Las mismas claves que `seguimiento_crear`, menos las que el alta no ofrece (la visibilidad y el
    -- vehículo): una de más se rechaza con su nombre, no pasa callada.
    for v_k2 in select jsonb_object_keys(p_seguimiento) loop
      if v_k2 not in ('tipo_id', 'titulo', 'detalle', 'ocurrido_en') then
        raise exception 'El dato «%» no es del primer seguimiento.', v_k2
          using errcode = '22023', hint = 'seguimiento.' || v_k2;
      end if;
    end loop;
    begin
      v_tipo_seg := nullif(p_seguimiento ->> 'tipo_id', '')::uuid;
    exception when invalid_text_representation then
      v_tipo_seg := null;
    end;
    if v_tipo_seg is null or not exists (select 1 from public.tipos_seguimiento t where t.id = v_tipo_seg and t.activo) then
      raise exception 'Elige un tipo de seguimiento que esté activo.' using errcode = '22023', hint = 'seguimiento.tipo_id';
    end if;
    -- El resumen, el detalle y la fecha se validan con las funciones de `seguimiento_crear`: una sola
    -- regla. El resumen recibe su hint; el detalle y la fecha levantan el de la ficha («detalle»,
    -- «ocurrido_en») y acá se les pone el campo del alta.
    v_titulo := public._seguimiento_titulo(p_seguimiento -> 'titulo', 'seguimiento.titulo');
    begin
      v_doc := p_seguimiento -> 'detalle';
      v_detalle := public._seguimiento_detalle(v_doc);
      if v_detalle is null then
        v_doc := null;
      end if;
    exception when sqlstate '22023' then
      get stacked diagnostics v_msg = message_text;
      raise exception '%', v_msg using errcode = '22023', hint = 'seguimiento.detalle';
    end;
    if p_seguimiento ? 'ocurrido_en' and p_seguimiento -> 'ocurrido_en' <> 'null'::jsonb then
      begin
        v_ocurrido := public._seguimiento_fecha(p_seguimiento -> 'ocurrido_en');
      exception when sqlstate '22023' then
        get stacked diagnostics v_msg = message_text;
        raise exception '%', v_msg using errcode = '22023', hint = 'seguimiento.ocurrido_en';
      end;
    end if;
  end if;
  if p_recordatorio is not null then
    if jsonb_typeof(p_recordatorio) <> 'object' then
      raise exception 'El recordatorio tiene que ser un objeto.' using errcode = '22023', hint = 'recordatorio.recordar_en';
    end if;
    begin
      v_recordar := nullif(p_recordatorio ->> 'recordar_en', '')::timestamptz;
    exception when others then
      v_recordar := null;
    end;
    if v_recordar is null then
      raise exception 'Elige cuándo recordarlo.' using errcode = '22023', hint = 'recordatorio.recordar_en';
    end if;
    if v_recordar <= now() then
      raise exception 'El recordatorio tiene que ser en el futuro.' using errcode = '22023', hint = 'recordatorio.recordar_en';
    end if;
    v_titulo_rec := coalesce(nullif(btrim(p_recordatorio ->> 'titulo'), ''), v_titulo);
    if v_titulo_rec is null then
      raise exception 'Escribe de qué es el recordatorio.' using errcode = '22023', hint = 'recordatorio.titulo';
    end if;
  end if;

  if v_estado = 'limbo' then
    -- «Tomar lead»: queda de dueño y lo que el lead ya tiene no se pisa; lo vacío se completa.
    select l.id into v_id from public.leads l
     where l.telefono_principal = v_tel and l.eliminado_en is null for update;
    if not found and v_como then
      -- Con la regla, el lead en limbo puede tener ese número como extra.
      select x.id into v_id
        from public.leads_telefonos t join public.leads x on x.id = t.lead_id
       where t.telefono = v_tel and x.eliminado_en is null
       order by public.lead_en_limbo(x.id) desc, t.creado_en, t.id
       limit 1
         for update of x;
    end if;
    -- Otra llamada del MISMO intento pudo adoptarlo mientras esta esperaba el candado (un doble envío):
    -- ya se ve confirmado, y adoptar de nuevo duplicaría el seguimiento y el recordatorio. (Otro intento
    -- de otra persona sobre el mismo lead sigue siendo la carrera de siempre, fuera de esta parte.)
    select l.id into v_id_previo
      from public.actividad a join public.leads l on l.id::text = a.registro_id
     where a.accion = 'lead.adoptado_del_limbo' and a.actor_id = v_yo and a.detalle ->> 'intento' = p_id::text
     order by a.id desc limit 1;
    if found then
      return jsonb_build_object('resultado', 'adoptado', 'id', v_id_previo, 'repetido', true) || public._lead_numeros_de(v_id_previo);
    end if;
    -- Una baja en curso de quien lo tenía se aplica a este lead antes de tomarlo (cierre 1); y si otra persona lo tomó
    -- mientras se esperaba el candado, se dice como al verificar, en vez de chocar con el dueño único.
    perform public._lead_aplicar_bajas(v_id);
    if not public.lead_en_limbo(v_id) then
      v_verif := public._lead_verificar(v_tel);
      return jsonb_build_object('resultado', v_verif ->> 'estado', 'verificacion', v_verif);
    end if;
    insert into public.leads_asesores (lead_id, usuario_id, tipo_acceso)
    values (v_id, v_yo, 'dueno')
    on conflict (lead_id, usuario_id) do update
      set tipo_acceso = 'dueno', desde = now(), revocado_en = null, revocado_por = null, compartido_por = null;
    update public.leads l set
      origen_lead_id = coalesce(l.origen_lead_id, v_origen),
      atributos = public._atributos_completar(l.atributos, v_atributos, v_activos,
        'Los atributos de un lead tienen que ser un objeto.',
        'El campo «%s» no es un campo de los leads o está desactivado.')
     where l.id = v_id;
    v_adoptado := true;
    perform public.registrar_actividad('lead.adoptado_del_limbo', 'leads', v_id::text, null,
      jsonb_build_object('telefono', public.enmascarar_telefono(v_tel)), jsonb_build_object('intento', p_id));
  else
    -- El candado de los embudos de quien crea va antes del teléfono: la oportunidad base lo toma al final, y dos altas o lotes de la misma
    -- persona con teléfonos cruzados se esperarían en orden inverso (40P01). Así todas toman primero el candado y después el teléfono.
    perform public._embudos_candado(v_yo);
    v_cc_digitos := regexp_replace(coalesce(v_cc, ''), '\D', '', 'g');
    begin
      insert into public.leads (id, nombre, telefono_cc, telefono_principal, tipo_lead_id, origen_lead_id, atributos, creado_por)
      values (p_id, v_nombre,
              case when v_cc_digitos <> '' and v_tel like v_cc_digitos || '%' then '+' || v_cc_digitos end,
              v_tel, v_tipo, v_origen, v_atributos, v_yo)
      returning id into v_id;
    exception when unique_violation then
      -- Dos personas guardaron el mismo teléfono a la vez (o este mismo intento, dos veces): el que
      -- llegó segundo ve su estado «existe», no un error.
      select l.id into v_id from public.leads l where l.id = p_id and l.creado_por = v_yo;
      if found then
        return jsonb_build_object('resultado', 'creado', 'id', v_id, 'repetido', true) || public._lead_numeros_de(v_id);
      end if;
      v_verif := public._lead_verificar(v_tel);
      if (v_verif ->> 'estado') in ('existe', 'de_otro', 'limbo') then
        return jsonb_build_object('resultado', v_verif ->> 'estado', 'verificacion', v_verif);
      end if;
      raise exception 'Ese teléfono cambió mientras guardabas. Vuelve a intentarlo.' using errcode = 'PT409';
    end;
    perform public.registrar_actividad('lead.creado', 'leads', v_id::text, null,
      jsonb_build_object('nombre', v_nombre), jsonb_build_object('intento', p_id));
    -- La oportunidad base (C3): todo lead nuevo nace con una, en la etapa inicial del embudo por defecto de quien lo crea, en esta transacción.
    perform public._lead_oportunidad_base(v_id, v_yo, v_nombre);
  end if;

  -- Los teléfonos extra, por la misma puerta que la ficha (`lead_telefono_guardar`: el permiso con la cartera, el tope, los repetidos
  -- y, con la regla, el candado y la verificación): un rechazo o un choque se dice junto a su fila y no queda nada a medias.
  for i in 0 .. jsonb_array_length(v_extras) - 1 loop
    v_x := v_extras -> i;
    begin
      v_res := public.lead_telefono_guardar(v_id, (v_x ->> 'id')::uuid, v_cc, v_x ->> 'telefono', null);
    exception when sqlstate '22023' then
      get stacked diagnostics v_msg = message_text;
      raise exception '%', v_msg using errcode = '22023', hint = 'telefonos_extra.' || i;
    end;
    if v_res ? 'verificacion' then
      raise exception 'Ese teléfono extra ya es de otro lead.' using errcode = '22023', hint = 'telefonos_extra.' || i;
    end if;
  end loop;

  if p_seguimiento is not null then
    insert into public.seguimientos (lead_id, usuario_id, tipo_id, titulo, detalle_doc, detalle_texto, ocurrido_en, actualizado_en)
    values (v_id, v_yo, v_tipo_seg, v_titulo, v_doc, v_detalle, v_ocurrido, clock_timestamp());
  end if;
  if p_recordatorio is not null then
    insert into public.recordatorios (usuario_id, lead_id, titulo, recordar_en)
    values (v_yo, v_id, v_titulo_rec, v_recordar);
  end if;
  if p_recordar_origen and v_origen is not null then
    insert into public.preferencias_usuario (usuario_id, clave, valor)
    values (v_yo, 'leads.ultimo_origen_lead', to_jsonb(v_origen::text))
    on conflict (usuario_id, clave) do update set valor = excluded.valor, actualizado_en = now();
  end if;

  return jsonb_build_object('resultado', case when v_adoptado then 'adoptado' else 'creado' end,
                            'id', v_id, 'repetido', false) || public._lead_numeros_de(v_id);
end;
$$;

revoke all on function public._lead_crear(uuid, jsonb, jsonb, jsonb, boolean) from public, anon, authenticated;
grant execute on function public._lead_crear(uuid, jsonb, jsonb, jsonb, boolean) to service_role;

-- El permiso de los teléfonos extra lo aplica también el alta (la nube no vuelve a correr el seed).
update public.permisos
   set aplicado_en = aplicado_en || ', crear_lead (telefonos_extra)'
 where clave = 'leads.telefonos_extra.editar' and aplicado_en not like '%crear_lead%';
