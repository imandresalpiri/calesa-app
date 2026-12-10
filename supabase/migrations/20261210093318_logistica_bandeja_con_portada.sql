-- La bandeja del día dibuja cada ítem con la miniatura de la portada de su vehículo: sale en la misma lectura de cada grupo, sólo para las filas que se devuelven
-- (a lo sumo 50), por `vehiculos_portada_unica`. Las filas ya vienen acotadas a lo que ve quien mira (`_bandeja_dia_*`), y la portada es de quien ve el vehículo.

CREATE OR REPLACE FUNCTION "public"."logistica_bandeja_grupo"("p_grupo" "text", "p_origen" "uuid", "p_tope" integer DEFAULT 20, "p_conteo" integer DEFAULT NULL::integer, "p_desde" timestamp with time zone DEFAULT NULL::timestamp with time zone, "p_id" "uuid" DEFAULT NULL::"uuid") RETURNS "jsonb"
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
  v_n integer := public._acotar_pagina(p_tope, 20, 50);
  v_c integer := case when p_conteo is null or p_desde is not null then null else public._acotar_pagina(p_conteo, 100, 100) end;
  v_leer integer;
  r jsonb; v_leidas integer; v_cortada boolean; v_siguiente jsonb := null;
begin
  v_leer := greatest(v_n, coalesce(v_c, 0)) + 1;
  if p_grupo is null or p_grupo not in ('demorados', 'trabados', 'por_aprobar', 'por_vencer', 'llegadas', 'salidas', 'sin_resolver') then
    raise exception 'Ese grupo de la bandeja no existe.' using errcode = '22023', hint = 'p_grupo';
  end if;
  if p_origen is null then
    raise exception 'La bandeja del día es de un origen.' using errcode = '22023', hint = 'p_origen';
  end if;
  if (p_desde is null) <> (p_id is null) then
    raise exception 'El cursor del grupo no es válido.' using errcode = '22023', hint = 'cursor';
  end if;
  if (select auth.uid()) is null then
    return jsonb_build_object('filas', '[]'::jsonb, 'hay_mas', false, 'siguiente', null, 'cortada', false, 'conteo', null);
  end if;
  r := case p_grupo
    when 'demorados' then public._bandeja_dia_demorados(v_leer, p_desde, p_id, p_origen)
    when 'trabados' then public._bandeja_dia_trabados(v_leer, p_desde, p_id, p_origen)
    when 'por_aprobar' then public._bandeja_dia_por_aprobar(v_leer, p_desde, p_id, p_origen)
    when 'por_vencer' then public._bandeja_dia_por_vencer(v_leer, p_desde, p_id, p_origen)
    when 'llegadas' then public._bandeja_dia_llegadas(v_leer, p_desde, p_id, p_origen)
    when 'salidas' then public._bandeja_dia_salidas(v_leer, p_desde, p_id, p_origen)
    else public._bandeja_dia_sin_resolver(v_leer, p_desde, p_id, p_origen)
  end;
  v_leidas := jsonb_array_length(r -> 'filas');
  v_cortada := coalesce((r ->> 'cortada')::boolean, false);
  if v_leidas > v_n then
    v_siguiente := jsonb_build_object('desde', r -> 'filas' -> (v_n - 1) -> 'clave_desde', 'id', r -> 'filas' -> (v_n - 1) -> 'clave_id');
  elsif v_cortada then
    v_siguiente := r -> 'ultimo';
  end if;
  return jsonb_build_object(
    -- Cada fila devuelta, con la portada de su vehículo (`vehiculo_id`; en demorados y trabados, `id`) o nula si no tiene fotos.
    'filas', (select coalesce(jsonb_agg((z.e - 'clave_desde' - 'clave_id') || jsonb_build_object('portada',
                  (select i.ruta_miniatura from public.vehiculos_imagenes i
                    where i.vehiculo_id = coalesce(z.e ->> 'vehiculo_id', z.e ->> 'id')::uuid and i.es_portada)) order by z.i), '[]'::jsonb)
                from jsonb_array_elements(r -> 'filas') with ordinality z(e, i) where z.i <= v_n),
    'hay_mas', v_leidas > v_n,
    'siguiente', v_siguiente,
    'cortada', v_cortada and v_leidas <= v_n,
    'conteo', case when v_c is null then null
                   else jsonb_build_object('n', least(v_leidas, v_c), 'hay_mas', v_leidas > v_c or v_cortada) end);
end;
$$;

COMMENT ON FUNCTION "public"."logistica_bandeja_grupo"("p_grupo" "text", "p_origen" "uuid", "p_tope" integer, "p_conteo" integer, "p_desde" timestamp with time zone, "p_id" "uuid") IS 'Un grupo de la bandeja del día de logística de un origen (p_origen, obligatorio: 22023 hint p_origen) (demorados, trabados, por_aprobar, por_vencer, llegadas, salidas, sin_resolver): {filas, hay_mas, siguiente: {desde, id} | null, cortada, conteo: {n, hay_mas} | null}; cada fila lleva portada (la miniatura de la portada del vehículo en el bucket vehiculos, o null). Por cursor (p_desde, p_id; los dos o ninguno), _acotar_pagina(p_tope, 20, 50); el conteo (hasta p_conteo, 100) sólo sin cursor. Lo de ese origen si quien mira lo ve (el menor de logistica.ver y vehiculos.ver; por_aprobar además logistica.documentos.aprobar, por_vencer además logistica.documentos.subir); con «propios», lo suyo y lo de su cartera. Sin las no ganadas ni la papelera. cortada = la base paró de recorrer (trabados: 200 evaluadas; documentos y transportes: 2.000 leídas) y siguiente dice por dónde seguir. Grupo inválido 22023 hint p_grupo; cursor a medias 22023 hint cursor.';
