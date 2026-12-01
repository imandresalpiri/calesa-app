-- Los teléfonos del cliente en logística (docs/GLOSARIO.md › «Teléfonos del cliente»): quien trabaja la unidad en logística y tiene
-- `logistica.cliente_telefonos.ver` en el origen del vehículo ve el nombre y los teléfonos sin enmascarar del lead vinculado, mientras el
-- vehículo está en logística. Fuera de la cartera, el teléfono completo sólo llega por esta RPC; `leads`, `leads_vista` y `leads_telefonos`
-- siguen igual.

-- ---------------------------------------------------------------------------------------------------
-- El permiso: por origen y sin alcance (quien tiene el lead en su cartera ya ve el teléfono completo).
-- ---------------------------------------------------------------------------------------------------
insert into public.permisos (clave, modulo, nombre, descripcion, por_origen, con_alcance, aplicado_en, orden) values
  ('logistica.cliente_telefonos.ver', 'logistica', 'Ver los teléfonos del cliente en logística',
   'Ver nombre y teléfonos sin enmascarar del cliente vinculado mientras el vehículo está en logística (por origen)',
   true, false, 'logistica_cliente_telefonos', 425)
on conflict (clave) do update set nombre = excluded.nombre, descripcion = excluded.descripcion, por_origen = excluded.por_origen,
  con_alcance = excluded.con_alcance, aplicado_en = excluded.aplicado_en, modulo = excluded.modulo, orden = excluded.orden;

-- El dueño tiene todo: en una base que ya tiene roles, la clave nueva se le concede aquí (en un reset la da el `cross join` del seed).
-- Ningún otro rol la recibe: se concede a mano en la matriz.
do $$
declare v_nuevos text;
begin
  with concedidos as (
    insert into public.roles_permisos (rol_id, permiso_clave, alcance)
    select r.id, 'logistica.cliente_telefonos.ver', 'todos'::public.alcance_permiso
      from public.roles r
     where r.clave = 'dueno'
    on conflict do nothing
    returning rol_id)
  select string_agg(r.clave, ', ' order by r.clave) into v_nuevos from concedidos c join public.roles r on r.id = c.rol_id;
  raise notice 'logistica.cliente_telefonos.ver concedido a los roles: %', coalesce(v_nuevos, '(ninguno nuevo)');
end $$;

-- ---------------------------------------------------------------------------------------------------
-- La lectura. De sólo lectura: sin versión ni candado.
-- ---------------------------------------------------------------------------------------------------
create function public.logistica_cliente_telefonos(p_vehiculo uuid) returns jsonb
  language plpgsql stable security definer set search_path = ''
as $$
declare
  v record;
  l record;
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

  -- La clave en el origen del vehículo, y nunca más de lo que deja abrir la unidad (logistica.ver y vehiculos.ver con su alcance).
  v_puede := public.tiene_permiso('logistica.cliente_telefonos.ver', v.origen_id);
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
  -- ajustes_leads.telefonos_extra_maximo).
  return jsonb_build_object(
    'estado', 'cliente',
    'nombre', l.nombre,
    'telefonos',
      jsonb_build_array(jsonb_build_object('numero', l.telefono_principal, 'etiqueta', null, 'principal', true))
      || coalesce((select jsonb_agg(jsonb_build_object('numero', t.telefono, 'etiqueta', t.etiqueta, 'principal', false)
                                    order by t.creado_en, t.id)
                     from public.leads_telefonos t
                    where t.lead_id = l.id), '[]'::jsonb));
end;
$$;

comment on function public.logistica_cliente_telefonos(uuid) is 'Los teléfonos del cliente de un vehículo en logística (docs/GLOSARIO.md › «Teléfonos del cliente»). Con logistica.cliente_telefonos.ver en el origen del vehículo, el vehículo vivo, no ganada aparte, en una fase con es_logistica del flujo de vehículos de su origen, y la unidad visible (logistica.ver y vehiculos.ver por puede_vehiculo): {estado: sin_cliente} sin lead vinculado, {estado: no_disponible} con el lead en la papelera o en limbo, o {estado: cliente, nombre, telefonos: [{numero, etiqueta, principal}]} sin enmascarar, el principal primero y los extras por creado_en, id. Nada más del lead. Todo lo demás (sin la clave, sin ver la unidad, fuera de logística, inexistente o en la papelera) da null: no distingue «no existe» de «no puedes».';

revoke all on function public.logistica_cliente_telefonos(uuid) from public, anon;
grant execute on function public.logistica_cliente_telefonos(uuid) to authenticated, service_role;
