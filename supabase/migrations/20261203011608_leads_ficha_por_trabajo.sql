-- La ficha del cliente por trabajo (docs/GLOSARIO.md › «Ficha del cliente por trabajo»): quien trabaja el vehículo de un lead en logística, o su
-- proyecto de repuestos abierto, y tiene la clave, lee la ficha de ese lead aunque sea de otra cartera. Sólo lectura y derivada: no se escribe
-- ninguna fila (el dueño y la cartera no cambian) y se va sola cuando el trabajo termina. La RLS de `leads`, `puede_lead()` y todas las RPC de
-- escritura siguen igual.

-- ---------------------------------------------------------------------------------------------------
-- Los permisos: el de logística por origen; el de repuestos no se acota (como los demás del módulo). Ninguno lleva alcance: lo acota el trabajo.
-- ---------------------------------------------------------------------------------------------------
insert into public.permisos (clave, modulo, nombre, descripcion, por_origen, con_alcance, aplicado_en, orden) values
  ('logistica.cliente.ver', 'logistica', 'Abrir la ficha del cliente en logística',
   'Abrir en sólo lectura la ficha del cliente vinculado, con sus teléfonos, mientras el vehículo está en logística (por origen)',
   true, false, 'lead_ficha_por_trabajo, logistica_cliente_telefonos', 427),
  ('repuestos.cliente.ver', 'repuestos', 'Abrir la ficha del cliente en repuestos',
   'Abrir en sólo lectura la ficha del cliente de un proyecto, con sus teléfonos, mientras el proyecto está abierto',
   false, false, 'lead_ficha_por_trabajo', 515)
on conflict (clave) do update set nombre = excluded.nombre, descripcion = excluded.descripcion, por_origen = excluded.por_origen,
  con_alcance = excluded.con_alcance, aplicado_en = excluded.aplicado_en, modulo = excluded.modulo, orden = excluded.orden;

-- El dueño tiene todo: en una base que ya tiene roles, las claves nuevas se le conceden aquí (en un reset las da el `cross join` del seed).
-- Ningún otro rol las recibe: se conceden a mano en la matriz.
do $$
declare v_nuevos text;
begin
  with concedidos as (
    insert into public.roles_permisos (rol_id, permiso_clave, alcance)
    select r.id, c.clave, 'todos'::public.alcance_permiso
      from public.roles r
      cross join (values ('logistica.cliente.ver'), ('repuestos.cliente.ver')) c (clave)
     where r.clave = 'dueno'
    on conflict do nothing
    returning rol_id, permiso_clave)
  select string_agg(r.clave || ': ' || c.permiso_clave, ', ' order by r.clave, c.permiso_clave) into v_nuevos
    from concedidos c join public.roles r on r.id = c.rol_id;
  raise notice 'la ficha del cliente por trabajo, concedida a: %', coalesce(v_nuevos, '(nada nuevo)');
end $$;

-- ---------------------------------------------------------------------------------------------------
-- La ficha. De sólo lectura: sin versión ni candado. La razón se calcula en cada llamada.
-- ---------------------------------------------------------------------------------------------------
create or replace function public.lead_ficha_por_trabajo(p_lead uuid) returns jsonb
  language plpgsql stable security definer set search_path = ''
as $$
declare
  l record;
  v_razon text;
  v_con_clave boolean;
  v_hay boolean;
  v_no_disponible boolean;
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

  -- Los extras, por (creado_en, id): leads_telefonos_unico (lead_id, telefono), como mucho 20 filas (el check de
  -- ajustes_leads.telefonos_extra_maximo). Quién lo tiene, sólo el nombre del dueño.
  return jsonb_build_object(
    'estado', 'lead',
    'razon', v_razon,
    'id', l.id,
    'nombre', l.nombre,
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

comment on function public.lead_ficha_por_trabajo(uuid) is 'La ficha del cliente por trabajo (docs/GLOSARIO.md › «Ficha del cliente por trabajo»): la lectura de un lead ajeno mientras dura la razón. razon logistica: con logistica.cliente.ver en el origen de un vehículo vinculado a ese lead, vivo, no ganada aparte, en una fase con es_logistica del flujo de vehículos de su origen, y la unidad visible (logistica.ver y vehiculos.ver por puede_vehiculo). razon repuestos: con repuestos.ver y repuestos.cliente.ver y un proyecto de repuestos vivo y abierto con ese lead. Con las dos, logistica. Devuelve {estado: lead, razon, id, nombre, telefono y telefonos sin enmascarar, telefono_cc, tipo_lead_id, origen_lead_id, atributos (sólo los públicos), creado_en, tiene_nombre}, o {estado: no_disponible} con el lead en la papelera o en limbo. Sin razón, null: no distingue «no existe» de «no puedes». Sólo lectura: no escribe la cartera y ninguna RPC de escritura la mira.';

revoke all on function public.lead_ficha_por_trabajo(uuid) from public, anon, authenticated;
grant execute on function public.lead_ficha_por_trabajo(uuid) to authenticated, service_role;

-- ---------------------------------------------------------------------------------------------------
-- Los teléfonos del cliente en logística: quien abre la ficha también los ve, y sólo a esa persona le llega a qué lead ir.
-- ---------------------------------------------------------------------------------------------------
create or replace function public.logistica_cliente_telefonos(p_vehiculo uuid) returns jsonb
  language plpgsql stable security definer set search_path = ''
as $$
declare
  v record;
  l record;
  v_abre boolean;
  v_puede boolean;
  v_ve_la_unidad boolean;
  v_no_disponible boolean;
begin
  if p_vehiculo is null then
    return null;
  end if;

  -- En logística: vivo, no una subasta no ganada, y en una fase con es_logistica del flujo de vehículos de su origen (lo mismo que cuenta la
  -- cadena; «Sin fase» no). vehiculos_pkey, fases_pkey y flujos_pkey: una fila.
  select ve.id, ve.origen_id, ve.lead_id into v
    from public.vehiculos ve
    join public.fases f on f.id = ve.fase_id
    join public.flujos fl on fl.id = f.flujo_id
   where ve.id = p_vehiculo and ve.eliminado_en is null and ve.situacion <> 'no_ganada'
     and f.es_logistica and fl.ambito = 'vehiculos' and fl.origen_id = ve.origen_id;
  if not found then
    return null;
  end if;

  -- Una de las dos claves en el origen del vehículo (quien abre la ficha del cliente ya ve sus teléfonos), y nunca más de lo que deja abrir la
  -- unidad (logistica.ver y vehiculos.ver con su alcance).
  v_abre := public.tiene_permiso('logistica.cliente.ver', v.origen_id);
  v_puede := v_abre or public.tiene_permiso('logistica.cliente_telefonos.ver', v.origen_id);
  if not v_puede then
    return null;
  end if;
  v_ve_la_unidad := public.puede_vehiculo(p_vehiculo, 'logistica.ver') and public.puede_vehiculo(p_vehiculo, 'vehiculos.ver');
  if not v_ve_la_unidad then
    return null;
  end if;

  if v.lead_id is null then
    return jsonb_build_object('estado', 'sin_cliente');
  end if;

  -- leads_pkey.
  select le.id, le.nombre, le.telefono_principal, le.eliminado_en into l
    from public.leads le
   where le.id = v.lead_id;
  if not found then
    return jsonb_build_object('estado', 'no_disponible');
  end if;
  v_no_disponible := l.eliminado_en is not null or public.lead_en_limbo(l.id);
  if v_no_disponible then
    return jsonb_build_object('estado', 'no_disponible');
  end if;

  -- El principal primero y los extras por (creado_en, id): leads_telefonos_unico (lead_id, telefono), como mucho 20 filas (el check de
  -- ajustes_leads.telefonos_extra_maximo). A qué lead ir, sólo con la clave que abre su ficha.
  return jsonb_build_object(
    'estado', 'cliente',
    'nombre', l.nombre,
    'telefonos',
      jsonb_build_array(jsonb_build_object('numero', l.telefono_principal, 'etiqueta', null, 'principal', true))
      || coalesce((select jsonb_agg(jsonb_build_object('numero', t.telefono, 'etiqueta', t.etiqueta, 'principal', false)
                                    order by t.creado_en, t.id)
                     from public.leads_telefonos t
                    where t.lead_id = l.id), '[]'::jsonb))
    || case when v_abre then jsonb_build_object('lead_id', l.id) else '{}'::jsonb end;
end;
$$;

comment on function public.logistica_cliente_telefonos(uuid) is 'Los teléfonos del cliente de un vehículo en logística (docs/GLOSARIO.md › «Teléfonos del cliente»). Con logistica.cliente_telefonos.ver o logistica.cliente.ver en el origen del vehículo, el vehículo vivo, no ganada aparte, en una fase con es_logistica del flujo de vehículos de su origen, y la unidad visible (logistica.ver y vehiculos.ver por puede_vehiculo): {estado: sin_cliente} sin lead vinculado, {estado: no_disponible} con el lead en la papelera o en limbo, o {estado: cliente, nombre, telefonos: [{numero, etiqueta, principal}]} sin enmascarar, el principal primero y los extras por creado_en, id; sólo con logistica.cliente.ver, además lead_id (a qué ficha ir: lead_ficha_por_trabajo). Nada más del lead. Todo lo demás (sin la clave, sin ver la unidad, fuera de logística, inexistente o en la papelera) da null: no distingue «no existe» de «no puedes».';

revoke all on function public.logistica_cliente_telefonos(uuid) from public, anon;
grant execute on function public.logistica_cliente_telefonos(uuid) to authenticated, service_role;
