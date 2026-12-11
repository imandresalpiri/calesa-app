-- Los datos de la hoja «Pedidos» por ítem de repuesto (T923): la fecha de pedido, el taller de destino, la bodega y el N.º de orden del ítem; el
-- vencimiento AP del proyecto; «viaja con el vehículo» y los contenedores que se ofrecen para un ítem; y la lectura de la página del proyecto en una
-- llamada (ítems con catálogos, fase y transporte resueltos), el proveedor por ítem (sólo con costos) y, en la lista, el AP y los ítems por fase.

-- ——— Catálogos: taller de destino y bodega ———

alter table public.repuestos_catalogos drop constraint repuestos_catalogos_catalogo_check;
alter table public.repuestos_catalogos add constraint repuestos_catalogos_catalogo_check check (catalogo = any (array['tipo_pieza', 'condicion', 'modo_transporte', 'pais_origen', 'taller', 'bodega']));

comment on table public.repuestos_catalogos is
  'Valores configurables de repuestos (tipo de pieza, condición, vía de transporte, país, taller de destino, bodega). Ninguna migración los llena.';

-- ——— Columnas del ítem ———

alter table public.repuestos_items
  -- `date` acepta 'infinity': ni `fechas.ts` ni un `<input type=date>` lo saben mostrar.
  add column pedido_el date constraint repuestos_items_pedido_el_check check (isfinite(pedido_el)),
  add column taller_id uuid references public.repuestos_catalogos (id) on delete set null,
  add column bodega_id uuid references public.repuestos_catalogos (id) on delete set null,
  add column numero_de_orden text
    constraint repuestos_items_numero_de_orden_check check (numero_de_orden = btrim(numero_de_orden) and char_length(numero_de_orden) between 1 and 60);

create index repuestos_items_taller_id_idx on public.repuestos_items using btree (taller_id);
create index repuestos_items_bodega_id_idx on public.repuestos_items using btree (bodega_id);

comment on column public.repuestos_items.pedido_el is 'La fecha en que se pidió el repuesto (la «Fecha pedido» de la hoja). Vacía hasta que se escribe.';
comment on column public.repuestos_items.taller_id is 'El taller de destino: un valor del catálogo taller, activo al elegirlo.';
comment on column public.repuestos_items.bodega_id is 'La bodega por la que pasa: un valor del catálogo bodega, activo al elegirlo (el lugar lo dice el valor).';
comment on column public.repuestos_items.numero_de_orden is 'El N.º de orden: el número del pedido al proveedor, hasta 60 caracteres sin espacios al borde.';

grant update (pedido_el, taller_id, bodega_id, numero_de_orden) on public.repuestos_items to authenticated;

-- ——— Vencimiento AP del proyecto: sin grant de UPDATE, sólo por repuesto_proyecto_ap_guardar ———

alter table public.repuestos_proyectos add column ap_vence_el date constraint repuestos_proyectos_ap_vence_el_check check (isfinite(ap_vence_el));

comment on column public.repuestos_proyectos.ap_vence_el is
  'El vencimiento AP del proyecto (uno para todos sus ítems). Se escribe sólo por repuesto_proyecto_ap_guardar (repuestos.editar, proyecto abierto, con versión).';

-- ——— La escritura directa del ítem vigila también las cuatro columnas nuevas ———

create or replace function public.repuestos_item_escritura() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.repuestos_proyectos;
  v_entrado integer;
begin
  if (new.descripcion, new.tipo_pieza_id, new.condicion_id, new.pais_origen_id, new.modo_transporte_id, new.cantidad, new.precio_cliente,
      new.moneda, new.tracking, new.notas, new.pedido_el, new.taller_id, new.bodega_id, new.numero_de_orden)
     is not distinct from
     (old.descripcion, old.tipo_pieza_id, old.condicion_id, old.pais_origen_id, old.modo_transporte_id, old.cantidad, old.precio_cliente,
      old.moneda, old.tracking, old.notas, old.pedido_el, old.taller_id, old.bodega_id, old.numero_de_orden) then
    return new;
  end if;
  if old.eliminado_en is not null then
    raise exception 'Este ítem ya no existe.' using errcode = 'PT409', hint = 'conflicto';
  end if;
  -- La fila del ítem ya la tomó el `update`. El proyecto, `for share`: cerrarlo o eliminarlo (`for update`) espera a este cambio, o este cambio
  -- lo ve cerrado. Mismo orden que `repuestos_imagen_integridad` y que aceptar una cotización: ítem, después proyecto.
  select * into p from public.repuestos_proyectos x where x.id = new.proyecto_id for share;
  if not found or p.eliminado_en is not null then
    raise exception 'Este ítem ya no existe.' using errcode = 'PT409', hint = 'conflicto';
  end if;
  if p.cerrado_en is not null then
    raise exception 'El proyecto está cerrado: reábrelo para cambiar los ítems.' using errcode = '23514', hint = 'proyecto';
  end if;

  -- El valor que ya tenía se conserva aunque se haya desactivado: sólo se valida el que cambia.
  if new.tipo_pieza_id is distinct from old.tipo_pieza_id then
    perform public._repuesto_catalogo(jsonb_build_object('tipo_pieza_id', new.tipo_pieza_id), 'tipo_pieza_id', 'tipo_pieza');
  end if;
  if new.condicion_id is distinct from old.condicion_id then
    perform public._repuesto_catalogo(jsonb_build_object('condicion_id', new.condicion_id), 'condicion_id', 'condicion');
  end if;
  if new.pais_origen_id is distinct from old.pais_origen_id then
    perform public._repuesto_catalogo(jsonb_build_object('pais_origen_id', new.pais_origen_id), 'pais_origen_id', 'pais_origen');
  end if;
  if new.modo_transporte_id is distinct from old.modo_transporte_id then
    perform public._repuesto_catalogo(jsonb_build_object('modo_transporte_id', new.modo_transporte_id), 'modo_transporte_id', 'modo_transporte');
  end if;
  if new.taller_id is distinct from old.taller_id then
    perform public._repuesto_catalogo(jsonb_build_object('taller_id', new.taller_id), 'taller_id', 'taller');
  end if;
  if new.bodega_id is distinct from old.bodega_id then
    perform public._repuesto_catalogo(jsonb_build_object('bodega_id', new.bodega_id), 'bodega_id', 'bodega');
  end if;
  -- Los `check` de las columnas dirían lo mismo sin `hint`: acá van con la columna, para la celda.
  if new.pedido_el is distinct from old.pedido_el and not isfinite(new.pedido_el) then
    raise exception 'La fecha de pedido no es válida.' using errcode = '22023', hint = 'pedido_el';
  end if;
  if new.numero_de_orden is distinct from old.numero_de_orden and new.numero_de_orden is not null
     and (new.numero_de_orden <> btrim(new.numero_de_orden) or char_length(new.numero_de_orden) not between 1 and 60) then
    raise exception 'El N.º de orden lleva hasta 60 caracteres.' using errcode = '22023', hint = 'numero_de_orden';
  end if;

  -- El tope de `sobrante` en `repuesto_stock_mover` es la cantidad menos lo ya entrado: bajarla por debajo lo rompería. Se cuenta tras el candado
  -- del ítem, que `repuesto_stock_mover` también toma (`for update`), en una sentencia aparte: ve lo que otro acaba de confirmar.
  -- repuestos_stock_movimientos_item_id_idx: (item_id). Un ítem tiene pocos movimientos.
  if new.cantidad < old.cantidad then
    select coalesce(sum(m.cantidad), 0) into v_entrado
      from public.repuestos_stock_movimientos m where m.item_id = new.id and m.motivo = 'sobrante';
    if new.cantidad < v_entrado then
      raise exception 'Ya pasaron % de este ítem a stock: la cantidad no puede ser menor.', v_entrado using errcode = '23514', hint = 'cantidad';
    end if;
  end if;
  return new;
end;
$$;

drop trigger repuestos_item_escritura on public.repuestos_items;
create trigger repuestos_item_escritura
  before update of descripcion, tipo_pieza_id, condicion_id, pais_origen_id, modo_transporte_id, cantidad, precio_cliente, moneda, tracking, notas,
    pedido_el, taller_id, bodega_id, numero_de_orden
  on public.repuestos_items
  for each row execute function public.repuestos_item_escritura();

-- ——— Un taller o una bodega en uso no se borra ———

create or replace function public.repuestos_catalogo_sin_uso() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare v_en_uso boolean;
begin
  v_en_uso := case old.catalogo
    when 'tipo_pieza' then exists (select 1 from public.repuestos_items i where i.tipo_pieza_id = old.id)
                        or exists (select 1 from public.repuestos_cotizaciones_lineas l where l.tipo_pieza_id = old.id)
    when 'condicion' then exists (select 1 from public.repuestos_items i where i.condicion_id = old.id)
                       or exists (select 1 from public.repuestos_cotizaciones_lineas l where l.condicion_id = old.id)
    when 'pais_origen' then exists (select 1 from public.repuestos_items i where i.pais_origen_id = old.id)
    when 'modo_transporte' then exists (select 1 from public.repuestos_items i where i.modo_transporte_id = old.id)
    -- repuestos_items_taller_id_idx y repuestos_items_bodega_id_idx.
    when 'taller' then exists (select 1 from public.repuestos_items i where i.taller_id = old.id)
    when 'bodega' then exists (select 1 from public.repuestos_items i where i.bodega_id = old.id)
    else false
  end;
  if v_en_uso then
    raise exception '“%” está en uso: desactívalo para que no se elija más.', old.nombre using errcode = '23514', hint = 'en_uso';
  end if;
  return old;
end;
$$;

-- ——— El alta del ítem acepta los datos de la hoja ———

create or replace function public.repuesto_item_crear(p_id uuid, p_proyecto uuid, p_datos jsonb) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  i public.repuestos_items;
  p public.repuestos_proyectos;
  v_datos jsonb := coalesce(p_datos, '{}'::jsonb);
  k text; v_desc text; v_cantidad integer; v_precio numeric; v_moneda text; v_fase uuid; v_flujo uuid;
  v_pedido text; v_orden text;
begin
  perform public.assert_permiso('repuestos.editar');
  if p_id is null then
    raise exception 'Falta el identificador del ítem.' using errcode = '22023', hint = 'id';
  end if;
  if p_proyecto is null then
    raise exception 'Falta el proyecto del ítem.' using errcode = '22023', hint = 'proyecto';
  end if;

  select * into i from public.repuestos_items x where x.id = p_id;
  if found then
    if i.creado_por is distinct from (select auth.uid()) or i.proyecto_id <> p_proyecto then
      raise exception 'Ese identificador ya está en uso. Cierra el formulario y vuelve a abrirlo.' using errcode = '23505', hint = 'id';
    end if;
    return jsonb_build_object('id', i.id, 'actualizado_en', i.actualizado_en, 'fase_id', i.fase_id);
  end if;

  -- Antes de leer su estado: el `for update` de eliminar el proyecto espera a este ítem, o este ítem lo ve eliminado.
  select * into p from public.repuestos_proyectos x where x.id = p_proyecto for share;
  if not found or p.eliminado_en is not null then
    raise exception 'Este proyecto ya no existe.' using errcode = 'PT409', hint = 'conflicto';
  end if;
  if p.cerrado_en is not null then
    raise exception 'El proyecto está cerrado: reábrelo para sumar ítems.' using errcode = '23514', hint = 'proyecto';
  end if;

  if jsonb_typeof(v_datos) <> 'object' then
    raise exception 'Los datos del ítem no son válidos.' using errcode = '22023', hint = 'datos';
  end if;
  for k in select jsonb_object_keys(v_datos) loop
    if k <> all (array['descripcion', 'tipo_pieza_id', 'condicion_id', 'pais_origen_id', 'modo_transporte_id', 'cantidad', 'precio_cliente', 'moneda',
                       'tracking', 'notas', 'pedido_el', 'taller_id', 'bodega_id', 'numero_de_orden']) then
      raise exception 'El dato «%» no es de un ítem.', k using errcode = '22023', hint = k;
    end if;
  end loop;
  v_desc := nullif(btrim(v_datos ->> 'descripcion'), '');
  if v_desc is null or char_length(v_desc) > 500 then
    raise exception 'Escribe qué repuesto es (hasta 500 caracteres).' using errcode = '22023', hint = 'descripcion';
  end if;
  begin
    v_cantidad := coalesce(nullif(btrim(v_datos ->> 'cantidad'), '')::integer, 1);
  exception when invalid_text_representation or numeric_value_out_of_range then
    v_cantidad := 0;
  end;
  if v_cantidad < 1 then
    raise exception 'La cantidad es un número entero desde 1.' using errcode = '22023', hint = 'cantidad';
  end if;
  begin
    v_precio := nullif(btrim(v_datos ->> 'precio_cliente'), '')::numeric(18, 2);
  exception when invalid_text_representation or numeric_value_out_of_range then
    raise exception 'El precio no es un número válido.' using errcode = '22023', hint = 'precio_cliente';
  end;
  if v_precio < 0 then
    raise exception 'El precio no puede ser negativo.' using errcode = '22023', hint = 'precio_cliente';
  end if;
  v_moneda := nullif(upper(btrim(v_datos ->> 'moneda')), '');
  if v_precio is not null and v_moneda is null then
    raise exception 'Elige la moneda del precio.' using errcode = '22023', hint = 'moneda';
  end if;
  if v_moneda is not null and not exists (select 1 from public.monedas m where m.codigo = v_moneda) then
    raise exception 'Esa moneda no existe.' using errcode = '22023', hint = 'moneda';
  end if;
  -- Sólo AAAA-MM-DD: `date` acepta también 'today', 'epoch' o 'infinity'.
  v_pedido := nullif(btrim(v_datos ->> 'pedido_el'), '');
  if v_pedido is not null and (v_pedido !~ '^\d{4}-\d{2}-\d{2}$' or not pg_input_is_valid(v_pedido, 'date')) then
    raise exception 'La fecha de pedido no es válida.' using errcode = '22023', hint = 'pedido_el';
  end if;
  v_orden := nullif(btrim(v_datos ->> 'numero_de_orden'), '');
  if char_length(v_orden) > 60 then
    raise exception 'El N.º de orden lleva hasta 60 caracteres.' using errcode = '22023', hint = 'numero_de_orden';
  end if;

  insert into public.repuestos_items (id, proyecto_id, descripcion, tipo_pieza_id, condicion_id, pais_origen_id, modo_transporte_id, cantidad,
    precio_cliente, moneda, tracking, notas, pedido_el, taller_id, bodega_id, numero_de_orden, creado_por)
  values (p_id, p.id, v_desc,
    public._repuesto_catalogo(v_datos, 'tipo_pieza_id', 'tipo_pieza'),
    public._repuesto_catalogo(v_datos, 'condicion_id', 'condicion'),
    public._repuesto_catalogo(v_datos, 'pais_origen_id', 'pais_origen'),
    public._repuesto_catalogo(v_datos, 'modo_transporte_id', 'modo_transporte'),
    v_cantidad, v_precio, v_moneda, nullif(btrim(v_datos ->> 'tracking'), ''), nullif(btrim(v_datos ->> 'notas'), ''),
    v_pedido::date,
    public._repuesto_catalogo(v_datos, 'taller_id', 'taller'),
    public._repuesto_catalogo(v_datos, 'bodega_id', 'bodega'),
    v_orden, (select auth.uid()))
  returning * into i;

  v_fase := public._repuesto_fase_de_entrada(i.id);
  if v_fase is not null then
    select f.flujo_id into v_flujo from public.fases f where f.id = v_fase;
    update public.repuestos_items x set fase_id = v_fase, fase_desde = now() where x.id = i.id returning * into i;
    insert into public.historial_fases (flujo_id, repuesto_id, de_fase_id, a_fase_id, usuario_id)
    values (v_flujo, i.id, null, v_fase, (select auth.uid()));
  end if;
  return jsonb_build_object('id', i.id, 'actualizado_en', i.actualizado_en, 'fase_id', i.fase_id);
end;
$$;

-- ——— El vencimiento AP del proyecto ———

create or replace function public.repuesto_proyecto_ap_guardar(p_proyecto uuid, p_ap_vence_el date, p_actualizado_en_esperado timestamptz)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare p public.repuestos_proyectos;
begin
  perform public.assert_permiso('repuestos.editar');
  -- Quien no ve los proyectos no escribe en uno: se dice como lo que no existe.
  if not public.tiene_permiso('repuestos.ver') then
    raise exception 'Este proyecto ya no existe.' using errcode = 'PT409', hint = 'conflicto';
  end if;
  p := public._repuesto_proyecto_tomar(p_proyecto, p_actualizado_en_esperado);
  if p.cerrado_en is not null then
    raise exception 'El proyecto está cerrado: reábrelo para cambiar el vencimiento AP.' using errcode = '23514', hint = 'proyecto';
  end if;
  if not isfinite(p_ap_vence_el) then
    raise exception 'El vencimiento AP no es una fecha válida.' using errcode = '22023', hint = 'ap_vence_el';
  end if;
  if p.ap_vence_el is distinct from p_ap_vence_el then
    update public.repuestos_proyectos x set ap_vence_el = p_ap_vence_el where x.id = p.id returning * into p;
  end if;
  return jsonb_build_object('id', p.id, 'actualizado_en', p.actualizado_en, 'ap_vence_el', p.ap_vence_el);
end;
$$;

comment on function public.repuesto_proyecto_ap_guardar(uuid, date, timestamptz) is
  'Guarda el vencimiento AP de un proyecto de repuestos (nulo lo vacía): repuestos.editar y repuestos.ver, proyecto vivo (PT409) y abierto (23514 hint proyecto), con su versión. Devuelve {id, actualizado_en, ap_vence_el}; igual no escribe.';

revoke all on function public.repuesto_proyecto_ap_guardar(uuid, date, timestamptz) from public, anon, authenticated;
grant execute on function public.repuesto_proyecto_ap_guardar(uuid, date, timestamptz) to authenticated, service_role;

-- ——— La página del proyecto: los ítems resueltos en una llamada ———

create or replace function public.repuestos_items_del_proyecto(p_proyecto uuid) returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_id uuid;
  v_actualizado timestamptz;
  v_ap date;
  v_vehiculo uuid;
  v_origen uuid;
  v_ve boolean := false;
  v_cont_id uuid;
  v_cont_numero text;
  v_cont_actualizado timestamptz;
  v_cont_origen uuid;
  v_zarpe date;
  v_eta date;
  v_arribo date;
  v_contenedor_del_vehiculo jsonb;
  v_llegada jsonb;
  v_items jsonb;
begin
  perform public.assert_activo();
  -- La misma puerta que la RLS de leer proyectos e ítems: repuestos.ver y vivo. Lo que no se ve, nulo (como lo que no existe).
  if not public.tiene_permiso('repuestos.ver') then
    return null;
  end if;
  select p.id, p.actualizado_en, p.ap_vence_el, p.vehiculo_id into v_id, v_actualizado, v_ap, v_vehiculo
    from public.repuestos_proyectos p where p.id = p_proyecto and p.eliminado_en is null;                          -- repuestos_proyectos_pkey
  if v_id is null then
    return null;
  end if;
  -- Una vez por proyecto: el origen (para rotular un contenedor de otro), si quien mira ve el vehículo y, sólo entonces, su transporte.
  if v_vehiculo is not null then
    select v.origen_id into v_origen from public.vehiculos v where v.id = v_vehiculo;                               -- vehiculos_pkey
    v_ve := public.puede_vehiculo(v_vehiculo, 'vehiculos.ver');
  end if;
  if v_ve then
    select x.contenedor_id, x.contenedor, x.contenedor_actualizado_en, x.contenedor_origen_id, x.zarpe_el, x.eta_el, x.arribo_el
      into v_cont_id, v_cont_numero, v_cont_actualizado, v_cont_origen, v_zarpe, v_eta, v_arribo
      from public.transportes_con_embarque x where x.vehiculo_id = v_vehiculo;                                     -- transportes_vehiculo_id_key
    if v_cont_id is not null then
      v_contenedor_del_vehiculo := jsonb_build_object('id', v_cont_id, 'numero', v_cont_numero, 'actualizado_en', v_cont_actualizado,
        'de_otro_origen', v_cont_origen is distinct from v_origen);
    end if;
    v_llegada := case
      when v_arribo is not null then jsonb_build_object('fecha', v_arribo, 'estimada', false)
      when v_eta is not null then jsonb_build_object('fecha', v_eta, 'estimada', true)
    end;
  end if;

  -- Hasta 201 (el tope de la hoja más uno) por repuestos_items_proyecto_id_idx; catálogos, fase y transporte por clave primaria o única.
  select coalesce(jsonb_agg(z.fila order by z.creado_en, z.id), '[]'::jsonb) into v_items
    from (
      select i.creado_en, i.id, jsonb_build_object(
        'id', i.id, 'proyecto_id', i.proyecto_id, 'descripcion', i.descripcion,
        'tipo_pieza_id', i.tipo_pieza_id, 'condicion_id', i.condicion_id, 'pais_origen_id', i.pais_origen_id,
        'modo_transporte_id', i.modo_transporte_id, 'cantidad', i.cantidad, 'stock_cantidad', i.stock_cantidad,
        'precio_cliente', i.precio_cliente, 'moneda', i.moneda, 'tracking', i.tracking, 'notas', i.notas,
        'en_stock_desde', i.en_stock_desde, 'actualizado_en', i.actualizado_en,
        'pedido_el', i.pedido_el, 'taller_id', i.taller_id, 'bodega_id', i.bodega_id, 'numero_de_orden', i.numero_de_orden,
        'fase_desde', i.fase_desde,
        'fase', case when f.id is null then null
                     else jsonb_build_object('id', f.id, 'nombre', f.nombre, 'color', f.color, 'es_final', f.es_final) end,
        'valores', jsonb_build_object(
          'tipo_pieza', case when ctp.id is null then null else jsonb_build_object('id', ctp.id, 'nombre', ctp.nombre, 'activo', ctp.activo) end,
          'condicion', case when ccd.id is null then null else jsonb_build_object('id', ccd.id, 'nombre', ccd.nombre, 'activo', ccd.activo) end,
          'pais_origen', case when cpo.id is null then null else jsonb_build_object('id', cpo.id, 'nombre', cpo.nombre, 'activo', cpo.activo) end,
          'modo_transporte', case when cmt.id is null then null else jsonb_build_object('id', cmt.id, 'nombre', cmt.nombre, 'activo', cmt.activo) end,
          'taller', case when cta.id is null then null else jsonb_build_object('id', cta.id, 'nombre', cta.nombre, 'activo', cta.activo) end,
          'bodega', case when cbo.id is null then null else jsonb_build_object('id', cbo.id, 'nombre', cbo.nombre, 'activo', cbo.activo) end),
        'transporte', case
          when t.id is null then null
          -- Viaja con el vehículo: el contenedor y las fechas son los del vehículo, sólo si quien mira lo ve; nunca un embarque propio.
          when t.sigue_al_vehiculo then jsonb_build_object(
            'id', t.id, 'actualizado_en', t.actualizado_en, 'sigue_al_vehiculo', true,
            'contenedor', v_contenedor_del_vehiculo, 'embarque', null,
            'zarpe_el', v_zarpe, 'eta_el', v_eta, 'arribo_el', v_arribo, 'notas', t.notas)
          else jsonb_build_object(
            'id', t.id, 'actualizado_en', t.actualizado_en, 'sigue_al_vehiculo', false,
            'contenedor', case when t.contenedor_id is null then null
                               else jsonb_build_object('id', t.contenedor_id, 'numero', t.contenedor, 'actualizado_en', t.contenedor_actualizado_en,
                                                       'de_otro_origen', t.contenedor_origen_id is distinct from v_origen) end,
            'embarque', case when t.embarque_id is null then null
                             else jsonb_build_object('id', t.embarque_id, 'actualizado_en', t.embarque_actualizado_en) end,
            'zarpe_el', t.zarpe_el, 'eta_el', t.eta_el, 'arribo_el', t.arribo_el, 'notas', t.notas)
        end) as fila
        from (select i2.* from public.repuestos_items i2
               where i2.proyecto_id = v_id and i2.eliminado_en is null
               order by i2.creado_en, i2.id
               limit 201) i
        left join public.fases f on f.id = i.fase_id
        left join public.repuestos_catalogos ctp on ctp.id = i.tipo_pieza_id
        left join public.repuestos_catalogos ccd on ccd.id = i.condicion_id
        left join public.repuestos_catalogos cpo on cpo.id = i.pais_origen_id
        left join public.repuestos_catalogos cmt on cmt.id = i.modo_transporte_id
        left join public.repuestos_catalogos cta on cta.id = i.taller_id
        left join public.repuestos_catalogos cbo on cbo.id = i.bodega_id
        left join public.transportes_con_embarque t on t.repuesto_id = i.id                                         -- transportes_repuesto_id_key
    ) z;

  return jsonb_build_object(
    'proyecto', jsonb_build_object('id', v_id, 'actualizado_en', v_actualizado, 'ap_vence_el', v_ap, 'llegada_del_vehiculo', v_llegada),
    'items', v_items);
end;
$$;

comment on function public.repuestos_items_del_proyecto(uuid) is
  'La página de un proyecto de repuestos en una llamada: {proyecto: {id, actualizado_en, ap_vence_el, llegada_del_vehiculo}, items}. Hasta 201 ítems vivos (creado_en, id) con las columnas de la hoja, la fase, los seis valores de catálogo resueltos y el transporte (contenedor, embarque y fechas; si viaja con el vehículo, los del vehículo). Lo del vehículo, sólo si quien mira lo ve. Nulo sin repuestos.ver o si el proyecto no existe.';

revoke all on function public.repuestos_items_del_proyecto(uuid) from public, anon, authenticated;
grant execute on function public.repuestos_items_del_proyecto(uuid) to authenticated, service_role;

-- ——— El proveedor de cada ítem: el de su compra viva más reciente, sólo con costos ———

create or replace function public.repuestos_proveedores_de_items(p_items uuid[])
returns table (item_id uuid, proveedor text)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  perform public.assert_activo();
  -- Es un costo: sin repuestos.costos.ver (o sin ver los ítems) no viaja nada.
  if not public.tiene_permiso('repuestos.ver') or not public.tiene_permiso('repuestos.costos.ver') then
    return;
  end if;
  if cardinality(p_items) > 200 then
    raise exception 'Se piden hasta 200 ítems por vez.' using errcode = '22023', hint = 'p_items';
  end if;
  -- Por ítem, repuestos_items_pkey y la última compra viva por repuestos_compras_item_id_idx (pocas por ítem). El espejo es
  -- `proveedorDeLaUltimaCompra`: la más reciente manda aunque no diga proveedor.
  return query
    select i.id, nullif(btrim(c.proveedor), '')
      from (select distinct u.id from unnest(p_items) as u(id)) x
      join public.repuestos_items i on i.id = x.id and i.eliminado_en is null
      left join lateral (
        select y.proveedor from public.repuestos_compras y
         where y.item_id = i.id and y.eliminado_en is null
         order by y.fecha desc, y.creado_en desc, y.id desc
         limit 1
      ) c on true;
end;
$$;

comment on function public.repuestos_proveedores_de_items(uuid[]) is
  'El proveedor de cada ítem pedido (hasta 200): el de su compra viva más reciente (fecha, creado_en, id), nulo si no dice. Vacía sin repuestos.ver o sin repuestos.costos.ver.';

revoke all on function public.repuestos_proveedores_de_items(uuid[]) from public, anon, authenticated;
grant execute on function public.repuestos_proveedores_de_items(uuid[]) to authenticated, service_role;

-- ——— «Viaja con el vehículo»: un repuesto que usa el transporte de su vehículo ———

create or replace function public.transporte_seguir_al_vehiculo(p_repuesto uuid, p_sigue boolean, p_actualizado_en_esperado timestamptz)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_sujeto constant text := 'el transporte de esta unidad';
  v_antes_cont uuid;
  v_antes_emb uuid;
  v_ahora_cont uuid;
  v_ahora_emb uuid;
  v_flujo uuid;
  v_vehiculo uuid;
  v_t_id uuid;
  v_t_actualizado timestamptz;
  v_t_sigue boolean;
  v_hay boolean;
begin
  perform public.assert_activo();
  if p_repuesto is null or p_sigue is null then
    raise exception 'Falta el repuesto o si viaja con su vehículo.' using errcode = '22023', hint = 'sigue_al_vehiculo';
  end if;
  -- El permiso antes que los candados, como transporte_guardar: quien no puede no espera a nadie. Cubre el ítem inexistente o eliminado.
  if not public.puede_unidad(null, p_repuesto, 'logistica.transporte.editar', 'repuestos.editar') or not public.tiene_permiso('repuestos.ver') then
    raise exception 'No tienes el permiso «repuestos.editar» de esta unidad.' using errcode = '42501';
  end if;
  -- El orden de candados de transporte_guardar: embarques y contenedores, la unidad, la fila. Sin candado, en qué va hoy.
  select x.contenedor_id, x.embarque_id into v_antes_cont, v_antes_emb
    from public.transportes_con_embarque x where x.repuesto_id = p_repuesto;                                       -- transportes_repuesto_id_key
  perform public._transporte_bloquear_entidades(array[v_antes_emb], array[v_antes_cont]);
  select u.flujo into v_flujo from public._transporte_unidad(null, p_repuesto, true) u;
  if not public.flujo_regla_activa(v_flujo, 'transporte') then
    raise exception 'El transporte está apagado en el flujo de esta unidad.' using errcode = '23514', hint = 'transporte';
  end if;
  if p_sigue then
    select p.vehiculo_id into v_vehiculo
      from public.repuestos_items i join public.repuestos_proyectos p on p.id = i.proyecto_id where i.id = p_repuesto;   -- las PK
    if v_vehiculo is null then
      raise exception 'Este proyecto no tiene vehículo: el repuesto viaja por su cuenta.' using errcode = '23514', hint = 'sigue_al_vehiculo';
    end if;
  end if;
  select y.id, y.actualizado_en, y.sigue_al_vehiculo into v_t_id, v_t_actualizado, v_t_sigue
    from public.transportes y where y.repuesto_id = p_repuesto for update;                                          -- transportes_repuesto_id_key
  v_hay := found;
  -- La esperada nula es crear: si la fila ya existe, PT409. Una esperada sin fila, también.
  if v_hay and p_actualizado_en_esperado is null then
    perform public._conflicto_de_edicion('transportes', v_t_id, v_t_actualizado, v_sujeto);
  end if;
  if not v_hay and p_actualizado_en_esperado is not null then
    raise exception 'El transporte de esta unidad ya no existe. Recarga.' using errcode = 'PT409';
  end if;
  if v_hay and v_t_actualizado is distinct from p_actualizado_en_esperado then
    perform public._conflicto_de_edicion('transportes', v_t_id, v_t_actualizado, v_sujeto);
  end if;
  -- Con los candados, lo vigente: si cambió de contenedor o de embarque mientras tanto, los candados no son los suyos.
  if v_hay then
    select x.contenedor_id, x.embarque_id into v_ahora_cont, v_ahora_emb from public.transportes_con_embarque x where x.id = v_t_id;
    if v_ahora_cont is distinct from v_antes_cont or v_ahora_emb is distinct from v_antes_emb then
      perform public._conflicto_de_edicion('transportes', v_t_id, v_t_actualizado, v_sujeto);
    end if;
  end if;

  -- Sin cambios: lo que hay (sin fila y sin seguir, nada que guardar: la próxima escritura crea).
  if (v_hay and v_t_sigue = p_sigue) or (not v_hay and not p_sigue) then
    return jsonb_build_object('id', v_t_id, 'actualizado_en', v_t_actualizado, 'sin_cambios', true);
  end if;
  if not v_hay then
    insert into public.transportes (repuesto_id, sigue_al_vehiculo, actualizado_por)
    values (p_repuesto, true, (select auth.uid()))
    on conflict do nothing
    returning id, actualizado_en into v_t_id, v_t_actualizado;
    if not found then
      raise exception 'Otra persona cargó el transporte de esta unidad mientras lo editabas. Recarga.' using errcode = 'PT409';
    end if;
  elsif p_sigue then
    -- Lo propio quedaría escondido detrás de lo del vehículo: se vacía (las notas quedan). Si la fase lo exige, transporte_exigido lo dice.
    update public.transportes y
       set sigue_al_vehiculo = true, contenedor_id = null, embarque_id = null, naviera_id = null, puerto_origen_id = null,
           puerto_destino_id = null, zarpe_el = null, eta_el = null, arribo_el = null, actualizado_por = (select auth.uid())
     where y.id = v_t_id
    returning y.actualizado_en into v_t_actualizado;
  else
    update public.transportes y set sigue_al_vehiculo = false, actualizado_por = (select auth.uid())
     where y.id = v_t_id
    returning y.actualizado_en into v_t_actualizado;
  end if;
  return jsonb_build_object('id', v_t_id, 'actualizado_en', v_t_actualizado, 'sin_cambios', false);
end;
$$;

comment on function public.transporte_seguir_al_vehiculo(uuid, boolean, timestamptz) is
  'Marca o desmarca que un ítem de repuesto viaja con el vehículo de su proyecto (repuestos.editar; 23514 hint sigue_al_vehiculo sin vehículo; regla transporte del flujo). Al marcarlo vacía contenedor, embarque, naviera, puertos y fechas propios (las notas quedan). Con versión, como transporte_guardar: nula crea. Devuelve {id, actualizado_en, sin_cambios}; sin fila y sin seguir, id nulo.';

revoke all on function public.transporte_seguir_al_vehiculo(uuid, boolean, timestamptz) from public, anon, authenticated;
grant execute on function public.transporte_seguir_al_vehiculo(uuid, boolean, timestamptz) to authenticated, service_role;

comment on table public.transportes is
  'Transporte 1:1 por unidad: va en un contenedor o en un embarque (o en ninguno) y lleva lo propio (notas; naviera, puertos y fechas sólo sin embarque); un repuesto puede seguir a su vehículo (sigue_al_vehiculo, sin nada propio). La vista transportes_con_embarque le pone lo de su embarque. Escritura sólo por RPC: transporte_guardar, transporte_seguir_al_vehiculo, transporte_grupo_aplicar, transporte_asignar y transporte_quitar.';

-- ——— Los contenedores que se ofrecen para un ítem: los del origen de su proyecto ———

create or replace function public.contenedores_para_el_item(p_repuesto uuid, p_prefijo text, p_tope integer) returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  -- TOPE_PARA_ELEGIR (10), máximo 50; se lee uno más para saber si hay otros.
  v_tope integer := public._acotar_pagina(p_tope, 10, 50);
  v_prefijo text;
  v_origen uuid;
  v_flujo uuid;
  v_filas jsonb;
  v_n integer;
begin
  perform public.assert_activo();
  -- Elige quien escribe el transporte del ítem: la misma clave que transporte_guardar pide para un repuesto.
  if not public.puede_repuesto(p_repuesto, 'repuestos.editar') or not public.tiene_permiso('repuestos.ver') then
    raise exception 'No tienes el permiso «repuestos.editar» de esta unidad.' using errcode = '42501';
  end if;
  -- Como `_transporte_cambios` normaliza un contenedor: mayúsculas y sin espacios.
  v_prefijo := nullif(upper(regexp_replace(coalesce(p_prefijo, ''), '\s', '', 'g')), '');
  if v_prefijo is not null and v_prefijo !~ '^[A-Z0-9./-]{1,40}$' then
    raise exception 'El contenedor lleva sólo letras, dígitos, punto, barra o guion (hasta 40).' using errcode = '22023', hint = 'prefijo';
  end if;
  select p.flujo_id into v_flujo
    from public.repuestos_items i join public.repuestos_proyectos p on p.id = i.proyecto_id where i.id = p_repuesto;  -- las PK
  -- Un flujo con el contenedor apagado no lo recibe (`_transporte_validar`): no se ofrece ninguno.
  if not public.flujo_regla_activa(v_flujo, 'contenedor') then
    return jsonb_build_object('contenedores', '[]'::jsonb, 'hay_mas', false);
  end if;
  -- El origen del vehículo del proyecto; nulo en uno externo (los contenedores sin origen). Uno de otro origen nunca se ofrece.
  v_origen := public._transporte_origen(null, p_repuesto);
  -- contenedores_origen_numero_idx: una consulta por forma del origen, para que quede como condición de índice. El prefijo, como contenedores_listar.
  if v_origen is null then
    select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'numero', x.numero) order by x.numero), '[]'::jsonb), count(*)
      into v_filas, v_n
      from (select y.id, y.numero from public.contenedores y
             where y.origen_id is null and y.numero >= coalesce(v_prefijo, '')
             order by y.numero limit v_tope + 1) x
     where v_prefijo is null or starts_with(x.numero, v_prefijo);
  else
    select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'numero', x.numero) order by x.numero), '[]'::jsonb), count(*)
      into v_filas, v_n
      from (select y.id, y.numero from public.contenedores y
             where y.origen_id = v_origen and y.numero >= coalesce(v_prefijo, '')
             order by y.numero limit v_tope + 1) x
     where v_prefijo is null or starts_with(x.numero, v_prefijo);
  end if;
  if v_n > v_tope then
    return jsonb_build_object('contenedores', v_filas - v_tope, 'hay_mas', true);
  end if;
  return jsonb_build_object('contenedores', v_filas, 'hay_mas', false);
end;
$$;

comment on function public.contenedores_para_el_item(uuid, text, integer) is
  'Los contenedores que se ofrecen para el transporte de un ítem de repuesto: los del origen del vehículo de su proyecto (sin origen en uno externo), por número, con prefijo opcional y hasta p_tope (10, máx. 50). Pide repuestos.editar. Devuelve {contenedores: [{id, numero}], hay_mas}; vacía si el flujo tiene el contenedor apagado.';

revoke all on function public.contenedores_para_el_item(uuid, text, integer) from public, anon, authenticated;
grant execute on function public.contenedores_para_el_item(uuid, text, integer) to authenticated, service_role;

comment on table public.contenedores is
  'Un contenedor de un origen (nulo = de repuestos): número, tipo y sello, en un embarque de su mismo origen o todavía sin él. Se escribe sólo por RPC (contenedor_crear, contenedor_guardar, transporte_guardar, transporte_grupo_aplicar, transporte_asignar, transporte_quitar; transporte_seguir_al_vehiculo saca de él un repuesto).';

-- ——— La lista de proyectos: el AP y los ítems por fase ———

drop function public.repuestos_proyectos_listar(bigint, integer, text, text, uuid);

create function public.repuestos_proyectos_listar(p_cursor bigint, p_tamano integer, p_q text, p_estado text, p_flujo uuid default null)
returns table (id uuid, numero bigint, vehiculo_id uuid, vehiculo_titulo text, vehiculo_etiqueta text, vin text, cliente_nombre text,
  cerrado_en timestamptz, items integer, pendientes integer, en_stock integer, terminados integer, ultima_actividad timestamptz,
  actualizado_en timestamptz, ap_vence_el date, fases jsonb)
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
  -- Los flujos de los orígenes apagados (decenas a lo sumo): sus proyectos cerrados no se listan; los abiertos, hasta cerrarse.
  v_apagados uuid[];
begin
  perform public.assert_activo();
  if p_estado is not null and p_estado not in ('abiertos', 'cerrados') then
    raise exception 'El estado de la lista no es válido.' using errcode = '22023', hint = 'estado';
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

  -- De un flujo, repuestos_proyectos_flujo_idx: (flujo_id, numero desc); de todos, repuestos_proyectos_numero_key: (numero). Una consulta por forma, para que
  -- el flujo y el cursor queden como condición de índice; estado y texto, como filtro.
  if p_flujo is null and p_cursor is null then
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
  -- entrada por fase del flujo, más la de los ítems sin fase (al final). Las cuentas por fase incluyen los ítems en stock.
  return query
    select p.id, p.numero, p.vehiculo_id,
           case when p.vehiculo_id is not null and public.puede_vehiculo(p.vehiculo_id, 'vehiculos.ver') then v.titulo end,
           p.vehiculo_etiqueta, p.vin, p.cliente_nombre, p.cerrado_en,
           coalesce(c.items, 0)::integer,
           (coalesce(c.items, 0) - coalesce(c.en_stock, 0) - coalesce(c.terminados, 0))::integer,
           coalesce(c.en_stock, 0)::integer,
           coalesce(c.terminados, 0)::integer,
           greatest(p.actualizado_en, c.ultima),
           p.actualizado_en,
           p.ap_vence_el,
           coalesce(c.fases, '[]'::jsonb)
      from unnest(v_ids) with ordinality as u(id, n)
      join public.repuestos_proyectos p on p.id = u.id
      left join public.vehiculos v on v.id = p.vehiculo_id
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

alter function public.repuestos_proyectos_listar(bigint, integer, text, text, uuid) owner to postgres;

comment on function public.repuestos_proyectos_listar(bigint, integer, text, text, uuid) is
  'La lista de proyectos de repuestos: por cursor sobre numero desc, sólo vivos, de un flujo (p_flujo) o de todos, con las cuentas de hasta 201 ítems por proyecto, su vencimiento AP y esos ítems por fase (fases: [{fase_id, nombre, color, items}], los sin fase al final). Sin los cerrados de un origen que ya no usa repuestos. Vacía sin repuestos.ver.';

revoke all on function public.repuestos_proyectos_listar(bigint, integer, text, text, uuid) from public, anon, authenticated;
grant execute on function public.repuestos_proyectos_listar(bigint, integer, text, text, uuid) to authenticated, service_role;
