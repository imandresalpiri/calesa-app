-- La celda de logo de la tarjeta elige cuál logo de la empresa va (`variante`: `oscuro` o el id de una variante; sin ella, el Principal): su forma al guardar
-- y al publicar, cuántas tarjetas usan una variante al quitarla y la huella de la imagen, que cambia si una variante se quita o se reemplaza.

CREATE OR REPLACE FUNCTION "public"."_plantilla_cuadricula_forma"("p_plantilla" "jsonb", "p_con_tope" boolean) RETURNS "void"
    LANGUAGE "plpgsql" STABLE
    SET "search_path" TO ''
    AS $$
declare
  v_cols jsonb; v_filas jsonb; v_celdas jsonb; v_c jsonb; v_x jsonb; v_e jsonb; v_b jsonb;
  v_k text; v_t text; v_d text; v_dc text; v_dr text; v_lado text; v_r jsonb;
  v_icol jsonb; v_ifila jsonb; v_ncols int; v_ocupadas boolean[]; v_f0 int; v_c0 int; v_n int; v_ok boolean;
begin
  if jsonb_typeof(p_plantilla) is distinct from 'object' then perform public._plantilla_cuadricula_rechazar('forma', 'definicion'); end if;
  if p_con_tope and octet_length(p_plantilla::text) > 24576 then perform public._plantilla_cuadricula_rechazar('forma', 'definicion'); end if;
  select k into v_k from jsonb_object_keys(p_plantilla) k where k not in ('forma', 'columnas', 'filas', 'celdas') order by k collate "C" limit 1;
  if v_k is not null then perform public._plantilla_cuadricula_rechazar('forma', v_k); end if;
  if jsonb_typeof(p_plantilla -> 'forma') is distinct from 'number' then perform public._plantilla_cuadricula_rechazar('forma', 'forma'); end if;
  if (p_plantilla ->> 'forma')::numeric <> 2 then perform public._plantilla_cuadricula_rechazar('forma', 'forma'); end if;

  -- Las columnas: al menos una, cada una {id, ancho} con el ancho entero de 24 a 640.
  v_cols := p_plantilla -> 'columnas';
  if jsonb_typeof(v_cols) is distinct from 'array' then perform public._plantilla_cuadricula_rechazar('forma', 'columnas'); end if;
  if jsonb_array_length(v_cols) = 0 then perform public._plantilla_cuadricula_rechazar('forma', 'columnas'); end if;
  for i in 0 .. jsonb_array_length(v_cols) - 1 loop
    v_c := v_cols -> i;
    v_d := format('columnas[%s]', i);
    if jsonb_typeof(v_c) is distinct from 'object' then perform public._plantilla_cuadricula_rechazar('forma', v_d); end if;
    if exists (select 1 from jsonb_object_keys(v_c) k where k not in ('id', 'ancho')) then perform public._plantilla_cuadricula_rechazar('forma', v_d); end if;
    if not public._plantilla_es_id(v_c -> 'id') then perform public._plantilla_cuadricula_rechazar('forma', v_d || '.id'); end if;
    if not public._plantilla_entero_entre(v_c -> 'ancho', 24, 640) then perform public._plantilla_cuadricula_rechazar('forma', v_d || '.ancho'); end if;
  end loop;

  -- Las filas: al menos una, cada una {id, alto, ocultar_si, nodo?, si?}; el nodo va con `no_aplica` y `no_aplica_o_cero`, y con `nunca` o `condiciones` no va (aunque sea
  -- nulo: mira `?`); el `si` (de 1 a 3 condiciones) va sólo con `condiciones`.
  v_filas := p_plantilla -> 'filas';
  if jsonb_typeof(v_filas) is distinct from 'array' then perform public._plantilla_cuadricula_rechazar('forma', 'filas'); end if;
  if jsonb_array_length(v_filas) = 0 then perform public._plantilla_cuadricula_rechazar('forma', 'filas'); end if;
  for i in 0 .. jsonb_array_length(v_filas) - 1 loop
    v_c := v_filas -> i;
    v_d := format('filas[%s]', i);
    if jsonb_typeof(v_c) is distinct from 'object' then perform public._plantilla_cuadricula_rechazar('forma', v_d); end if;
    if exists (select 1 from jsonb_object_keys(v_c) k where k not in ('id', 'alto', 'ocultar_si', 'nodo', 'si')) then perform public._plantilla_cuadricula_rechazar('forma', v_d); end if;
    if not public._plantilla_es_id(v_c -> 'id') then perform public._plantilla_cuadricula_rechazar('forma', v_d || '.id'); end if;
    if not public._plantilla_entero_entre(v_c -> 'alto', 16, 240) then perform public._plantilla_cuadricula_rechazar('forma', v_d || '.alto'); end if;
    v_t := case when jsonb_typeof(v_c -> 'ocultar_si') = 'string' then v_c ->> 'ocultar_si' end;
    if v_t is null or v_t not in ('nunca', 'no_aplica', 'no_aplica_o_cero', 'condiciones') then perform public._plantilla_cuadricula_rechazar('forma', v_d || '.ocultar_si'); end if;
    if v_t = 'condiciones' then
      if v_c ? 'nodo' then perform public._plantilla_cuadricula_rechazar('forma', v_d || '.nodo'); end if;
      perform public._plantilla_cuadricula_condiciones(v_c -> 'si', v_d || '.si');
    else
      if v_t = 'nunca' then
        if v_c ? 'nodo' then perform public._plantilla_cuadricula_rechazar('forma', v_d || '.nodo'); end if;
      elsif not public._plantilla_es_id(v_c -> 'nodo') then
        perform public._plantilla_cuadricula_rechazar('forma', v_d || '.nodo');
      end if;
      if v_c ? 'si' then perform public._plantilla_cuadricula_rechazar('forma', v_d || '.si'); end if;
    end if;
  end loop;

  -- Las celdas (puede no haber): por celda la clave de más, `id`, `fila`, `columna`, las combinaciones, el contenido según su tipo y el estilo.
  v_celdas := p_plantilla -> 'celdas';
  if jsonb_typeof(v_celdas) is distinct from 'array' then perform public._plantilla_cuadricula_rechazar('forma', 'celdas'); end if;
  for i in 0 .. jsonb_array_length(v_celdas) - 1 loop
    v_c := v_celdas -> i;
    v_d := format('celdas[%s]', i);
    if jsonb_typeof(v_c) is distinct from 'object' then perform public._plantilla_cuadricula_rechazar('forma', v_d); end if;
    if exists (select 1 from jsonb_object_keys(v_c) k where k not in ('id', 'fila', 'columna', 'abarca_columnas', 'abarca_filas', 'contenido', 'estilo')) then
      perform public._plantilla_cuadricula_rechazar('forma', v_d);
    end if;
    foreach v_k in array array['id', 'fila', 'columna'] loop
      if not public._plantilla_es_id(v_c -> v_k) then perform public._plantilla_cuadricula_rechazar('forma', v_d || '.' || v_k); end if;
    end loop;
    if v_c ? 'abarca_columnas' and not public._plantilla_entero_entre(v_c -> 'abarca_columnas', 1, 16) then
      perform public._plantilla_cuadricula_rechazar('forma', v_d || '.abarca_columnas');
    end if;
    if v_c ? 'abarca_filas' and not public._plantilla_entero_entre(v_c -> 'abarca_filas', 1, 120) then
      perform public._plantilla_cuadricula_rechazar('forma', v_d || '.abarca_filas');
    end if;

    -- El contenido: texto (0 a 300 caracteres, sin `{{`), texto con datos (`partes`: textos y datos, `_plantilla_cuadricula_partes()`), dato (una variable o
    -- un nodo con qué mostrar), la lista de respaldo (hasta 5 datos), las condiciones (de 1 a 4 ramas {si, contenido} y el «si no»), logo, foto del asesor o vacío.
    v_x := v_c -> 'contenido';
    v_dc := v_d || '.contenido';
    if jsonb_typeof(v_x) is distinct from 'object' then perform public._plantilla_cuadricula_rechazar('forma', v_dc); end if;
    v_t := case when jsonb_typeof(v_x -> 'tipo') = 'string' then v_x ->> 'tipo' end;
    if v_t is null or v_t not in ('texto', 'dato', 'respaldo', 'condiciones', 'logo', 'vacio', 'foto_del_asesor') then perform public._plantilla_cuadricula_rechazar('forma', v_dc || '.tipo'); end if;
    if v_t = 'texto' and v_x ? 'partes' then
      -- `texto` y `partes` son excluyentes: con los dos, `texto` es una clave de más.
      if exists (select 1 from jsonb_object_keys(v_x) k where k not in ('tipo', 'partes')) then perform public._plantilla_cuadricula_rechazar('forma', v_dc); end if;
      perform public._plantilla_cuadricula_partes(v_x -> 'partes', v_dc || '.partes');
    elsif v_t = 'texto' then
      if exists (select 1 from jsonb_object_keys(v_x) k where k not in ('tipo', 'texto')) then perform public._plantilla_cuadricula_rechazar('forma', v_dc); end if;
      if jsonb_typeof(v_x -> 'texto') is distinct from 'string' then perform public._plantilla_cuadricula_rechazar('forma', v_dc || '.texto'); end if;
      if char_length(v_x ->> 'texto') > 300 or strpos(v_x ->> 'texto', '{{') > 0 then perform public._plantilla_cuadricula_rechazar('forma', v_dc || '.texto'); end if;
    elsif v_t = 'dato' then
      perform public._plantilla_cuadricula_dato(v_x, v_dc);
    elsif v_t = 'respaldo' then
      if exists (select 1 from jsonb_object_keys(v_x) k where k not in ('tipo', 'datos')) then perform public._plantilla_cuadricula_rechazar('forma', v_dc); end if;
      if jsonb_typeof(v_x -> 'datos') is distinct from 'array' then perform public._plantilla_cuadricula_rechazar('forma', v_dc || '.datos'); end if;
      if jsonb_array_length(v_x -> 'datos') > 5 then perform public._plantilla_cuadricula_rechazar('forma', v_dc || '.datos'); end if;
      for j in 0 .. jsonb_array_length(v_x -> 'datos') - 1 loop
        perform public._plantilla_cuadricula_dato(v_x -> 'datos' -> j, format('%s.datos[%s]', v_dc, j));
      end loop;
    elsif v_t = 'condiciones' then
      if exists (select 1 from jsonb_object_keys(v_x) k where k not in ('tipo', 'ramas', 'si_no')) then perform public._plantilla_cuadricula_rechazar('forma', v_dc); end if;
      if jsonb_typeof(v_x -> 'ramas') is distinct from 'array' then perform public._plantilla_cuadricula_rechazar('forma', v_dc || '.ramas'); end if;
      if jsonb_array_length(v_x -> 'ramas') not between 1 and 4 then perform public._plantilla_cuadricula_rechazar('forma', v_dc || '.ramas'); end if;
      for j in 0 .. jsonb_array_length(v_x -> 'ramas') - 1 loop
        v_r := v_x -> 'ramas' -> j;
        v_dr := format('%s.ramas[%s]', v_dc, j);
        if jsonb_typeof(v_r) is distinct from 'object' then perform public._plantilla_cuadricula_rechazar('forma', v_dr); end if;
        if exists (select 1 from jsonb_object_keys(v_r) k where k not in ('si', 'contenido')) then perform public._plantilla_cuadricula_rechazar('forma', v_dr); end if;
        perform public._plantilla_cuadricula_condiciones(v_r -> 'si', v_dr || '.si');
        perform public._plantilla_cuadricula_simple(v_r -> 'contenido', v_dr || '.contenido');
      end loop;
      perform public._plantilla_cuadricula_simple(v_x -> 'si_no', v_dc || '.si_no');
    elsif v_t = 'logo' then
      -- El logo: sin `variante`, el Principal; con ella, `oscuro` o el id en minúsculas de una fila de `logos_empresa` (la misma forma que la ventana de
      -- cámara). Sólo la forma: una variante que ya no existe se dibuja con el Principal y el editor avisa. Primero la clave de más, después el valor.
      if exists (select 1 from jsonb_object_keys(v_x) k where k not in ('tipo', 'variante')) then perform public._plantilla_cuadricula_rechazar('forma', v_dc); end if;
      -- La condición va en una variable: un `if` de plpgsql termina en el primer `then`.
      v_ok := not v_x ? 'variante'
              or coalesce(jsonb_typeof(v_x -> 'variante') = 'string'
                          and ((v_x ->> 'variante') = 'oscuro'
                               or (v_x ->> 'variante') ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'), false);
      if not v_ok then perform public._plantilla_cuadricula_rechazar('forma', v_dc || '.variante'); end if;
    elsif exists (select 1 from jsonb_object_keys(v_x) k where k <> 'tipo') then
      perform public._plantilla_cuadricula_rechazar('forma', v_dc);
    end if;

    -- El estilo: cada clave opcional; una presente, aunque sea nula, tiene que valer.
    continue when not v_c ? 'estilo';
    v_e := v_c -> 'estilo';
    v_dc := v_d || '.estilo';
    if jsonb_typeof(v_e) is distinct from 'object' then perform public._plantilla_cuadricula_rechazar('forma', v_dc); end if;
    if exists (select 1 from jsonb_object_keys(v_e) k where k not in ('fondo', 'texto', 'negrita', 'cursiva', 'tamano', 'alinear', 'alinear_vertical', 'bordes')) then
      perform public._plantilla_cuadricula_rechazar('forma', v_dc);
    end if;
    if v_e ? 'fondo' and not public._plantilla_es_id(v_e -> 'fondo') then perform public._plantilla_cuadricula_rechazar('forma', v_dc || '.fondo'); end if;
    if v_e ? 'texto' and not public._plantilla_es_id(v_e -> 'texto') then perform public._plantilla_cuadricula_rechazar('forma', v_dc || '.texto'); end if;
    if v_e ? 'negrita' and jsonb_typeof(v_e -> 'negrita') is distinct from 'boolean' then perform public._plantilla_cuadricula_rechazar('forma', v_dc || '.negrita'); end if;
    if v_e ? 'cursiva' and jsonb_typeof(v_e -> 'cursiva') is distinct from 'boolean' then perform public._plantilla_cuadricula_rechazar('forma', v_dc || '.cursiva'); end if;
    -- El `case` va en una variable: un `if` de plpgsql termina en el primer `then`.
    v_ok := case when jsonb_typeof(v_e -> 'tamano') = 'number' then (v_e ->> 'tamano')::numeric in (10, 11, 12, 14, 16, 18, 22, 28) else false end;
    if v_e ? 'tamano' and not v_ok then perform public._plantilla_cuadricula_rechazar('forma', v_dc || '.tamano'); end if;
    if v_e ? 'alinear' and coalesce(jsonb_typeof(v_e -> 'alinear') <> 'string' or (v_e ->> 'alinear') not in ('izquierda', 'centro', 'derecha'), true) then
      perform public._plantilla_cuadricula_rechazar('forma', v_dc || '.alinear');
    end if;
    if v_e ? 'alinear_vertical' and coalesce(jsonb_typeof(v_e -> 'alinear_vertical') <> 'string' or (v_e ->> 'alinear_vertical') not in ('arriba', 'centro', 'abajo'), true) then
      perform public._plantilla_cuadricula_rechazar('forma', v_dc || '.alinear_vertical');
    end if;
    continue when not v_e ? 'bordes';
    v_b := v_e -> 'bordes';
    if jsonb_typeof(v_b) is distinct from 'object' then perform public._plantilla_cuadricula_rechazar('forma', v_dc || '.bordes'); end if;
    if exists (select 1 from jsonb_object_keys(v_b) k where k not in ('todos', 'arriba', 'derecha', 'abajo', 'izquierda')) then
      perform public._plantilla_cuadricula_rechazar('forma', v_dc || '.bordes');
    end if;
    foreach v_lado in array array['todos', 'arriba', 'derecha', 'abajo', 'izquierda'] loop
      if v_b ? v_lado and coalesce(jsonb_typeof(v_b -> v_lado) <> 'string' or (v_b ->> v_lado) not in ('ninguno', 'fino', 'grueso'), true) then
        perform public._plantilla_cuadricula_rechazar('forma', v_dc || '.bordes.' || v_lado);
      end if;
    end loop;
  end loop;

  -- Los topes de la grilla.
  if jsonb_array_length(v_cols) > 16 then perform public._plantilla_cuadricula_rechazar('demasiadas_columnas', 'columnas'); end if;
  if jsonb_array_length(v_filas) > 120 then perform public._plantilla_cuadricula_rechazar('demasiadas_filas', 'filas'); end if;
  if jsonb_array_length(v_celdas) > 1000 then perform public._plantilla_cuadricula_rechazar('demasiadas_celdas', 'celdas'); end if;

  -- Los repetidos: la segunda aparición, en el orden del arreglo.
  select x.id into v_k from (select v ->> 'id' as id, o, row_number() over (partition by v ->> 'id' order by o) as n
                               from jsonb_array_elements(v_cols) with ordinality t (v, o)) x where x.n = 2 order by x.o limit 1;
  if v_k is not null then perform public._plantilla_cuadricula_rechazar('columna_repetida', 'columnas.' || v_k); end if;
  select x.id into v_k from (select v ->> 'id' as id, o, row_number() over (partition by v ->> 'id' order by o) as n
                               from jsonb_array_elements(v_filas) with ordinality t (v, o)) x where x.n = 2 order by x.o limit 1;
  if v_k is not null then perform public._plantilla_cuadricula_rechazar('fila_repetida', 'filas.' || v_k); end if;
  select x.id into v_k from (select v ->> 'id' as id, o, row_number() over (partition by v ->> 'id' order by o) as n
                               from jsonb_array_elements(v_celdas) with ordinality t (v, o)) x where x.n = 2 order by x.o limit 1;
  if v_k is not null then perform public._plantilla_cuadricula_rechazar('celda_repetida', 'celdas.' || v_k); end if;

  if (select sum((c ->> 'ancho')::numeric) from jsonb_array_elements(v_cols) c) > 1600 then
    perform public._plantilla_cuadricula_rechazar('ancho_total', 'columnas');
  end if;

  -- Fuera: una fila o columna que no existe, o una combinación que pasa del borde. Los índices van por id (ya únicos).
  v_ncols := jsonb_array_length(v_cols);
  v_icol := (select jsonb_object_agg(v ->> 'id', o - 1) from jsonb_array_elements(v_cols) with ordinality t (v, o));
  v_ifila := (select jsonb_object_agg(v ->> 'id', o - 1) from jsonb_array_elements(v_filas) with ordinality t (v, o));
  select c ->> 'id' into v_k from jsonb_array_elements(v_celdas) with ordinality t (c, o)
   where not v_icol ? (c ->> 'columna') or not v_ifila ? (c ->> 'fila')
      or (v_icol ->> (c ->> 'columna'))::numeric + coalesce((c ->> 'abarca_columnas')::numeric, 1) > v_ncols
      or (v_ifila ->> (c ->> 'fila'))::numeric + coalesce((c ->> 'abarca_filas')::numeric, 1) > jsonb_array_length(v_filas)
   order by o limit 1;
  if v_k is not null then perform public._plantilla_cuadricula_rechazar('celda_fuera_de_la_grilla', 'celdas.' || v_k); end if;

  -- Se pisan: la primera celda, en orden, que ocupa una casilla ya ocupada (a lo sumo 16 × 120 casillas).
  v_ocupadas := array_fill(false, array[greatest(1, v_ncols * jsonb_array_length(v_filas))]);
  for v_c in select c from jsonb_array_elements(v_celdas) with ordinality t (c, o) order by o loop
    v_f0 := (v_ifila ->> (v_c ->> 'fila'))::int;
    v_c0 := (v_icol ->> (v_c ->> 'columna'))::int;
    for f in v_f0 .. v_f0 + coalesce((v_c ->> 'abarca_filas')::numeric::int, 1) - 1 loop
      for k in v_c0 .. v_c0 + coalesce((v_c ->> 'abarca_columnas')::numeric::int, 1) - 1 loop
        v_n := f * v_ncols + k + 1;
        if v_ocupadas[v_n] then perform public._plantilla_cuadricula_rechazar('celdas_se_pisan', 'celdas.' || (v_c ->> 'id')); end if;
        v_ocupadas[v_n] := true;
      end loop;
    end loop;
  end loop;

  -- El primer dato con una variable que no existe, en el orden de `_plantilla_cuadricula_datos()` (las filas, por sus condiciones, antes que las celdas).
  select d.lugar || '.' || d.id into v_k from public._plantilla_cuadricula_datos(p_plantilla) d
   where d.variable is not null
     and d.variable not in ('empresa_nombre', 'fecha_larga', 'numero', 'titulo', 'titulo_opcion', 'asesor_nombre', 'asesor_iniciales', 'cliente_nombre',
                            'vehiculo_titulo', 'vehiculo_lote', 'vehiculo_vin', 'vence_el', 'modo_tc', 'asesor_telefono', 'asesor_cargo')
   order by d.o limit 1;
  if v_k is not null then perform public._plantilla_cuadricula_rechazar('variable_inexistente', v_k); end if;

  -- La primera lista de respaldo con menos de dos datos.
  select c ->> 'id' into v_k from jsonb_array_elements(v_celdas) with ordinality t (c, o)
   where c -> 'contenido' ->> 'tipo' = 'respaldo' and jsonb_array_length(c -> 'contenido' -> 'datos') < 2
   order by o limit 1;
  if v_k is not null then perform public._plantilla_cuadricula_rechazar('respaldo_vacio', 'celdas.' || v_k); end if;
end;
$$;

COMMENT ON FUNCTION public._plantilla_cuadricula_forma(jsonb, boolean) IS 'Interna: la forma 2 de la plantilla de la tarjeta (la cuadrícula, con sus textos con datos y la variante de cada logo) y las reglas de la grilla, espejo de entities/plantilla/forma-de-cuadricula.ts. docs/COTIZADOR.md › «Plantilla de tarjeta (PDF)».';

-- Cuántas ventanas de cámara y cuántas tarjetas (fórmulas del origen con su plantilla publicada o en borrador) usan una variante, hasta 101 cada una.
-- `plantillas_tarjeta` es de configuración (unas decenas de filas): la contención recorre la tabla, sin índice, y el `limit` es el tope de escala.
create or replace function public.logo_variante_usos(p_id text)
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
begin
  perform public.assert_permiso('empresa.ajustes.gestionar');
  return jsonb_build_object(
    'ventanas_de_camara', (
      select count(*) from (
        select 1 from public.preferencias_usuario p
         where p.clave = 'live.ventana' and p.valor ->> 'logo' = p_id
         limit 101) t),
    'tarjetas', (
      select count(*) from (
        select distinct p.formula_del_origen_id from public.plantillas_tarjeta p
         where p.estado in ('publicada', 'borrador')
           and p.definicion @> jsonb_build_object('celdas', jsonb_build_array(
                 jsonb_build_object('contenido', jsonb_build_object('tipo', 'logo', 'variante', p_id))))
         limit 101) t));
end;
$$;

CREATE OR REPLACE FUNCTION "public"."cotizacion_imagen_huella"("p_cotizacion" "uuid") RETURNS "text"
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
  v_c public.cotizaciones; v_yo uuid := (select auth.uid()); v_ve_cliente boolean; v_ve_vehiculo boolean;
begin
  perform public.assert_activo();
  -- Lo que no existe, está en la papelera o no se ve, lo mismo (puede_cotizacion: cotizaciones_pkey).
  select * into v_c from public.cotizaciones c where c.id = p_cotizacion and c.eliminado_en is null;
  if not found or not public.puede_cotizacion(p_cotizacion, 'cotizaciones.ver') then
    raise exception 'No tienes acceso a esta cotización.' using errcode = '42501';
  end if;
  -- El cliente y el vehículo entran sólo si quien pide los ve: la imagen los dibuja sólo entonces.
  v_ve_cliente := v_c.lead_id is not null and public.puede_lead(v_c.lead_id, 'leads.ver');
  v_ve_vehiculo := v_c.vehiculo_id is not null and public.puede_vehiculo(v_c.vehiculo_id, 'vehiculos.ver');
  return 'i-' || md5(jsonb_build_array(
    -- La cotización: guardar, el título y los retoques mueven `actualizado_en`; la versión y el origen dicen qué tarjeta se dibuja.
    extract(epoch from v_c.actualizado_en), v_c.formula_id, v_c.origen_id,
    -- La plantilla publicada de la fórmula del origen de esa versión (plantillas_publicada_unica), o ninguna: la tarjeta por omisión.
    (select jsonb_build_array(p.id, extract(epoch from p.actualizado_en))
       from public.plantillas_tarjeta p
      where p.formula_del_origen_id = (select f.formula_del_origen_id from public.formulas f where f.id = v_c.formula_id) and p.estado = 'publicada'),
    -- Esa versión de la fórmula (formulas_pkey).
    (select extract(epoch from f.actualizado_en) from public.formulas f where f.id = v_c.formula_id),
    -- El catálogo de colores (decenas de filas, entero): la clave y el hex de cada uno, lo que lee `cotizacion_tarjeta()`.
    (select md5(string_agg(t.clave || ':' || t.hex, ',' order by t.clave collate "C")) from public.tonos t),
    -- Los tipos de cambio (decenas de filas, enteros): el nombre, si está activo y la moneda, nunca el valor del día.
    (select md5(string_agg(jsonb_build_array(t.clave, t.nombre, t.activo, t.moneda_a)::text, ',' order by t.clave collate "C", t.id))
       from public.tipos_cambio t),
    -- El cliente (leads_pkey) y el vehículo (vehiculos_pkey), vivos y si quien pide los ve.
    v_ve_cliente,
    case when v_ve_cliente then (select l.nombre from public.leads l where l.id = v_c.lead_id and l.eliminado_en is null) end,
    v_ve_vehiculo,
    case when v_ve_vehiculo then (select jsonb_build_array(v.titulo, v.lote, v.vin) from public.vehiculos v
                                   where v.id = v_c.vehiculo_id and v.eliminado_en is null) end,
    -- Quien pide, el asesor de la tarjeta (perfiles_pkey): lo que lee `getAsesorQueMira()`.
    v_yo,
    (select jsonb_build_array(pe.nombre, pe.email, pe.whatsapp_web, pe.cargo_web, pe.avatar_ruta) from public.perfiles pe where pe.id = v_yo),
    -- Los ajustes de la empresa (ajustes_empresa_pkey, la fila única): el logo, el de fondo oscuro, la zona, el formato regional, la vigencia y el nombre.
    (select extract(epoch from e.actualizado_en) from public.ajustes_empresa e where e.id = 1),
    -- Las variantes del logo (≤ 12 filas, enteras): la de una celda de logo que se quitó o se reemplazó se dibuja distinto.
    (select md5(string_agg(l.id::text || ':' || l.ruta, ',' order by l.id)) from public.logos_empresa l)
  )::text);
end;
$$;


COMMENT ON FUNCTION public.cotizacion_imagen_huella(uuid) IS 'La huella de la imagen de la tarjeta de una cotización para quien la pide: i-md5 de lo que dibuja (la cotización, la plantilla publicada del origen, su versión de la fórmula, los colores y los tipos de cambio por contenido, el cliente y el vehículo vivos sólo si quien pide los ve, quien pide como asesor, los ajustes de la empresa y las variantes del logo). Todo por clave primaria o índice único, y tres catálogos de decenas de filas. Pide ver la cotización: 42501 igual para lo que no existe, está en la papelera o no se ve. La ETag de GET /cotizaciones/<id>/imagen la arma la app con esta huella, quien pide, la versión del dibujo y el ancho.';
