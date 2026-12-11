-- La lista de «Agregar vehículos» de una declaración de aduana (T917): sólo lectura, como quien la llama (la RLS decide qué llega). No toca ninguna policy ni
-- ninguna escritura: la composición se sigue mandando entera con declaracion_vehiculos_poner.

create or replace function public.declaracion_vehiculos_para_elegir(
  p_declaracion uuid,
  p_origen uuid,
  p_buscar text default null,
  p_solo_sin_declaracion boolean default true,
  p_desde timestamptz default null,
  p_id uuid default null,
  p_tope integer default 20
) returns jsonb
language plpgsql
stable
set search_path = ''
as $$
declare
  -- TAMANO_DE_VER_MAS (src/shared/lib/paginacion.ts): la página y su máximo; se lee uno más para saber si hay otra.
  v_n integer := public._acotar_pagina(p_tope, 20, 20);
  v_yo uuid := (select auth.uid());
  v_texto text := nullif(btrim(p_buscar), '');
  -- Sin cursor, desde el final: en una variable, la comparación de filas sigue siendo condición de índice.
  v_desde timestamptz := coalesce(p_desde, 'infinity'::timestamptz);
  v_id uuid := coalesce(p_id, 'ffffffff-ffff-ffff-ffff-ffffffffffff'::uuid);
  v_todos boolean;
  v_patron text;
  v_ids uuid[] := array[]::uuid[];
  v_vehiculos jsonb;
begin
  if p_declaracion is null or p_origen is null then
    raise exception 'Falta la declaración o el origen.' using errcode = '22023', hint = 'declaracion';
  end if;
  if (p_desde is null) <> (p_id is null) then
    raise exception 'El cursor de la lista está incompleto.' using errcode = '22023', hint = 'cursor';
  end if;
  if char_length(v_texto) > 100 then
    raise exception 'El texto a buscar es demasiado largo.' using errcode = '22023', hint = 'p_buscar';
  end if;
  -- La RLS de `vehiculos` pide `vehiculos.ver`; agregar a una declaración pide además ver su logística.
  if not coalesce(p_origen = any (public.origenes_con_alcance('logistica.ver', 'propios')), false) then
    return jsonb_build_object('vehiculos', '[]'::jsonb, 'hay_mas', false);
  end if;
  v_todos := coalesce(p_origen = any (public.origenes_con_alcance('logistica.ver', 'todos')), false);
  if v_texto is null then
    -- Sin buscar: los de las fases que permiten aduana (los únicos que la base deja agregar), los que entraron a la suya hace menos primero. Una ventana por
    -- fase (un catálogo corto), cada una con su `limit`.
    v_ids := array(
      select x.id
        from public.flujos fl
        join public.fases fa on fa.flujo_id = fl.id and fa.permite_aduana
       cross join lateral (
         -- vehiculos_cadena_idx (parcial: sin las no ganadas): (origen_id, fase_id) fijos, hacia atrás desde el cursor (fase_desde, id). La declaración de
         -- cada uno, por declaraciones_vehiculo_activo_unico, con una subconsulta escalar por fila: un `not exists` se resuelve recorriendo todas las
         -- declaraciones bajo su RLS (segundos con miles).
         select v.id, v.fase_desde
           from public.vehiculos v
          where v.origen_id = p_origen and v.fase_id = fa.id and v.eliminado_en is null and v.situacion <> 'no_ganada'
            and (v.fase_desde, v.id) < (v_desde, v_id)
            and (v_todos or v.creado_por = v_yo or (v.lead_id is not null and public.en_cartera(v.lead_id)))
            and (not p_solo_sin_declaracion or (
                   select dv.declaracion_id from public.declaraciones_vehiculos dv
                    where dv.vehiculo_id = v.id and dv.removido_en is null and dv.declaracion_id <> p_declaracion
                    limit 1) is null)
          order by v.fase_desde desc, v.id desc
          limit v_n + 1) x
       where fl.ambito = 'vehiculos' and fl.origen_id = p_origen
       order by x.fase_desde desc, x.id desc
       limit v_n + 1);
  else
    -- Buscando: todos los del origen (sin las no ganadas) por título, VIN o lote, los más nuevos primero. `ilike` no usa su índice bajo la RLS: se recorre el origen por
    -- vehiculos_origen_listado_idx, como la búsqueda del inventario.
    v_patron := '%' || replace(replace(replace(v_texto, '\', '\\'), '%', '\%'), '_', '\_') || '%';
    v_ids := array(
      select v.id
        from public.vehiculos v
       where v.origen_id = p_origen and v.eliminado_en is null and v.situacion <> 'no_ganada'
         and (v.creado_en, v.id) < (v_desde, v_id)
         and (v.titulo ilike v_patron or v.vin ilike v_patron or v.lote ilike v_patron)
         and (v_todos or v.creado_por = v_yo or (v.lead_id is not null and public.en_cartera(v.lead_id)))
         and (not p_solo_sin_declaracion or (
                select dv.declaracion_id from public.declaraciones_vehiculos dv
                 where dv.vehiculo_id = v.id and dv.removido_en is null and dv.declaracion_id <> p_declaracion
                 limit 1) is null)
       order by v.creado_en desc, v.id desc
       limit v_n + 1);
  end if;
  -- Lo que dibuja cada fila, sólo de la página: vehículo y fase por su clave primaria, la portada por vehiculos_portada_unica y su declaración viva por
  -- declaraciones_vehiculo_activo_unico. `desde` es la columna que ordena: con el id, el cursor.
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', v.id, 'titulo', v.titulo, 'vin', v.vin, 'lote', v.lote, 'fase', f.nombre,
           'permite_aduana', coalesce(f.permite_aduana, false), 'portada', i.ruta_miniatura,
           'desde', case when v_texto is null then v.fase_desde else v.creado_en end,
           'declaracion_id', d.id, 'declaracion', d.numero) order by u.k), '[]'::jsonb)
    into v_vehiculos
    from unnest(v_ids[1:v_n]) with ordinality as u(id, k)
    join public.vehiculos v on v.id = u.id
    left join public.fases f on f.id = v.fase_id
    left join public.vehiculos_imagenes i on i.vehiculo_id = v.id and i.es_portada
    left join lateral (
      select a.id, a.numero
        from public.declaraciones_vehiculos dv
        join public.declaraciones_aduana a on a.id = dv.declaracion_id
       where dv.vehiculo_id = v.id and dv.removido_en is null) d on true;
  return jsonb_build_object('vehiculos', v_vehiculos, 'hay_mas', cardinality(v_ids) > v_n);
end;
$$;

comment on function public.declaracion_vehiculos_para_elegir(uuid, uuid, text, boolean, timestamptz, uuid, integer) is
  'La lista de «Agregar vehículos» de una declaración (T917): {vehiculos: [{id, titulo, vin, lote, fase, permite_aduana, portada, desde, declaracion_id, declaracion}], hay_mas}, de a _acotar_pagina(p_tope, 20, 20) por cursor (desde, id). Sin p_buscar, los de las fases que permiten aduana por (fase_desde desc, id desc) sobre vehiculos_cadena_idx (sin las no ganadas); con él, todos los del origen (sin las no ganadas) por título, VIN o lote, por (creado_en desc, id desc). Con p_solo_sin_declaracion quedan fuera los que están en otra declaración (los de p_declaracion siguen). Corre como quien la llama: la RLS decide qué se ve y además pide logistica.ver del origen (sin ella, vacío).';

revoke all on function public.declaracion_vehiculos_para_elegir(uuid, uuid, text, boolean, timestamptz, uuid, integer) from public, anon;
grant execute on function public.declaracion_vehiculos_para_elegir(uuid, uuid, text, boolean, timestamptz, uuid, integer) to authenticated, service_role;
