-- La ayuda de una celda en el Modo Live (docs/GLOSARIO.md › «Ayuda en el Live»): quien configura la hoja decide, en el diseño de la fórmula
-- (versionado y publicado con él), qué no se ve de la ayuda cuando la hoja se muestra en el Live. Un título, un texto o unos enlaces se ocultan
-- enteros (`oculto_en_live`); un bloque de tabla oculta columnas (`columnas_ocultas_en_live`), filas (`filas_ocultas_en_live`, cada una por sus
-- valores: una fila no tiene id estable) y lleva otro título (`titulo_en_live`). Sin esas claves, todo se ve.
--
-- 1) La forma del diseño (`_diseno_forma_item()`, al guardar el borrador y al publicar) acepta esas claves (marcas D111–D114, en el orden del Zod
--    de `entities/esquema-de-la-ayuda.ts`).
-- 2) La lectura de la hoja (`_cotizacion_hoja()`) manda en cada bloque de tabla su lugar en el diseño (`indice`) y las columnas que oculta en el
--    Live; nunca las filas ocultas. El servidor de la app arma la ayuda sin lo oculto cuando el Live está encendido.
-- 3) `cotizacion_tabla()` suma `p_nodo` y `p_bloque`: con ellos lee ese bloque de la ayuda de esa celda y devuelve la tabla sin sus filas ni sus
--    columnas ocultas en el Live y con su título del Live. Las filas ocultas se quitan antes del tope de 1.000.

CREATE OR REPLACE FUNCTION "public"."_diseno_forma_item"("p_i" "jsonb") RETURNS boolean
    LANGUAGE "plpgsql" STABLE
    SET "search_path" TO ''
    AS $_$
declare
  c_id constant text := '^[a-z][a-z0-9_]{0,40}$';
  v_tipo text;
  v_permitidas text[];
  v_a jsonb;
  v_es jsonb;
  v_e jsonb;
  v_b jsonb;
  v_bt text;
  v_cs jsonb;
  v_c jsonb;
  v_vistas jsonb;
  v_tablas int;
  v_num numeric;
  v_f float8;
  v_clave text;
  v_max int;
  v_os jsonb;
  v_fila jsonb;
begin
  if jsonb_typeof(p_i) is distinct from 'object' then /*D40*/ return false; end if;
  v_tipo := case when jsonb_typeof(p_i -> 'tipo') = 'string' then p_i ->> 'tipo' end;
  v_permitidas := case v_tipo
    when 'celda' then array['tipo', 'nodo', 'ancho', 'secundario', 'ayuda', 'nivel_ver', 'nivel_editar', 'alto', 'letra', 'enfasis', 'posicion']
    when 'atajos' then array['tipo', 'nodo', 'columna', 'filas', 'ancho', 'alto', 'letra', 'enfasis', 'posicion']
    when 'variante' then array['tipo', 'nodo', 'ancho', 'alto', 'letra', 'enfasis', 'posicion']
    when 'interruptor' then array['tipo', 'nodo', 'efecto', 'ancho', 'alto', 'letra', 'enfasis', 'posicion']
    when 'subtotal' then array['tipo', 'nodo', 'ancho', 'alto', 'letra', 'enfasis', 'posicion']
    when 'total' then array['tipo', 'ancho', 'alto', 'letra', 'enfasis', 'posicion']
  end;
  if v_permitidas is null then /*D41*/ return false; end if;
  -- Una clave que el tipo no lleva (también «__proto__», «clase» o «color») es un error, no se ignora.
  if (p_i - v_permitidas) <> '{}'::jsonb then /*D42*/ return false; end if;
  -- La tarjeta del total no nombra un nodo (el suyo es el de `tarjeta_total`): un `nodo` en ella ya cayó en D42.
  if v_tipo <> 'total' and (jsonb_typeof(p_i -> 'nodo') = 'string' and (p_i ->> 'nodo') ~ c_id) is not true then /*D43*/ return false; end if;

  if v_tipo = 'celda' then
    -- El ancho de una celda es obligatorio: uno con nombre de los diseños guardados (12, 6 y 4 columnas) o un número de columnas (abajo).
    if not (p_i ? 'ancho') then /*D70*/ return false; end if;
    if jsonb_typeof(p_i -> 'ancho') = 'string' and (p_i ->> 'ancho') not in ('completo', 'mitad', 'tercio') then
      /*D44*/ return false;
    end if;
    if p_i ? 'secundario'
       and (jsonb_typeof(p_i -> 'secundario') = 'string' and (p_i ->> 'secundario') in ('porcentaje', 'monto')) is not true then
      /*D45*/ return false;
    end if;
    if p_i ? 'nivel_ver' and (jsonb_typeof(p_i -> 'nivel_ver') = 'string' and (p_i ->> 'nivel_ver') ~ c_id) is not true then
      /*D46*/ return false;
    end if;
    if p_i ? 'nivel_editar' and (jsonb_typeof(p_i -> 'nivel_editar') = 'string' and (p_i ->> 'nivel_editar') ~ c_id) is not true then
      /*D47*/ return false;
    end if;
    -- La ayuda son sus bloques (docs/GLOSARIO.md › «Bloque de la ayuda»), o la de antes: la tabla que se abre o un texto (con hasta 5 enlaces, cada
    -- uno con su título y su URL), no las dos. Que la URL sea `https://`, que la tabla y sus columnas existan y que una columna llene una celda que
    -- acepta un valor son reglas de `_diseno_ayudas()`, no la forma.
    if p_i ? 'ayuda' then
      v_a := p_i -> 'ayuda';
      if jsonb_typeof(v_a) = 'array' then
        if jsonb_array_length(v_a) not between 1 and 8 then /*D86*/ return false; end if;
        v_tablas := 0;
        for j in 0 .. jsonb_array_length(v_a) - 1 loop
          v_b := v_a -> j;
          v_bt := case when jsonb_typeof(v_b) = 'object' and jsonb_typeof(v_b -> 'tipo') = 'string' then v_b ->> 'tipo' end;
          if v_bt is null or v_bt not in ('titulo', 'texto', 'enlaces', 'tabla') then /*D87*/ return false; end if;
          -- Un título, un texto o unos enlaces pueden ocultarse en el Modo Live: sólo `true` (mostrarlo quita la clave); una tabla no se oculta entera, se
          -- recortan sus columnas y sus filas (abajo).
          if v_b ? 'oculto_en_live' and (v_bt = 'tabla' or (v_b -> 'oculto_en_live') <> 'true'::jsonb) then /*D111*/ return false; end if;
          if v_bt = 'titulo' then
            if (v_b - array['tipo', 'texto', 'oculto_en_live']) <> '{}'::jsonb
               or (jsonb_typeof(v_b -> 'texto') = 'string' and char_length(v_b ->> 'texto') between 1 and 80) is not true then
              /*D88*/ return false;
            end if;
          elsif v_bt = 'texto' then
            if (v_b - array['tipo', 'texto', 'oculto_en_live']) <> '{}'::jsonb
               or (jsonb_typeof(v_b -> 'texto') = 'string' and char_length(v_b ->> 'texto') between 1 and 1000) is not true then
              /*D89*/ return false;
            end if;
          elsif v_bt = 'enlaces' then
            v_es := v_b -> 'enlaces';
            if (v_b - array['tipo', 'enlaces', 'oculto_en_live']) <> '{}'::jsonb or jsonb_typeof(v_es) is distinct from 'array' then /*D90*/ return false; end if;
            if jsonb_array_length(v_es) not between 1 and 5 then /*D90*/ return false; end if;
            for k in 0 .. jsonb_array_length(v_es) - 1 loop
              v_e := v_es -> k;
              if jsonb_typeof(v_e) is distinct from 'object' or (v_e - array['titulo', 'url']) <> '{}'::jsonb then /*D91*/ return false; end if;
              if (jsonb_typeof(v_e -> 'titulo') = 'string' and char_length(v_e ->> 'titulo') between 1 and 60) is not true then /*D92*/ return false; end if;
              if (jsonb_typeof(v_e -> 'url') = 'string' and char_length(v_e ->> 'url') between 1 and 2000) is not true then /*D93*/ return false; end if;
            end loop;
          else
            if (v_b - array['tipo', 'tabla', 'columnas', 'resaltar', 'columnas_ocultas_en_live', 'filas_ocultas_en_live', 'titulo_en_live']) <> '{}'::jsonb
               or (jsonb_typeof(v_b -> 'tabla') = 'string' and (v_b ->> 'tabla') ~ c_id) is not true then
              /*D94*/ return false;
            end if;
            if v_b ? 'columnas' then
              v_cs := v_b -> 'columnas';
              if jsonb_typeof(v_cs) is distinct from 'array' then /*D95*/ return false; end if;
              -- Hasta las columnas que admite una tabla de referencia (`MAXIMO_DE_COLUMNAS_EN_LA_AYUDA`), sin repetir ninguna.
              if jsonb_array_length(v_cs) not between 1 and 20 then /*D95*/ return false; end if;
              v_vistas := '{}'::jsonb;
              for k in 0 .. jsonb_array_length(v_cs) - 1 loop
                v_c := v_cs -> k;
                if jsonb_typeof(v_c) is distinct from 'object' then /*D96*/ return false; end if;
                if (v_c - array['columna', 'llena']) <> '{}'::jsonb
                   or (jsonb_typeof(v_c -> 'columna') = 'string' and (v_c ->> 'columna') ~ c_id) is not true
                   or (v_c ? 'llena' and (jsonb_typeof(v_c -> 'llena') = 'string' and (v_c ->> 'llena') ~ c_id) is not true) then
                  /*D96*/ return false;
                end if;
                if v_vistas ? (v_c ->> 'columna') then /*D97*/ return false; end if;
                v_vistas := v_vistas || jsonb_build_object(v_c ->> 'columna', true);
              end loop;
            end if;
            if v_b ? 'resaltar' and jsonb_typeof(v_b -> 'resaltar') is distinct from 'boolean' then /*D98*/ return false; end if;
            -- Lo que la tabla esconde en el Modo Live (docs/GLOSARIO.md › «Ayuda en el Live»): las claves de sus columnas, sin repetir (hasta las de una
            -- tabla de referencia); sus filas, cada una por sus valores (un objeto como `valores` de una fila: hasta 20 claves, cada valor un texto de
            -- hasta 200 caracteres, un número o un booleano; hasta 500 por bloque), y su título.
            if v_b ? 'columnas_ocultas_en_live' then
              v_cs := v_b -> 'columnas_ocultas_en_live';
              if jsonb_typeof(v_cs) is distinct from 'array' then /*D112*/ return false; end if;
              if jsonb_array_length(v_cs) not between 1 and 20 then /*D112*/ return false; end if;
              v_vistas := '{}'::jsonb;
              for k in 0 .. jsonb_array_length(v_cs) - 1 loop
                if (jsonb_typeof(v_cs -> k) = 'string' and (v_cs ->> k) ~ c_id) is not true or v_vistas ? (v_cs ->> k) then /*D112*/ return false; end if;
                v_vistas := v_vistas || jsonb_build_object(v_cs ->> k, true);
              end loop;
            end if;
            if v_b ? 'filas_ocultas_en_live' then
              v_os := v_b -> 'filas_ocultas_en_live';
              if jsonb_typeof(v_os) is distinct from 'array' then /*D113*/ return false; end if;
              if jsonb_array_length(v_os) not between 1 and 500 then /*D113*/ return false; end if;
              for k in 0 .. jsonb_array_length(v_os) - 1 loop
                v_fila := v_os -> k;
                if jsonb_typeof(v_fila) is distinct from 'object' then /*D113*/ return false; end if;
                if cardinality(array(select jsonb_object_keys(v_fila))) > 20
                   or exists (select 1 from jsonb_each(v_fila) e
                               where e.key !~ c_id
                                  or (jsonb_typeof(e.value) in ('number', 'boolean')
                                      or (jsonb_typeof(e.value) = 'string' and char_length(e.value #>> '{}') <= 200)) is not true) then
                  /*D113*/ return false;
                end if;
              end loop;
            end if;
            if v_b ? 'titulo_en_live'
               and (jsonb_typeof(v_b -> 'titulo_en_live') = 'string' and char_length(v_b ->> 'titulo_en_live') between 1 and 80) is not true then
              /*D114*/ return false;
            end if;
            v_tablas := v_tablas + 1;
          end if;
        end loop;
        -- Hasta 3 tablas en una ayuda (`MAXIMO_DE_TABLAS_EN_LA_AYUDA`): cada una se lee al abrirla.
        if v_tablas > 3 then /*D99*/ return false; end if;
      elsif jsonb_typeof(v_a) is distinct from 'object' then /*D48*/ return false;
      elsif v_a ? 'tabla' then
        if (v_a - 'tabla') <> '{}'::jsonb then /*D49*/ return false; end if;
        if (jsonb_typeof(v_a -> 'tabla') = 'string' and (v_a ->> 'tabla') ~ c_id) is not true then /*D50*/ return false; end if;
      elsif v_a ? 'texto' then
        if (v_a - array['texto', 'enlaces']) <> '{}'::jsonb then /*D51*/ return false; end if;
        if (jsonb_typeof(v_a -> 'texto') = 'string' and char_length(v_a ->> 'texto') between 1 and 300) is not true then
          /*D52*/ return false;
        end if;
        if v_a ? 'enlaces' then
          v_es := v_a -> 'enlaces';
          if jsonb_typeof(v_es) is distinct from 'array' then /*D81*/ return false; end if;
          if jsonb_array_length(v_es) not between 1 and 5 then /*D82*/ return false; end if;
          for j in 0 .. jsonb_array_length(v_es) - 1 loop
            v_e := v_es -> j;
            if jsonb_typeof(v_e) is distinct from 'object' or (v_e - array['titulo', 'url']) <> '{}'::jsonb then /*D83*/ return false; end if;
            if (jsonb_typeof(v_e -> 'titulo') = 'string' and char_length(v_e ->> 'titulo') between 1 and 60) is not true then /*D84*/ return false; end if;
            if (jsonb_typeof(v_e -> 'url') = 'string' and char_length(v_e ->> 'url') between 1 and 2000) is not true then /*D85*/ return false; end if;
          end loop;
        end if;
      else
        /*D53*/ return false;
      end if;
    end if;
  elsif v_tipo = 'atajos' then
    if (jsonb_typeof(p_i -> 'columna') = 'string' and (p_i ->> 'columna') ~ c_id) is not true then /*D54*/ return false; end if;
    -- `z.int().min(1).max(12)` sobre el número como lo lee JS: 1.0 y 0.99999999999999999 valen 1; lo que JS redondea a 0, no. Lo que JS
    -- lee como 0 lo corta D56 y lo de 13 o más, D57; queda lo que no es entero, lo negativo y lo que el doble redondea a 13.
    if jsonb_typeof(p_i -> 'filas') is distinct from 'number' then /*D55*/ return false; end if;
    v_num := (p_i -> 'filas')::numeric;
    if abs(v_num) < 1e-300 then
      /*D56*/ return false;
    elsif abs(v_num) >= 13 then
      /*D57*/ return false;
    else
      v_f := v_num::float8;
      if v_f <> trunc(v_f) or v_f < 1 or v_f > 12 then /*D58*/ return false; end if;
    end if;
  elsif v_tipo = 'interruptor' then
    if (jsonb_typeof(p_i -> 'efecto') = 'string' and (p_i ->> 'efecto') in ('habilita', 'muestra')) is not true then
      /*D59*/ return false;
    end if;
  end if;

  -- El aspecto, en todo tipo: columnas y filas de la rejilla de su sección como enteros de JS (la plantilla de D55–D58; el ancho con nombre
  -- de una celda ya pasó arriba), la letra y el énfasis.
  foreach v_clave in array array['ancho', 'alto'] loop
    continue when not (p_i ? v_clave) or (v_clave = 'ancho' and v_tipo = 'celda' and jsonb_typeof(p_i -> 'ancho') = 'string');
    v_max := case v_clave when 'ancho' then 12 else 4 end;
    if jsonb_typeof(p_i -> v_clave) is distinct from 'number' then /*D71*/ return false; end if;
    v_num := (p_i -> v_clave)::numeric;
    if abs(v_num) < 1e-300 then
      /*D72*/ return false;
    elsif abs(v_num) >= v_max + 1 then
      /*D73*/ return false;
    else
      v_f := v_num::float8;
      if v_f <> trunc(v_f) or v_f < 1 or v_f > v_max then /*D74*/ return false; end if;
    end if;
  end loop;
  -- La posición en la rejilla de su sección, en todo tipo: un objeto estricto con la columna (1 a 12) y la fila (1 a 200), enteros como los lee JS.
  if jsonb_typeof(p_i -> 'posicion') is distinct from 'object' then /*D106*/ return false; end if;
  if ((p_i -> 'posicion') - array['columna', 'fila']) <> '{}'::jsonb then /*D107*/ return false; end if;
  foreach v_clave in array array['columna', 'fila'] loop
    v_max := case v_clave when 'columna' then 12 else 200 end;
    v_f := null;
    if jsonb_typeof(p_i -> 'posicion' -> v_clave) = 'number' then
      v_num := (p_i -> 'posicion' -> v_clave)::numeric;
      v_f := case when abs(v_num) >= 1e-300 and abs(v_num) < v_max + 1 then v_num::float8 end;
    end if;
    if v_f is null or v_f <> trunc(v_f) or v_f < 1 or v_f > v_max then
      if v_clave = 'columna' then /*D108*/ return false; else /*D109*/ return false; end if;
    end if;
  end loop;
  if p_i ? 'letra' and (jsonb_typeof(p_i -> 'letra') = 'string' and (p_i ->> 'letra') in ('chica', 'normal', 'grande')) is not true then
    /*D75*/ return false;
  end if;
  if p_i ? 'enfasis' and (jsonb_typeof(p_i -> 'enfasis') = 'string' and (p_i ->> 'enfasis') in ('normal', 'fuerte')) is not true then
    /*D76*/ return false;
  end if;
  return true;
end;
$_$;


CREATE OR REPLACE FUNCTION "public"."_cotizacion_hoja"("p_formula" "uuid", "p_origen" "uuid", "p_edita" boolean DEFAULT true) RETURNS "jsonb"
    LANGUAGE "plpgsql" STABLE SECURITY DEFINER
    SET "search_path" TO ''
    AS $$
declare
  fo public.formulas;
  v_cfg boolean; v_tc boolean; v_arr text[]; v_editables jsonb; v_ctx jsonb; v_ok jsonb;
  v_nodos jsonb; v_grupos jsonb; v_niveles jsonb; v_visib jsonb; v_lee jsonb; v_vivas jsonb; v_opcion text; v_opcion_ok boolean;
  v_secciones jsonb; v_claves text[]; v_tarjeta jsonb; v_tonos jsonb; v_moneda_bs text; v_datos jsonb; v_cab jsonb;
  v_par_nodo text; v_en_par text[] := '{}'::text[]; v_par jsonb;
  v_exclusivos text[]; v_total jsonb; v_casa jsonb; v_diseno jsonb;
begin
  select * into fo from public.formulas x where x.id = p_formula;
  -- El diseño en la rejilla: uno de flujo se convierte al leerlo (`_diseno_en_rejilla()`).
  v_diseno := public._diseno_en_rejilla(fo.diseno);
  v_cfg := public.tiene_permiso('cotizaciones.configurar', p_origen);
  v_tc := public.tiene_permiso('empresa.tipos_cambio.gestionar');
  select coalesce(array_agg(n.nodo), '{}'), coalesce(jsonb_object_agg(n.nodo, true) filter (where n.editar), '{}'::jsonb) into v_arr, v_editables from public._nodos_visibles(p_formula) n;
  v_ctx := public._cotizacion_contexto(v_arr, fo.definicion, fo.visibilidad);
  v_ok := v_ctx -> 'ok';
  v_exclusivos := public._motor_pcts_exclusivos(fo.definicion -> 'nodos');
  -- Copias en memoria de lo que se busca por nodo (un jsonb que viene de la tabla se vuelve a leer entero en cada operador).
  v_nodos := coalesce((select jsonb_object_agg(n ->> 'id', n) from jsonb_array_elements(coalesce(fo.definicion -> 'nodos', '[]'::jsonb)) n), '{}'::jsonb);
  -- La moneda en que se escribe el total en Bs: la `moneda_a` del tipo de cambio ACTIVO que nombra el `total_en` de esta versión (una fila: tipos_cambio_clave_key).
  -- Nula sin `total_en` o sin ese tipo de cambio; no dice si `totales.bs` tiene valor (el Bs sale del tipo de cambio de cada bucket).
  select t.moneda_a::text into v_moneda_bs from public.tipos_cambio t
   where t.activo and t.clave = ((v_nodos -> (fo.definicion ->> 'total_en')) ->> 'clave');
  v_grupos := coalesce((select jsonb_object_agg(g ->> 'id', g ->> 'tono') from jsonb_array_elements(coalesce(fo.definicion -> 'grupos', '[]'::jsonb)) g where (g ->> 'tono') is not null), '{}'::jsonb);
  v_niveles := coalesce((select jsonb_object_agg(l.clave, l.nombre) from public.cotizaciones_niveles l), '{}'::jsonb);
  v_visib := coalesce((select jsonb_object_agg(e.key, e.value) from jsonb_each(coalesce(fo.visibilidad, '{}'::jsonb)) e), '{}'::jsonb);
  -- Quien no puede guardar esa cotización (4.15-2, `p_edita` falso): ninguna celda se edita y el motivo no es un nivel (`no_se_edita`, o `se_calcula`/`del_vehiculo`).
  if p_edita is not true then
    v_editables := '{}'::jsonb;
    v_visib := '{}'::jsonb;
  end if;
  -- Las tablas que lee algún nodo que quien llama ve (la regla de `cotizacion_tabla()`) y las que existen vivas para este origen, con el id de la viva (la del
  -- origen antes que la compartida de la misma clave, como `cotizacion_tabla()`; tablas_referencia_origen_id_clave_key).
  v_lee := coalesce((select jsonb_object_agg(t.nombre, true)
                       from (select distinct n ->> 'tabla' as nombre from jsonb_array_elements(coalesce(fo.definicion -> 'nodos', '[]'::jsonb)) n
                              where (n ->> 'tabla') is not null and n ->> 'id' = any (v_arr)) t), '{}'::jsonb);
  v_vivas := coalesce((select jsonb_object_agg(t.clave, t.id)
                         from (select distinct on (r.clave) r.clave, r.id from public.tablas_referencia r
                                where r.activa and (r.origen_id = p_origen or r.origen_id is null)
                                order by r.clave, r.origen_id nulls last) t), '{}'::jsonb);
  -- El dato del vehículo de cada nodo `tabla` (4.14-2c2), armado una vez; viaja sólo en la celda de un nodo que se ve.
  v_datos := public._hoja_datos_del_vehiculo(v_nodos, p_origen, fo.params -> 'tablas', v_vivas);
  -- «Tu vehículo» de la ayuda en bloques (`resaltar`): por cada tabla, cómo casa una fila con esta hoja, del `match` del primer nodo `tabla` que se ve y la lee
  -- (en el orden de la definición). Cada entrada nombra un nodo que se ve o un dato del vehículo (la regla de `_hoja_datos_del_vehiculo()`); un nodo
  -- `campo_vehiculo` casa por su dato, que no es de ningún nivel. Si alguna entrada no se resuelve, la tabla no casa: con una parte del `match` se marcaría
  -- una fila que no es la del vehículo.
  v_casa := coalesce((
    select jsonb_object_agg(t.tabla, p.casa)
      from (select distinct on (n.value ->> 'tabla') n.value ->> 'tabla' as tabla, n.value -> 'match' as m
              from jsonb_array_elements(coalesce(fo.definicion -> 'nodos', '[]'::jsonb)) with ordinality n (value, ord)
             where n.value ->> 'tipo' = 'tabla' and n.value ->> 'id' = any (v_arr) and jsonb_typeof(n.value -> 'match') = 'object'
             order by n.value ->> 'tabla', n.ord) t
     cross join lateral (
       select jsonb_agg(case when x.campo is null then jsonb_build_object('columna', x.columna, 'nodo', x.nodo)
                             else jsonb_build_object('columna', x.columna, 'campo', x.campo) end order by x.columna collate "C") as casa,
              bool_and(case when x.campo is null then x.nodo = any (v_arr)
                            else x.campo in ('anio', 'marca', 'modelo', 'kilometraje', 'precio')
                                 or exists (select 1 from public.origenes_campos oc where oc.origen_id = p_origen and oc.clave = x.campo and oc.activo) end) as ok
         from jsonb_each_text(t.m) e
        cross join lateral (select e.key as columna, e.value as nodo,
                                   case when not v_nodos ? e.value then e.value
                                        when v_nodos -> e.value ->> 'tipo' = 'campo_vehiculo' then v_nodos -> e.value ->> 'campo' end as campo) x) p
     where p.ok and p.casa is not null), '{}'::jsonb);
  select n ->> 'id' into v_opcion from jsonb_array_elements(coalesce(fo.definicion -> 'nodos', '[]'::jsonb)) n where n ->> 'tipo' = 'opcion' limit 1;
  v_opcion_ok := v_opcion is not null and v_ok ? v_opcion;
  -- La variante en par (glosario: «Variante en par»): viaja a todo el que abre la hoja, aunque su nivel esconda el nodo (las etiquetas de sus dos opciones
  -- son configuración, no dinero), con los nodos que cambian según la opción; su ítem `variante` no se dibuja (la opción no la elige la persona).
  v_par_nodo := public._variante_en_par(fo.definicion);
  if v_par_nodo is not null then
    v_en_par := public._nodos_en_par(fo.definicion);
    v_par := jsonb_build_object('nodo', v_par_nodo, 'etiqueta', v_nodos -> v_par_nodo ->> 'etiqueta',
               'opciones', (select jsonb_agg(jsonb_build_object('clave', x.o ->> 'clave', 'etiqueta', x.o ->> 'etiqueta') order by x.k)
                              from jsonb_array_elements(v_nodos -> v_par_nodo -> 'opciones') with ordinality x (o, k)));
  end if;

  -- La tarjeta del total como pieza (glosario: «Tarjeta del total»): su nodo es el de `tarjeta_total` y viaja a todo el que abre, como la tarjeta (el
  -- total lo ven todos); con una variante en par no viaja (el par dibuja un total por opción).
  if v_par_nodo is null and v_nodos ? (v_diseno -> 'tarjeta_total' ->> 'nodo') then
    v_total := jsonb_build_object('tipo', 'total', 'nodo', v_diseno -> 'tarjeta_total' ->> 'nodo',
                                  'etiqueta', v_nodos -> (v_diseno -> 'tarjeta_total' ->> 'nodo') ->> 'etiqueta',
                                  'formato', coalesce(v_nodos -> (v_diseno -> 'tarjeta_total' ->> 'nodo') ->> 'formato', 'usd'))
               || public._hoja_decimales(v_nodos -> (v_diseno -> 'tarjeta_total' ->> 'nodo'));
  end if;

  -- El aspecto y la posición de cada ítem y de cada sección se copian del diseño ya leído (con `->`: un número de columnas sigue siendo un
  -- número); sin ellos, la clave no viaja. Los niveles de una sección (`nivel_*`) nunca viajan.
  with it as (
    select s.ord as so, i.ord as io, s.value - 'items' as cab, i.value as item, i.value ->> 'tipo' as t, i.value ->> 'nodo' as nid
      from jsonb_array_elements(v_diseno -> 'secciones') with ordinality s (value, ord)
     cross join lateral jsonb_array_elements(s.value -> 'items') with ordinality i (value, ord)
  ), vis as (
    -- Sólo viaja lo que su nodo (y, en un par, su porcentaje) permite; la tarjeta del total, si hay `v_total`.
    select it.*, v_nodos -> it.nid as n,
           jsonb_strip_nulls(jsonb_build_object('ancho', it.item -> 'ancho', 'alto', it.item -> 'alto', 'letra', it.item -> 'letra',
                                                'enfasis', it.item -> 'enfasis', 'posicion', it.item -> 'posicion')) as asp
      from it
     where (v_ok ? it.nid and v_nodos ? it.nid
            and not (it.t = 'variante' and v_par_nodo is not null)
            and (it.t <> 'celda' or not (it.item ? 'secundario') or v_ok ? (v_nodos -> it.nid ->> 'pct')))
        or (it.t = 'total' and v_total is not null)
  ), obj as (
    select vis.so, vis.io, vis.cab,
           case when vis.t in ('celda', 'subtotal') then v_grupos ->> (vis.n ->> 'grupo') end as tono,
           case vis.t
             when 'celda' then jsonb_strip_nulls(jsonb_build_object(
                 'tipo', 'celda', 'nodo', vis.nid, 'etiqueta', vis.n ->> 'etiqueta', 'tipo_nodo', vis.n ->> 'tipo',
                 'formato', coalesce(vis.n ->> 'formato', 'usd'), 'decimales', vis.n -> 'decimales',
                 'tono', v_grupos ->> (vis.n ->> 'grupo'),
                 -- La ayuda leída como bloques (la de antes también), nula si no queda ninguno. Título, texto y enlaces tal cual; una tabla, si existe
                 -- (congelada en la versión o viva) y quien llama puede leerla: configura, algún nodo que ve la lee o el bloque nombra sus columnas (las suma
                 -- `cotizacion_tabla()`). Una columna que llena un nodo que no se ve no llena nada; `casa`, sólo con `resaltar`; el id de la viva, sólo a quien
                 -- configura. Cada tabla lleva su lugar en la lista del diseño (`indice`, contado antes de quitar las que no se leen: con él la hoja del
                 -- Live pide a `cotizacion_tabla()` ese bloque) y las columnas que oculta en el Live; nunca sus filas ocultas, que recorta la base al leer
                 -- la tabla. Lo oculto de un título, un texto o unos enlaces (`oculto_en_live`) viaja con el bloque: el servidor de la app lo quita con el Live.
                 'ayuda', (select jsonb_agg(case when b.value ->> 'tipo' = 'tabla' then
                                                   jsonb_build_object('tipo', 'tabla', 'tabla', b.value ->> 'tabla', 'indice', b.ord - 1)
                                                   || case when jsonb_typeof(b.value -> 'columnas_ocultas_en_live') = 'array'
                                                             then jsonb_build_object('columnas_ocultas_en_live', b.value -> 'columnas_ocultas_en_live') else '{}'::jsonb end
                                                   || case when jsonb_typeof(b.value -> 'columnas') = 'array' then jsonb_build_object('columnas',
                                                        (select jsonb_agg(jsonb_build_object('columna', c.value ->> 'columna',
                                                                                             'llena', case when (c.value ->> 'llena') = any (v_arr) then c.value ->> 'llena' end)
                                                                          order by c.ord)
                                                           from jsonb_array_elements(b.value -> 'columnas') with ordinality c (value, ord))) else '{}'::jsonb end
                                                   || case when (b.value -> 'resaltar') = 'true'::jsonb
                                                             then jsonb_build_object('resaltar', true, 'casa', v_casa -> (b.value ->> 'tabla')) else '{}'::jsonb end
                                                   || case when v_cfg then jsonb_build_object('id', v_vivas -> (b.value ->> 'tabla')) else '{}'::jsonb end
                                                 else b.value end order by b.ord)
                             from jsonb_array_elements(public._diseno_bloques_de_la_ayuda(vis.item -> 'ayuda')) with ordinality b (value, ord)
                            where b.value ->> 'tipo' <> 'tabla'
                               or (((jsonb_typeof(fo.params -> 'tablas') = 'object' and (fo.params -> 'tablas') ? (b.value ->> 'tabla'))
                                    or v_vivas ? (b.value ->> 'tabla'))
                                   and (v_cfg or v_lee ? (b.value ->> 'tabla') or jsonb_typeof(b.value -> 'columnas') = 'array'))),
                 'dato_del_vehiculo', v_datos -> vis.nid,
                 'en_par', case when vis.nid = any (v_en_par) then true end,
                 'solo_en', case when v_opcion_ok then vis.n -> 'solo_en' end,
                 'condicion', case when v_ok ? (vis.n ->> 'condicion') then vis.n ->> 'condicion' end,
                 'requerido_si', case when v_ok ? (vis.n ->> 'requerido_si') then vis.n ->> 'requerido_si' end,
                 'secundario', case when vis.item ? 'secundario' then
                     jsonb_build_object('nodo', vis.n ->> 'pct', 'como', vis.item ->> 'secundario', 'tipo_nodo', v_nodos -> (vis.n ->> 'pct') ->> 'tipo',
                                        'formato', coalesce(v_nodos -> (vis.n ->> 'pct') ->> 'formato', 'usd'),
                                        'decimales', v_nodos -> (vis.n ->> 'pct') -> 'decimales',
                                        -- Con el monto escrito, el pct lo calcula el par (`sobrescribible`, o por la hoja con su pct exclusivo): no es lo tipeado.
                                        'sigue_al_monto', case when (vis.n -> 'sobrescribible') = 'true'::jsonb
                                                                 or ((vis.n ->> 'salida') is distinct from 'total' and (vis.n ->> 'pct') = any (v_exclusivos))
                                                               then true end)
                     || public._hoja_estado(v_nodos -> (vis.n ->> 'pct'), true, v_editables ? (vis.n ->> 'pct'),
                                            v_visib -> (vis.n ->> 'pct') ->> 'editar', v_niveles ->> (v_visib -> (vis.n ->> 'pct') ->> 'editar'), v_cfg, v_tc) end))
               || public._hoja_estado(vis.n, true, v_editables ? vis.nid, v_visib -> vis.nid ->> 'editar', v_niveles ->> (v_visib -> vis.nid ->> 'editar'), v_cfg, v_tc)
               || vis.asp
             when 'atajos' then jsonb_build_object('tipo', 'atajos', 'nodo', vis.nid,
                 'chips', public._hoja_chips(p_origen, fo.params, vis.n, vis.item ->> 'columna', ((vis.item -> 'filas')::numeric)::int))
               || vis.asp
             when 'variante' then jsonb_strip_nulls(jsonb_build_object(
                 'tipo', 'variante', 'nodo', vis.nid, 'etiqueta', vis.n ->> 'etiqueta',
                 'opciones', coalesce((select jsonb_agg(jsonb_build_object('clave', o ->> 'clave', 'etiqueta', o ->> 'etiqueta', 'titulo', o ->> 'titulo'))
                                         from jsonb_array_elements(vis.n -> 'opciones') o), '[]'::jsonb),
                 'por_defecto', vis.n ->> 'por_defecto'))
               || public._hoja_estado(vis.n, false, v_editables ? vis.nid, v_visib -> vis.nid ->> 'editar', v_niveles ->> (v_visib -> vis.nid ->> 'editar'), v_cfg, v_tc)
               || vis.asp
             when 'interruptor' then jsonb_strip_nulls(jsonb_build_object(
                 'tipo', 'interruptor', 'nodo', vis.nid, 'etiqueta', vis.n ->> 'etiqueta', 'efecto', vis.item ->> 'efecto',
                 'solo_en', case when v_opcion_ok then vis.n -> 'solo_en' end))
               || public._hoja_estado(vis.n, false, v_editables ? vis.nid, v_visib -> vis.nid ->> 'editar', v_niveles ->> (v_visib -> vis.nid ->> 'editar'), v_cfg, v_tc)
               || vis.asp
             when 'subtotal' then jsonb_strip_nulls(jsonb_build_object(
                 'tipo', 'subtotal', 'nodo', vis.nid, 'etiqueta', vis.n ->> 'etiqueta', 'formato', coalesce(vis.n ->> 'formato', 'usd'),
                 'decimales', vis.n -> 'decimales',
                 'tono', v_grupos ->> (vis.n ->> 'grupo'), 'en_par', case when vis.nid = any (v_en_par) then true end))
               || vis.asp
             when 'total' then v_total || vis.asp
           end as o
      from vis
  ), secs as (
    select o.so, jsonb_strip_nulls(jsonb_build_object(
                   'id', o.cab ->> 'id', 'titulo', o.cab ->> 'titulo', 'presentacion', o.cab ->> 'presentacion',
                   'ancho', o.cab -> 'ancho', 'alto', o.cab -> 'alto', 'relleno', o.cab -> 'relleno', 'separacion', o.cab -> 'separacion',
                   'densidad', o.cab -> 'densidad', 'letra', o.cab -> 'letra', 'enfasis', o.cab -> 'enfasis', 'tono', o.cab -> 'tono',
                   'alineacion', o.cab -> 'alineacion', 'posicion', o.cab -> 'posicion'))
                 || jsonb_build_object('items', jsonb_agg(o.o order by o.io)) as sec
      from obj o
     where o.o is not null
     group by o.so, o.cab
  )
  -- Los tonos que la hoja pinta: los de los grupos de sus celdas y franjas, los de las secciones que dibuja y el de la cabecera.
  select coalesce((select jsonb_agg(s.sec order by s.so) from secs s), '[]'::jsonb),
         coalesce((select array_agg(distinct x.tono) from (select o.tono from obj o where o.tono is not null
                                                           union all
                                                           select s.sec ->> 'tono' from secs s where s.sec ? 'tono') x), '{}'::text[])
    into v_secciones, v_claves;
  v_cab := v_diseno -> 'cabecera';
  if jsonb_typeof(v_cab -> 'tono') = 'string' then
    v_claves := v_claves || (v_cab ->> 'tono');
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('clave', t.clave,
                                               'claro', jsonb_build_object('fondo', t.claro_fondo, 'borde', t.claro_borde, 'tinta', t.claro_tinta),
                                               'oscuro', jsonb_build_object('fondo', t.oscuro_fondo, 'borde', t.oscuro_borde, 'tinta', t.oscuro_tinta)) order by t.clave), '[]'::jsonb)
    into v_tonos from public.tonos t where t.clave = any (v_claves);

  v_tarjeta := jsonb_build_object('nodo', v_diseno -> 'tarjeta_total' ->> 'nodo',
                                  'etiqueta', v_nodos -> (v_diseno -> 'tarjeta_total' ->> 'nodo') ->> 'etiqueta',
                                  'formato', coalesce(v_nodos -> (v_diseno -> 'tarjeta_total' ->> 'nodo') ->> 'formato', 'usd'),
                                  'secundarios', coalesce((select jsonb_agg(jsonb_build_object('nodo', x.s, 'etiqueta', v_nodos -> x.s ->> 'etiqueta',
                                                                                              'formato', coalesce(v_nodos -> x.s ->> 'formato', 'usd'))
                                                                            || public._hoja_decimales(v_nodos -> x.s) order by x.o)
                                                             from jsonb_array_elements_text(coalesce(v_diseno -> 'tarjeta_total' -> 'secundarios', '[]'::jsonb)) with ordinality x (s, o)
                                                            where v_ok ? x.s), '[]'::jsonb))
               || public._hoja_decimales(v_nodos -> (v_diseno -> 'tarjeta_total' ->> 'nodo'));

  -- La cabecera: los modos (clave y nombre), «Ver total», su moneda, si quien mira tiene el ⚙ de la cabecera (`ajustes`: configura el origen y hay al
  -- menos un modo), su aspecto y lo que trae por defecto (sólo las claves que el diseño trae).
  return jsonb_build_object(
    'formula', jsonb_build_object('id', fo.id, 'version', fo.version),
    'cabecera', jsonb_build_object(
      'modos', coalesce((select jsonb_agg(jsonb_build_object('clave', m ->> 'clave', 'nombre', m ->> 'nombre'))
                           from jsonb_array_elements(coalesce(v_cab -> 'modos', '[]'::jsonb)) m), '[]'::jsonb),
      'ver_total_bs', coalesce((v_cab ->> 'ver_total_bs')::boolean, false),
      'moneda_bs', v_moneda_bs,
      'ajustes', coalesce(v_cfg, false) and jsonb_array_length(coalesce(v_cab -> 'modos', '[]'::jsonb)) > 0)
      || jsonb_strip_nulls(jsonb_build_object('tono', v_cab -> 'tono', 'relleno', v_cab -> 'relleno', 'letra', v_cab -> 'letra',
                                              'enfasis', v_cab -> 'enfasis', 'modo_por_defecto', v_cab -> 'modo_por_defecto',
                                              'ver_total_bs_por_defecto', v_cab -> 'ver_total_bs_por_defecto',
                                              'modos_visibles', v_cab -> 'modos_visibles')),
    'secciones', v_secciones,
    'tarjeta_total', v_tarjeta,
    'tonos', v_tonos,
    'par', v_par)
    -- La fila del bloque «Avanzado» en la rejilla de las secciones, si el diseño tiene avanzadas.
    || case when v_diseno ? 'avanzado' then jsonb_build_object('avanzado', v_diseno -> 'avanzado') else '{}'::jsonb end;
end
$$;

COMMENT ON FUNCTION "public"."_cotizacion_hoja"("p_formula" "uuid", "p_origen" "uuid", "p_edita" boolean) IS 'El diseño de una versión de la fórmula recortado al nivel de quien llama: ítems cuyo nodo se ve, con su candado y su motivo, la ayuda como bloques (título, texto con su negrita, enlaces y tablas; la de antes también: _diseno_bloques_de_la_ayuda), cada tabla con sus columnas (llena, sólo hacia un nodo que se ve), resaltar con casa (cómo casa una fila con la hoja: el match del primer nodo tabla que se ve, sólo con nodos que se ven y datos del vehículo; un campo_vehiculo, por su dato) y el id de la viva a quien configura; cada tabla con su indice (su lugar en la lista del diseño) y las columnas que oculta en el Live (columnas_ocultas_en_live), nunca sus filas ocultas (filas_ocultas_en_live) ni su título del Live, que aplica cotizacion_tabla(p_nodo, p_bloque); un título, un texto o unos enlaces con su oculto_en_live; el dato del vehículo de una celda de tabla (dato_del_vehiculo), atajos, modos (clave y nombre), la moneda del total en Bs (moneda_bs), si quien llama tiene el ⚙ de la cabecera (ajustes), tarjeta y tonos (los de los grupos de sus celdas, de las secciones que dibuja y de la cabecera). El secundario de un par dice si su pct sigue al monto escrito (sigue_al_monto). Con una variante en par, par (nodo, etiqueta y las dos opciones con su clave y etiqueta, para todo el que abre) y en_par en cada celda y subtotal que cambia según la opción (_nodos_en_par); el ítem de la variante no viaja. Copia el aspecto (ancho, alto, letra y énfasis de cada ítem; ancho, alto, relleno, separación, densidad, letra, énfasis, tono y alineación de cada sección; tono, relleno, letra y énfasis de la cabecera) y lo que la cabecera trae por defecto (modo_por_defecto, ver_total_bs_por_defecto, modos_visibles) sólo si el diseño lo trae; nunca los niveles. Con p_edita falso (quien no puede guardar esa cotización) nada es editable y el motivo no es un nivel. De nadie; la llaman cotizacion_hoja y cotizacion_hoja_guardada. docs/COTIZADOR.md › «La lectura que abre la hoja (4.13-1)».';


-- 3) Los parámetros nuevos van al final y con default: las llamadas de antes siguen valiendo, y sin `drop` quedarían dos sobrecargas.
drop function public.cotizacion_tabla(text, uuid, uuid, text);

create function public.cotizacion_tabla(p_tabla text, p_cotizacion uuid default null, p_origen uuid default null, p_abierta text default null,
                                        p_nodo text default null, p_bloque integer default null) returns jsonb
    language plpgsql stable security definer
    set search_path = ''
    as $$
declare
  v_formula uuid; v_origen uuid; v_def jsonb; v_par jsonb; v_diseno jsonb; v_cfg boolean; v_visibles text[]; v_vis jsonb;
  v_tabla public.tablas_referencia; v_congelada jsonb; v_permitidas jsonb; v_filas jsonb; v_cols jsonb; v_hay boolean := false; v_nodos jsonb;
  v_bloque jsonb; v_ocultas jsonb := '[]'::jsonb; v_cols_ocultas text[] := '{}'::text[];
begin
  -- El bloque de la ayuda va entero: el nodo de la celda y el lugar del bloque, o ninguno de los dos.
  if (p_nodo is null) <> (p_bloque is null) then
    raise exception 'El nodo y el bloque de la ayuda van juntos.' using errcode = '22023';
  end if;

  -- La versión (la de la cotización, la de la hoja abierta o la publicada) y la puerta. Sin publicada, el origen sigue siendo el pedido (no se cae a la compartida).
  v_formula := public._cotizacion_tabla_version(p_cotizacion, p_origen, p_abierta);
  v_origen := coalesce(p_origen, (select c.origen_id from public.cotizaciones c where c.id = p_cotizacion));
  select f.definicion, f.params, f.diseno into v_def, v_par, v_diseno from public.formulas f where f.id = v_formula;
  v_nodos := coalesce(v_def -> 'nodos', '[]'::jsonb);
  v_cfg := public.tiene_permiso('cotizaciones.configurar', v_origen);

  -- Las columnas que leen los nodos que quien llama ve (sin configurar) y las que muestra la ayuda en bloques de una celda que ve. Si ninguno la lee, la
  -- tabla es como si no existiera.
  if not v_cfg then
    v_visibles := coalesce(array(select n.nodo from public._nodos_visibles(v_formula) n), '{}');
    v_vis := coalesce((select jsonb_object_agg(x, true) from unnest(v_visibles) x), '{}'::jsonb);
    select jsonb_object_agg(c, true) into v_permitidas from (
      select jsonb_object_keys(case when jsonb_typeof(n -> 'match') = 'object' then n -> 'match' else '{}'::jsonb end) as c
        from jsonb_array_elements(v_nodos) n where n ->> 'tipo' = 'tabla' and n ->> 'tabla' = p_tabla and v_vis ? (n ->> 'id')
      union select n ->> 'columna' from jsonb_array_elements(v_nodos) n where n ->> 'tabla' = p_tabla and v_vis ? (n ->> 'id') and (n ->> 'columna') is not null
      union select 'desde' from jsonb_array_elements(v_nodos) n where n ->> 'tabla' = p_tabla and v_vis ? (n ->> 'id') and (n ->> 'tipo' = 'tramo' or n ->> 'op' = 'depreciar')
      union select 'hasta' from jsonb_array_elements(v_nodos) n where n ->> 'tabla' = p_tabla and v_vis ? (n ->> 'id') and (n ->> 'tipo' = 'tramo' or n ->> 'op' = 'depreciar')
      -- La columna que etiqueta unos atajos que se ven.
      union select it ->> 'columna'
        from jsonb_array_elements(coalesce(v_diseno -> 'secciones', '[]'::jsonb)) s, jsonb_array_elements(coalesce(s -> 'items', '[]'::jsonb)) it,
             jsonb_array_elements(v_nodos) n
       where it ->> 'tipo' = 'atajos' and n ->> 'id' = it ->> 'nodo' and n ->> 'tabla' = p_tabla and v_vis ? (n ->> 'id') and (it ->> 'columna') is not null
      -- Las columnas que nombra un bloque de tabla de la ayuda de una celda que se ve, en el diseño de esa versión. Un bloque sin lista (la ayuda de antes)
      -- no suma nada: muestra lo que ya se lee.
      union select c ->> 'columna'
        from jsonb_array_elements(coalesce(v_diseno -> 'secciones', '[]'::jsonb)) s, jsonb_array_elements(coalesce(s -> 'items', '[]'::jsonb)) it,
             jsonb_array_elements(case when jsonb_typeof(it -> 'ayuda') = 'array' then it -> 'ayuda' else '[]'::jsonb end) b,
             jsonb_array_elements(case when jsonb_typeof(b -> 'columnas') = 'array' then b -> 'columnas' else '[]'::jsonb end) c
       where it ->> 'tipo' = 'celda' and v_vis ? (it ->> 'nodo') and b ->> 'tipo' = 'tabla' and b ->> 'tabla' = p_tabla
    ) x where c is not null;
    if v_permitidas is null then
      raise exception 'No tienes acceso a esa tabla.' using errcode = '42501';
    end if;
  end if;

  -- Con el bloque (la hoja en el Modo Live): el bloque `p_bloque` de la ayuda de la celda `p_nodo`, en el diseño de esa versión, tiene que ser una tabla
  -- `p_tabla` de una celda que quien llama ve; si no, el error de una tabla que no existe. Lo que oculta en el Live no viaja, tampoco a quien configura.
  if p_nodo is not null then
    select public._diseno_bloques_de_la_ayuda(it -> 'ayuda') -> p_bloque into v_bloque
      from jsonb_array_elements(coalesce(v_diseno -> 'secciones', '[]'::jsonb)) s, jsonb_array_elements(coalesce(s -> 'items', '[]'::jsonb)) it
     where it ->> 'tipo' = 'celda' and it ->> 'nodo' = p_nodo
     limit 1;
    if p_bloque < 0 or v_bloque is null or (v_bloque ->> 'tipo') is distinct from 'tabla' or (v_bloque ->> 'tabla') is distinct from p_tabla
       or (v_cfg or v_vis ? p_nodo) is not true then
      raise exception 'No tienes acceso a esa tabla.' using errcode = '42501';
    end if;
    if jsonb_typeof(v_bloque -> 'filas_ocultas_en_live') = 'array' then
      v_ocultas := v_bloque -> 'filas_ocultas_en_live';
    end if;
    if jsonb_typeof(v_bloque -> 'columnas_ocultas_en_live') = 'array' then
      v_cols_ocultas := array(select jsonb_array_elements_text(v_bloque -> 'columnas_ocultas_en_live'));
    end if;
  end if;

  -- La congelada de esa versión manda, aunque esté vacía; si no, la viva del origen y, si no hay una activa, la compartida.
  v_congelada := case when jsonb_typeof(v_par -> 'tablas') = 'object' and v_par -> 'tablas' ? p_tabla then v_par -> 'tablas' -> p_tabla end;
  select r.* into v_tabla from public.tablas_referencia r where r.origen_id = v_origen and r.clave = p_tabla and r.activa;
  if v_tabla.id is null then
    select r.* into v_tabla from public.tablas_referencia r where r.origen_id is null and r.clave = p_tabla and r.activa;
  end if;
  if v_congelada is null and v_tabla.id is null then
    raise exception 'No tienes acceso a esa tabla.' using errcode = '42501';
  end if;
  -- Una fila oculta se reconoce por sus valores enteros (igualdad de jsonb, nunca `@>`: entre objetos es contención parcial) y se quita antes del tope de
  -- 1.000, así `hay_mas` cuenta sólo lo que se ve. Sin bloque, `v_ocultas` está vacío.
  if v_congelada is not null and jsonb_typeof(v_congelada) = 'array' then
    select coalesce(jsonb_agg(x.value order by x.n) filter (where x.n <= 1000), '[]'::jsonb), coalesce(max(x.n) > 1000, false) into v_filas, v_hay
      from (select f.value, row_number() over (order by f.ord) as n
              from jsonb_array_elements(v_congelada) with ordinality f (value, ord)
             where not exists (select 1 from jsonb_array_elements(v_ocultas) o where o.value = f.value)) x;
  else
    -- tablas_referencia_filas_tabla_orden_idx (tabla_id, orden, id), con el tope + 1.
    select coalesce(jsonb_agg(x.valores order by x.orden, x.id), '[]'::jsonb), coalesce(count(*) > 1000, false) into v_filas, v_hay
      from (select f.valores, f.orden, f.id from public.tablas_referencia_filas f
             where f.tabla_id = v_tabla.id and f.activa
               and not exists (select 1 from jsonb_array_elements(v_ocultas) o where o.value = f.valores)
             order by f.orden, f.id limit 1001) x;
    if v_hay then v_filas := v_filas - 1000; end if;
  end if;
  v_cols := coalesce(v_tabla.columnas, '[]'::jsonb);
  if not v_cfg then
    v_filas := coalesce((select jsonb_agg((select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb) from jsonb_each(case when jsonb_typeof(f.value) = 'object' then f.value else '{}'::jsonb end) e where v_permitidas ? e.key) order by f.ord)
                           from jsonb_array_elements(v_filas) with ordinality f (value, ord)), '[]'::jsonb);
    v_cols := coalesce((select jsonb_agg(c order by o) from jsonb_array_elements(v_cols) with ordinality t (c, o) where v_permitidas ? (c ->> 'clave')), '[]'::jsonb);
  end if;
  -- Las columnas ocultas en el Live: fuera de las columnas y de cada fila.
  if cardinality(v_cols_ocultas) > 0 then
    v_filas := coalesce((select jsonb_agg((case when jsonb_typeof(f.value) = 'object' then f.value else '{}'::jsonb end) - v_cols_ocultas order by f.ord)
                           from jsonb_array_elements(v_filas) with ordinality f (value, ord)), '[]'::jsonb);
    v_cols := coalesce((select jsonb_agg(c order by o) from jsonb_array_elements(v_cols) with ordinality t (c, o)
                         where ((c ->> 'clave') = any (v_cols_ocultas)) is not true), '[]'::jsonb);
  end if;
  return jsonb_build_object('clave', p_tabla, 'nombre', coalesce(v_bloque ->> 'titulo_en_live', v_tabla.nombre, p_tabla), 'columnas', v_cols, 'filas', v_filas,
                            'hay_mas', v_hay, 'congelada', v_congelada is not null);
end $$;

alter function public.cotizacion_tabla(text, uuid, uuid, text, text, integer) owner to postgres;
revoke all on function public.cotizacion_tabla(text, uuid, uuid, text, text, integer) from public, anon;
grant execute on function public.cotizacion_tabla(text, uuid, uuid, text, text, integer) to authenticated, service_role;

comment on function public.cotizacion_tabla(text, uuid, uuid, text, text, integer) is 'Una tabla de referencia con sólo las columnas que leen los nodos que quien llama ve y las que muestra la ayuda en bloques de una celda que ve (la entera, a quien configura el origen); la copia congelada de la versión manda. La versión es la de la cotización, la de la hoja abierta (p_abierta, por origen) o la publicada; por origen pide cotizaciones.crear y cotizaciones.ver. Con p_nodo y p_bloque (juntos o ninguno: si no, 22023), el bloque de tabla de la ayuda de esa celda en el diseño de esa versión (la hoja en el Modo Live): sin sus filas ocultas en el Live (por sus valores, antes del tope de 1.000), sin sus columnas ocultas (también a quien configura) y con su título del Live como nombre; un bloque que no es una tabla de p_tabla o de una celda que no se ve, el error de una tabla que no existe. Sin acceso, el error de una tabla que no existe. docs/COTIZADOR.md › «En la base (4.10-1)», «La hoja abierta (4.13-3a)», «El diseño de la hoja (D7)» y «La ayuda en el Live».';
