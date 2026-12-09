-- La tarjeta del vehículo como pieza del diseño de la hoja (`{ tipo: 'vehiculo', ancho?, alto?, alineacion?, posicion }`, docs/GLOSARIO.md ›
-- «Lugar del vehículo»): su forma (`_diseno_forma_item`), sus tres reglas, espejo de las de la tarjeta del total y justo después de ellas
-- (`_diseno_secciones`: `vehiculo_repetido`, `vehiculo_en_avanzado`, `vehiculo_con_nivel`), y la hoja que la manda a todo nivel (`_cotizacion_hoja`).
-- Las tres conservan su firma: el dueño y los grants no cambian.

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
    when 'celda' then array['tipo', 'nodo', 'ancho', 'secundario', 'ayuda', 'nivel_ver', 'nivel_editar', 'alto', 'letra', 'enfasis', 'alineacion', 'posicion']
    when 'atajos' then array['tipo', 'nodo', 'columna', 'filas', 'ancho', 'alto', 'letra', 'enfasis', 'alineacion', 'posicion']
    when 'variante' then array['tipo', 'nodo', 'ancho', 'alto', 'letra', 'enfasis', 'alineacion', 'posicion']
    when 'interruptor' then array['tipo', 'nodo', 'efecto', 'ancho', 'alto', 'letra', 'enfasis', 'alineacion', 'posicion']
    when 'subtotal' then array['tipo', 'nodo', 'ancho', 'alto', 'letra', 'enfasis', 'alineacion', 'posicion']
    when 'total' then array['tipo', 'ancho', 'alto', 'letra', 'enfasis', 'alineacion', 'posicion']
    when 'vehiculo' then array['tipo', 'ancho', 'alto', 'alineacion', 'posicion']
  end;
  if v_permitidas is null then /*D41*/ return false; end if;
  -- Una clave que el tipo no lleva (también «__proto__», «clase» o «color») es un error, no se ignora.
  if (p_i - v_permitidas) <> '{}'::jsonb then /*D42*/ return false; end if;
  -- Las tarjetas del total y del vehículo no nombran un nodo (el del total es el de `tarjeta_total`): un `nodo` en ellas ya cayó en D42.
  if v_tipo not in ('total', 'vehiculo') and (jsonb_typeof(p_i -> 'nodo') = 'string' and (p_i ->> 'nodo') ~ c_id) is not true then /*D43*/ return false; end if;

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
  -- De qué lado de su sección va la pieza (docs/GLOSARIO.md › «Alineación (de la sección)»); sin la clave, sigue a su sección.
  if p_i ? 'alineacion' and (jsonb_typeof(p_i -> 'alineacion') = 'string' and (p_i ->> 'alineacion') in ('arriba', 'abajo')) is not true then
    /*D115*/ return false;
  end if;
  return true;
end;
$_$;

CREATE OR REPLACE FUNCTION "public"."_diseno_secciones"("p_secs" "jsonb", "p_tarjeta" "jsonb", "p_ids" "text"[], "p_tipos" "text"[], "p_ops" "text"[], "p_salidas" "text"[], "p_sobres" boolean[], "p_pcts" "text"[], "p_pos" "jsonb", "p_cond" "jsonb", "p_req" "jsonb", "p_niveles" "jsonb", "p_retirados" "jsonb", "p_fila_del_bloque" integer) RETURNS "void"
    LANGUAGE "plpgsql" STABLE
    SET "search_path" TO ''
    AS $$
declare
  v_n int := coalesce(array_length(p_ids, 1), 0);
  v_aver text[] := array_fill(null::text, array[v_n]);     -- con qué nivel de ver se dibuja el nodo (nulo: no se dibuja)
  v_aedit text[] := array_fill(null::text, array[v_n]);    -- con qué nivel de editar
  v_atajo boolean[] := array_fill(false, array[v_n]);      -- ya tiene unos atajos
  v_visto boolean[] := array_fill(false, array[v_n]);      -- ya es un secundario de la tarjeta
  v_a_nodo int[] := '{}'::int[];                           -- los atajos, en el orden del diseño: nodo, niveles de su sección
  v_a_ver text[] := '{}'::text[];
  v_a_edit text[] := '{}'::text[];
  v_dup boolean[];
  v_s jsonb;
  v_its jsonb;
  v_it jsonb;
  v_sid text;
  v_hver text;
  v_hedit text;
  v_ver text;
  v_edit text;
  v_tipo text;
  v_nodo text;
  v_ntipo text;
  v_efecto text;
  v_pct text;
  v_esp boolean;
  v_total_visto boolean := false;                         -- ya hay una tarjeta del total en el diseño
  v_vehiculo_visto boolean := false;                      -- ya hay una tarjeta del vehículo en el diseño
  v_repetido boolean;
  v_avanzada boolean;
  v_con_nivel boolean;
  j int;
  l int;
  -- La geometría de la rejilla (`validar-diseno-rejilla.ts`): las celdas ocupadas de cada fila como una máscara de 12 bits. En `v_filas`, las de las
  -- secciones (las principales en las filas 1 a 200, con la del bloque «Avanzado» ya marcada; las avanzadas, 200 más); en `v_celdas`, las de los ítems
  -- de la sección. Cada pieza mira a lo sumo 4 filas: una constante.
  v_filas int[] := '{}'::int[];
  v_celdas int[];
  v_col int;
  v_fila int;
  v_w int;
  v_h int;
  v_mask int;
  v_base int;
  v_rejilla text;
  v_rej_donde text;
  v_rej_texto text;
begin
  if p_fila_del_bloque is not null then
    v_filas[p_fila_del_bloque] := 4095;
  end if;
  -- §2 las secciones, en orden. Una sección repite el id de una anterior.
  select coalesce(array_agg(d.rn > 1 order by d.ord), '{}')
    into v_dup
    from (select x.ord, row_number() over (partition by x.value ->> 'id' order by x.ord) as rn
            from jsonb_array_elements(p_secs) with ordinality as x(value, ord)) d;
  for i in 1 .. coalesce(array_length(v_dup, 1), 0) loop
    v_s := p_secs -> (i - 1);
    v_sid := v_s ->> 'id';
    if v_dup[i] then
      perform public._formula_rechazar('seccion_duplicada', v_sid, format('Hay dos secciones con el id «%s».', v_sid));
    end if;
    perform public._diseno_nivel(v_s ->> 'nivel_ver', v_sid, p_niveles, p_retirados);
    perform public._diseno_nivel(v_s ->> 'nivel_editar', v_sid, p_niveles, p_retirados);
    v_hver := coalesce(v_s ->> 'nivel_ver', 'todos');
    v_hedit := coalesce(v_s ->> 'nivel_editar', 'todos');
    -- Lo lo que no se ve no se edita: ver restringido con editar abierto se rechaza (ver abierto con editar restringido vale).
    if v_hver <> 'todos' and v_hedit = 'todos' then
      perform public._formula_rechazar('editar_sin_ver', v_sid, format('«%s» se ve sólo con un nivel y se edita sin él: lo que no se ve no se edita. Ponle también un nivel de edición.', v_sid));
    end if;
    -- La sección en su espacio: dentro de las 12 columnas y las 200 filas, y sin pisar otra.
    v_col := (v_s -> 'posicion' -> 'columna')::numeric::float8::int;
    v_fila := (v_s -> 'posicion' -> 'fila')::numeric::float8::int;
    v_w := coalesce((v_s -> 'ancho')::numeric::float8::int, 6);
    v_h := coalesce((v_s -> 'alto')::numeric::float8::int, 1);
    v_base := case when (v_s ->> 'presentacion') = 'avanzado' then 200 else 0 end;
    if v_col + v_w - 1 > 12 or v_fila + v_h - 1 > 200 then
      perform public._formula_rechazar('pieza_fuera_de_la_rejilla', v_sid,
        format('La sección «%s» se sale de la rejilla: 12 columnas y 200 filas.', v_sid));
    end if;
    v_mask := ((1 << v_w) - 1) << (v_col - 1);
    for f in v_base + v_fila .. v_base + v_fila + v_h - 1 loop
      if (coalesce(v_filas[f], 0) & v_mask) <> 0 then
        perform public._formula_rechazar('piezas_se_pisan', v_sid, format('La sección «%s» se pisa con otra en la rejilla.', v_sid));
      end if;
      v_filas[f] := coalesce(v_filas[f], 0) | v_mask;
    end loop;
    v_celdas := '{}'::int[];
    v_its := v_s -> 'items';

    for k in 0 .. jsonb_array_length(v_its) - 1 loop
      v_it := v_its -> k;
      v_tipo := v_it ->> 'tipo';
      -- El ítem en la rejilla de su sección; el rechazo se dice tras las reglas del ítem (abajo). `donde` es su nodo: las tarjetas del total y del vehículo nombran la sección.
      v_col := (v_it -> 'posicion' -> 'columna')::numeric::float8::int;
      v_fila := (v_it -> 'posicion' -> 'fila')::numeric::float8::int;
      v_w := case when v_tipo <> 'celda' then coalesce((v_it -> 'ancho')::numeric::float8::int, 12)
                  when (v_it ->> 'ancho') = 'completo' then 12
                  when (v_it ->> 'ancho') = 'mitad' then 6
                  when (v_it ->> 'ancho') = 'tercio' then 4
                  else (v_it -> 'ancho')::numeric::float8::int end;
      v_h := coalesce((v_it -> 'alto')::numeric::float8::int, 1);
      v_rejilla := null;
      if v_col + v_w - 1 > 12 or v_fila + v_h - 1 > 200 then
        v_rejilla := 'pieza_fuera_de_la_rejilla';
      else
        v_mask := ((1 << v_w) - 1) << (v_col - 1);
        for f in v_fila .. v_fila + v_h - 1 loop
          if (coalesce(v_celdas[f], 0) & v_mask) <> 0 then
            v_rejilla := 'piezas_se_pisan';
          end if;
          v_celdas[f] := coalesce(v_celdas[f], 0) | v_mask;
        end loop;
      end if;
      v_rej_donde := case when v_tipo in ('total', 'vehiculo') then v_sid else v_it ->> 'nodo' end;
      v_rej_texto := case v_tipo when 'total' then 'La tarjeta del total' when 'vehiculo' then 'La tarjeta del vehículo'
                                 else format('La pieza «%s»', v_it ->> 'nodo') end
                     || case when v_rejilla = 'pieza_fuera_de_la_rejilla' then ' se sale de la rejilla: 12 columnas y 200 filas.'
                             else ' se pisa con otra en la rejilla.' end;
      -- La tarjeta del total como pieza: una sola en el diseño, en una sección principal y sin nivel de ver (el total lo ven todos). `donde` es la
      -- sección; no nombra un nodo (el suyo es el de `tarjeta_total`, que revisa §3) ni cuenta como dibujo de uno.
      if v_tipo = 'total' then
        v_repetido := v_total_visto;
        v_avanzada := (v_s ->> 'presentacion') = 'avanzado';
        v_con_nivel := v_hver <> 'todos';
        if v_repetido then
          perform public._formula_rechazar('total_repetido', v_sid, format('La sección «%s» ya tiene la tarjeta del total.', v_sid));
        end if;
        if v_avanzada then
          perform public._formula_rechazar('total_en_avanzado', v_sid, 'La tarjeta del total no va en una sección avanzada.');
        end if;
        if v_con_nivel then
          perform public._formula_rechazar('total_con_nivel', v_sid, format('La tarjeta del total la ven todos: la sección «%s» tiene un nivel.', v_sid));
        end if;
        v_total_visto := true;
        if v_rejilla is not null then
          perform public._formula_rechazar(v_rejilla, v_rej_donde, v_rej_texto);
        end if;
        continue;
      end if;
      -- La tarjeta del vehículo como pieza: lo mismo que la del total (la ve quien cotiza). No es de la fórmula: no nombra un nodo.
      if v_tipo = 'vehiculo' then
        if v_vehiculo_visto then
          perform public._formula_rechazar('vehiculo_repetido', v_sid, format('La sección «%s» ya tiene la tarjeta del vehículo.', v_sid));
        end if;
        if (v_s ->> 'presentacion') = 'avanzado' then
          perform public._formula_rechazar('vehiculo_en_avanzado', v_sid, 'La tarjeta del vehículo no va en una sección avanzada.');
        end if;
        if v_hver <> 'todos' then
          perform public._formula_rechazar('vehiculo_con_nivel', v_sid,
            format('La tarjeta del vehículo la ve quien cotiza: la sección «%s» tiene un nivel.', v_sid));
        end if;
        v_vehiculo_visto := true;
        if v_rejilla is not null then
          perform public._formula_rechazar(v_rejilla, v_rej_donde, v_rej_texto);
        end if;
        continue;
      end if;
      v_nodo := v_it ->> 'nodo';
      j := (p_pos ->> v_nodo)::int;
      if j is null then
        perform public._formula_rechazar('nodo_inexistente', v_nodo,
          format('El diseño nombra «%s», que no es un nodo de la fórmula.', v_nodo));
      end if;
      v_ntipo := p_tipos[j];
      v_esp := v_ntipo = 'calculo' and p_ops[j] = 'porcentaje_de';
      v_ver := v_hver;
      v_edit := v_hedit;

      if v_tipo = 'celda' then
        if v_ntipo in ('opcion', 'bandera') then
          perform public._formula_rechazar('celda_no_es_valor', v_nodo,
            format('«%s» no se dibuja como celda: la variante va como chips y una bandera como interruptor.', v_nodo));
        end if;
        if v_it ? 'secundario' and not v_esp then
          perform public._formula_rechazar('secundario_sin_porcentaje', v_nodo,
            format('«%s» lleva un secundario y no es un porcentaje de otro monto.', v_nodo));
        end if;
        if v_esp and p_sobres[j] and not (v_it ? 'secundario') then
          perform public._formula_rechazar('par_sin_secundario', v_nodo,
            format('«%s» es un monto con su porcentaje y se sobrescribe: el par es una sola celda con su secundario.', v_nodo));
        end if;
        perform public._diseno_nivel(v_it ->> 'nivel_ver', v_nodo, p_niveles, p_retirados);
        perform public._diseno_nivel(v_it ->> 'nivel_editar', v_nodo, p_niveles, p_retirados);
        v_ver := coalesce(v_it ->> 'nivel_ver', v_hver);
        v_edit := coalesce(v_it ->> 'nivel_editar', v_hedit);
      elsif v_tipo = 'atajos' then
        if v_ntipo <> 'tabla' then
          perform public._formula_rechazar('atajos_no_es_tabla', v_nodo,
            format('Los atajos de «%s» van sobre un nodo de tabla, y ese nodo no lo es.', v_nodo));
        end if;
        if not p_sobres[j] then
          perform public._formula_rechazar('atajos_no_sobrescribible', v_nodo,
            format('Los atajos de «%s» eligen una fila y dejan su valor como sugerido: la tabla tiene que poder sobrescribirse.', v_nodo));
        end if;
      elsif v_tipo = 'variante' then
        if v_ntipo <> 'opcion' then
          perform public._formula_rechazar('variante_no_es_opcion', v_nodo,
            format('«%s» no es la variante de la fórmula.', v_nodo));
        end if;
      elsif v_tipo = 'interruptor' then
        if v_ntipo <> 'bandera' then
          perform public._formula_rechazar('interruptor_no_es_bandera', v_nodo,
            format('«%s» no es una bandera: un interruptor la enciende.', v_nodo));
        end if;
        -- «Habilita» apaga lo que la bandera condiciona o pide; «muestra», sólo lo que condiciona.
        v_efecto := v_it ->> 'efecto';
        if not (p_cond ? v_nodo) and not (v_efecto = 'habilita' and p_req ? v_nodo) then
          perform public._formula_rechazar('interruptor_sin_efecto', v_nodo,
            format('La bandera «%s» no condiciona ningún nodo: su interruptor no haría nada.', v_nodo));
        end if;
      elsif v_tipo = 'subtotal' then
        if v_ntipo <> 'calculo' then
          perform public._formula_rechazar('subtotal_no_es_calculo', v_nodo,
            format('«%s» no es un cálculo: un subtotal se dibuja desde uno.', v_nodo));
        end if;
      end if;

      -- El total, lo que va aparte y la variante los recibe todo el mundo (D7). «Lo que va aparte» incluye el porcentaje que muestra una celda con
      -- secundario y la bandera de un interruptor (4-9): se dibujan con el nivel de su ítem y la base los manda igual.
      if v_ver <> 'todos'
         and (v_tipo = 'variante' or (v_tipo in ('celda', 'subtotal') and p_salidas[j] in ('total', 'aparte'))) then
        perform public._formula_rechazar('nivel_no_admitido', v_nodo,
          format('«%s» se muestra a todos: el total, lo que va aparte y la variante no se pueden restringir a un nivel.', v_nodo));
      end if;
      if v_ver <> 'todos' and v_tipo = 'celda' and v_it ? 'secundario' and p_salidas[(p_pos ->> p_pcts[j])::int] in ('total', 'aparte') then
        perform public._formula_rechazar('nivel_no_admitido', p_pcts[j],
          format('«%s» se muestra a todos: el total, lo que va aparte y la variante no se pueden restringir a un nivel.', p_pcts[j]));
      end if;
      if v_ver <> 'todos' and v_tipo = 'interruptor' and p_salidas[j] in ('total', 'aparte') then
        perform public._formula_rechazar('nivel_no_admitido', v_nodo,
          format('«%s» se muestra a todos: el total, lo que va aparte y la variante no se pueden restringir a un nivel.', v_nodo));
      end if;
      -- Una celda con su nivel de ver restringido y el de editar abierto (la sección ya revisada no lo tiene: sólo lo rompe el nivel propio de la celda).
      if v_tipo = 'celda' and v_ver <> 'todos' and v_edit = 'todos' then
        perform public._formula_rechazar('editar_sin_ver', v_nodo, format('«%s» se ve sólo con un nivel y se edita sin él: lo que no se ve no se edita. Ponle también un nivel de edición.', v_nodo));
      end if;

      -- Dónde se dibuja el valor del nodo (y el del porcentaje de un par); un segundo dibujo es `nodo_repetido`.
      if v_tipo = 'atajos' then
        if v_atajo[j] then
          perform public._formula_rechazar('nodo_repetido', v_nodo, format('«%s» aparece dos veces en el diseño.', v_nodo));
        end if;
        v_atajo[j] := true;
        v_a_nodo := array_append(v_a_nodo, j);
        v_a_ver := array_append(v_a_ver, v_hver);
        v_a_edit := array_append(v_a_edit, v_hedit);
      else
        if v_aver[j] is not null then
          perform public._formula_rechazar('nodo_repetido', v_nodo, format('«%s» aparece dos veces en el diseño.', v_nodo));
        end if;
        v_aver[j] := v_ver;
        v_aedit[j] := v_edit;
        if v_tipo = 'celda' and v_it ? 'secundario' then
          v_pct := p_pcts[j];
          l := (p_pos ->> v_pct)::int;
          if v_aver[l] is not null then
            perform public._formula_rechazar('nodo_repetido', v_pct, format('«%s» aparece dos veces en el diseño.', v_pct));
          end if;
          v_aver[l] := v_ver;
          v_aedit[l] := v_edit;
        end if;
      end if;
      if v_rejilla is not null then
        perform public._formula_rechazar(v_rejilla, v_rej_donde, v_rej_texto);
      end if;
    end loop;
  end loop;

  -- §3 la tarjeta: el total y sus secundarios (la garantía), que repiten lo que la hoja ya dibuja.
  v_nodo := p_tarjeta ->> 'nodo';
  j := (p_pos ->> v_nodo)::int;
  if j is null then
    perform public._formula_rechazar('nodo_inexistente', v_nodo,
      format('El diseño nombra «%s», que no es un nodo de la fórmula.', v_nodo));
  end if;
  if p_salidas[j] is distinct from 'total' then
    perform public._formula_rechazar('tarjeta_no_es_el_total', v_nodo,
      format('La tarjeta nombra «%s», que no es el total de la fórmula.', v_nodo));
  end if;
  v_its := p_tarjeta -> 'secundarios';
  for k in 0 .. jsonb_array_length(v_its) - 1 loop
    v_nodo := v_its ->> k;
    j := (p_pos ->> v_nodo)::int;
    if j is null then
      perform public._formula_rechazar('nodo_inexistente', v_nodo,
        format('El diseño nombra «%s», que no es un nodo de la fórmula.', v_nodo));
    end if;
    if p_salidas[j] is distinct from 'aparte' then
      perform public._formula_rechazar('tarjeta_secundario_no_es_aparte', v_nodo,
        format('«%s» es un secundario de la tarjeta y no es una salida «aparte».', v_nodo));
    end if;
    if v_visto[j] then
      perform public._formula_rechazar('nodo_repetido', v_nodo, format('«%s» aparece dos veces en el diseño.', v_nodo));
    end if;
    v_visto[j] := true;
  end loop;

  -- §4 un atajos va sobre la celda de su nodo (o el porcentaje que ella muestra) y con sus mismos niveles.
  for i in 1 .. coalesce(array_length(v_a_nodo, 1), 0) loop
    j := v_a_nodo[i];
    if v_aver[j] is null then
      perform public._formula_rechazar('atajos_sin_celda', p_ids[j],
        format('Los atajos de «%s» necesitan la celda de ese nodo en el diseño.', p_ids[j]));
    end if;
    if v_aver[j] <> v_a_ver[i] or v_aedit[j] <> v_a_edit[i] then
      perform public._formula_rechazar('nodo_con_dos_niveles', p_ids[j],
        format('Los atajos de «%s» y su celda tienen niveles distintos: tienen que ser los mismos.', p_ids[j]));
    end if;
  end loop;

  -- §5 lo que la hoja tiene que dibujar sí o sí, en el orden de la fórmula: todo input y constante, la variante y las banderas que
  -- condicionan algo o piden un dato.
  for n in 1 .. v_n loop
    if v_aver[n] is null
       and (p_tipos[n] in ('input', 'constante', 'opcion')
            or (p_tipos[n] = 'bandera' and (p_cond ? p_ids[n] or p_req ? p_ids[n]))) then
      perform public._formula_rechazar('nodo_sin_seccion', p_ids[n],
        format('«%s» no está en ninguna sección del diseño.', p_ids[n]));
    end if;
  end loop;
end;
$$;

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
  v_del_total jsonb; v_ayuda_del_total jsonb; v_dibujados jsonb;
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
    -- Sólo viaja lo que su nodo (y, en un par, su porcentaje) permite; la tarjeta del total, si hay `v_total`; la del vehículo, siempre (no es dinero).
    select it.*, v_nodos -> it.nid as n,
           jsonb_strip_nulls(jsonb_build_object('ancho', it.item -> 'ancho', 'alto', it.item -> 'alto', 'letra', it.item -> 'letra',
                                                'enfasis', it.item -> 'enfasis', 'alineacion', it.item -> 'alineacion',
                                                'posicion', it.item -> 'posicion')) as asp
      from it
     where (v_ok ? it.nid and v_nodos ? it.nid
            and not (it.t = 'variante' and v_par_nodo is not null)
            and (it.t <> 'celda' or not (it.item ? 'secundario') or v_ok ? (v_nodos -> it.nid ->> 'pct')))
        or (it.t = 'total' and v_total is not null)
        or it.t = 'vehiculo'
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
             when 'vehiculo' then jsonb_build_object('tipo', 'vehiculo') || vis.asp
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
  -- La ayuda de la tarjeta (glosario: «Ayuda del total»), `ayuda`: su `texto` es la `descripcion` del nodo del total, y sin ella no viaja. Con nodos aparte
  -- y un total que es una suma, y sin variante en par, lleva además `suma`: los sumandos que la hoja de quien llama dibuja (una celda o un subtotal), y
  -- `parcial` dice que alguno quedó fuera de la lista (sin celda a propósito, una auxiliar del compilador o reservado a un nivel).
  v_del_total := v_nodos -> (v_diseno -> 'tarjeta_total' ->> 'nodo');
  v_ayuda_del_total := jsonb_strip_nulls(jsonb_build_object('texto', nullif(btrim(v_del_total ->> 'descripcion'), '')));
  if v_ayuda_del_total ? 'texto' then
    if v_par_nodo is null and v_del_total ->> 'op' = 'suma' and v_tarjeta -> 'secundarios' <> '[]'::jsonb then
      v_dibujados := coalesce((select jsonb_object_agg(i ->> 'nodo', true) from jsonb_array_elements(v_secciones) s
                                cross join lateral jsonb_array_elements(s -> 'items') i where i ->> 'tipo' in ('celda', 'subtotal')), '{}'::jsonb);
      v_ayuda_del_total := v_ayuda_del_total || (
        select jsonb_build_object(
                 'suma', coalesce(jsonb_agg(jsonb_build_object('nodo', x.s, 'etiqueta', v_nodos -> x.s ->> 'etiqueta',
                                                               'formato', coalesce(v_nodos -> x.s ->> 'formato', 'usd'))
                                            || public._hoja_decimales(v_nodos -> x.s) order by x.o) filter (where y.se_lista), '[]'::jsonb),
                 'parcial', coalesce(bool_or(not y.se_lista), false))
          from jsonb_array_elements_text(v_del_total -> 'de') with ordinality x (s, o)
         cross join lateral (select v_dibujados ? x.s as se_lista) y);
    end if;
    v_tarjeta := v_tarjeta || jsonb_build_object('ayuda', v_ayuda_del_total);
  end if;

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
