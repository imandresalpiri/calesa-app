-- Un tamaño más chico en el diseño de la hoja (docs/GLOSARIO.md › «Relleno» y «Letra»): el relleno `minimo` (de la cabecera y de una sección) y la letra
-- `muy-chica` (de la cabecera, de una sección y de un ítem). Sólo se amplían las listas de `_diseno_forma` (D36, D37, D64, D67) y `_diseno_forma_item`
-- (la letra); el resto de las dos funciones queda como estaba. Conservan su firma: el dueño y los grants no cambian. Los diseños guardados ya cumplen.

CREATE OR REPLACE FUNCTION "public"."_diseno_forma"("p_diseno" "jsonb") RETURNS "void"
    LANGUAGE "plpgsql" STABLE
    SET "search_path" TO ''
    AS $_$
declare
  c_id constant text := '^[a-z][a-z0-9_]{0,40}$';
  c_forma constant text := 'El diseño no tiene la forma esperada en «%s».';
  v_cab jsonb;
  v_modos jsonb;
  v_m jsonb;
  v_bs jsonb;
  v_vis jsonb;
  v_b jsonb;
  v_secs jsonb;
  v_s jsonb;
  v_its jsonb;
  v_t jsonb;
  v_donde text;
  v_clave text;
  v_max int;
  v_num numeric;
  v_f float8;
  v_pos jsonb;
begin
  -- Un diseño de flujo se lee en la rejilla (`_diseno_en_rejilla()`): desde acá toda pieza trae su posición.
  p_diseno := public._diseno_en_rejilla(p_diseno);
  if jsonb_typeof(p_diseno) is distinct from 'object' then
    /*D01*/ perform public._formula_rechazar('forma', null, format(c_forma, 'diseno'));
  end if;

  -- La cabecera: los modos, si se ofrece «Ver total Bs», su aspecto (sin ancho ni alto: va sola en su fila) y lo que trae por defecto.
  v_cab := p_diseno -> 'cabecera';
  if jsonb_typeof(v_cab) is distinct from 'object' then
    /*D02*/ perform public._formula_rechazar('forma', null, format(c_forma, 'diseno.cabecera'));
  end if;
  if (v_cab - array['modos', 'ver_total_bs', 'tono', 'relleno', 'letra', 'enfasis', 'modo_por_defecto',
                   'ver_total_bs_por_defecto', 'modos_visibles']) <> '{}'::jsonb then
    /*D03*/ perform public._formula_rechazar('forma', null, format(c_forma, 'diseno.cabecera'));
  end if;
  if jsonb_typeof(v_cab -> 'ver_total_bs') is distinct from 'boolean' then
    /*D04*/ perform public._formula_rechazar('forma', null, format(c_forma, 'diseno.cabecera.ver_total_bs'));
  end if;
  v_modos := v_cab -> 'modos';
  if jsonb_typeof(v_modos) is distinct from 'array' then
    /*D05*/ perform public._formula_rechazar('forma', null, format(c_forma, 'diseno.cabecera.modos'));
  end if;
  for i in 0 .. jsonb_array_length(v_modos) - 1 loop
    v_m := v_modos -> i;
    if jsonb_typeof(v_m) is distinct from 'object' then
      /*D06*/ perform public._formula_rechazar('forma', null, format(c_forma, 'diseno.cabecera.modos.' || i));
    end if;
    if (v_m - array['clave', 'nombre', 'buckets', 'total_en']) <> '{}'::jsonb then
      /*D07*/ perform public._formula_rechazar('forma', null, format(c_forma, 'diseno.cabecera.modos.' || i));
    end if;
    if (jsonb_typeof(v_m -> 'clave') = 'string' and (v_m ->> 'clave') ~ c_id) is not true then
      /*D08*/ perform public._formula_rechazar('forma', null, format(c_forma, 'diseno.cabecera.modos.' || i || '.clave'));
    end if;
    if (jsonb_typeof(v_m -> 'nombre') = 'string' and char_length(v_m ->> 'nombre') between 1 and 40) is not true then
      /*D09*/ perform public._formula_rechazar('forma', null, format(c_forma, 'diseno.cabecera.modos.' || i || '.nombre'));
    end if;
    if (jsonb_typeof(v_m -> 'total_en') = 'string' and (v_m ->> 'total_en') ~ c_id) is not true then
      /*D10*/ perform public._formula_rechazar('forma', null, format(c_forma, 'diseno.cabecera.modos.' || i || '.total_en'));
    end if;
    v_bs := v_m -> 'buckets';
    if jsonb_typeof(v_bs) is distinct from 'array' then
      /*D11*/ perform public._formula_rechazar('forma', null, format(c_forma, 'diseno.cabecera.modos.' || i || '.buckets'));
    end if;
    if jsonb_array_length(v_bs) < 1 then
      /*D32*/ perform public._formula_rechazar('forma', null, format(c_forma, 'diseno.cabecera.modos.' || i || '.buckets'));
    end if;
    for k in 0 .. jsonb_array_length(v_bs) - 1 loop
      v_b := v_bs -> k;
      if jsonb_typeof(v_b) is distinct from 'object' then
        /*D12*/ perform public._formula_rechazar('forma', null, format(c_forma, 'diseno.cabecera.modos.' || i || '.buckets.' || k));
      end if;
      if (v_b - array['bucket', 'nodo']) <> '{}'::jsonb then
        /*D13*/ perform public._formula_rechazar('forma', null, format(c_forma, 'diseno.cabecera.modos.' || i || '.buckets.' || k));
      end if;
      if (jsonb_typeof(v_b -> 'bucket') = 'string' and (v_b ->> 'bucket') ~ c_id) is not true then
        /*D14*/ perform public._formula_rechazar('forma', null, format(c_forma, 'diseno.cabecera.modos.' || i || '.buckets.' || k || '.bucket'));
      end if;
      if (jsonb_typeof(v_b -> 'nodo') = 'string' and (v_b ->> 'nodo') ~ c_id) is not true then
        /*D15*/ perform public._formula_rechazar('forma', null, format(c_forma, 'diseno.cabecera.modos.' || i || '.buckets.' || k || '.nodo'));
      end if;
    end loop;
  end loop;
  if v_cab ? 'tono' and (jsonb_typeof(v_cab -> 'tono') = 'string' and (v_cab ->> 'tono') ~ c_id) is not true then
    /*D35*/ perform public._formula_rechazar('forma', null, format(c_forma, 'diseno.cabecera.tono'));
  end if;
  if v_cab ? 'relleno' and (jsonb_typeof(v_cab -> 'relleno') = 'string' and (v_cab ->> 'relleno') in ('minimo', 'chico', 'medio', 'grande')) is not true then
    /*D36*/ perform public._formula_rechazar('forma', null, format(c_forma, 'diseno.cabecera.relleno'));
  end if;
  if v_cab ? 'letra' and (jsonb_typeof(v_cab -> 'letra') = 'string' and (v_cab ->> 'letra') in ('muy-chica', 'chica', 'normal', 'grande')) is not true then
    /*D37*/ perform public._formula_rechazar('forma', null, format(c_forma, 'diseno.cabecera.letra'));
  end if;
  if v_cab ? 'enfasis' and (jsonb_typeof(v_cab -> 'enfasis') = 'string' and (v_cab ->> 'enfasis') in ('normal', 'fuerte')) is not true then
    /*D38*/ perform public._formula_rechazar('forma', null, format(c_forma, 'diseno.cabecera.enfasis'));
  end if;
  -- Lo que trae la cabecera por defecto (docs/GLOSARIO.md › «Modo por defecto», «Modos visibles»): cada clave es opcional; las reglas que la cruzan con
  -- los modos van en `_diseno_cabecera()`.
  if v_cab ? 'modo_por_defecto' and (jsonb_typeof(v_cab -> 'modo_por_defecto') = 'string' and (v_cab ->> 'modo_por_defecto') ~ c_id) is not true then
    /*D77*/ perform public._formula_rechazar('forma', null, format(c_forma, 'diseno.cabecera.modo_por_defecto'));
  end if;
  if v_cab ? 'ver_total_bs_por_defecto' and jsonb_typeof(v_cab -> 'ver_total_bs_por_defecto') is distinct from 'boolean' then
    /*D78*/ perform public._formula_rechazar('forma', null, format(c_forma, 'diseno.cabecera.ver_total_bs_por_defecto'));
  end if;
  if v_cab ? 'modos_visibles' then
    v_vis := v_cab -> 'modos_visibles';
    if jsonb_typeof(v_vis) is distinct from 'array' then
      /*D79*/ perform public._formula_rechazar('forma', null, format(c_forma, 'diseno.cabecera.modos_visibles'));
    end if;
    for i in 0 .. jsonb_array_length(v_vis) - 1 loop
      if (jsonb_typeof(v_vis -> i) = 'string' and (v_vis ->> i) ~ c_id) is not true then
        /*D80*/ perform public._formula_rechazar('forma', null, format(c_forma, 'diseno.cabecera.modos_visibles.' || i));
      end if;
    end loop;
  end if;

  -- Las secciones, en orden. Cualquier problema bajo una sección se nombra con su id.
  v_secs := p_diseno -> 'secciones';
  if jsonb_typeof(v_secs) is distinct from 'array' then
    /*D16*/ perform public._formula_rechazar('forma', null, format(c_forma, 'diseno.secciones'));
  end if;
  if jsonb_array_length(v_secs) < 1 then
    /*D33*/ perform public._formula_rechazar('forma', null, format(c_forma, 'diseno.secciones'));
  end if;
  for i in 0 .. jsonb_array_length(v_secs) - 1 loop
    v_s := v_secs -> i;
    v_donde := case when jsonb_typeof(v_s -> 'id') = 'string' then v_s ->> 'id' end;
    if jsonb_typeof(v_s) is distinct from 'object' then
      /*D17*/ perform public._formula_rechazar('forma', v_donde, format(c_forma, 'diseno.secciones.' || i));
    end if;
    if (v_s - array['id', 'titulo', 'presentacion', 'nivel_ver', 'nivel_editar', 'ancho', 'alto', 'relleno', 'separacion', 'densidad',
                    'letra', 'enfasis', 'tono', 'alineacion', 'posicion', 'items']) <> '{}'::jsonb then
      /*D18*/ perform public._formula_rechazar('forma', v_donde, format(c_forma, 'diseno.secciones.' || i));
    end if;
    if (jsonb_typeof(v_s -> 'id') = 'string' and (v_s ->> 'id') ~ c_id) is not true then
      /*D19*/ perform public._formula_rechazar('forma', v_donde, format(c_forma, 'diseno.secciones.' || i || '.id'));
    end if;
    if v_s ? 'titulo' and (jsonb_typeof(v_s -> 'titulo') = 'string' and char_length(v_s ->> 'titulo') between 1 and 80) is not true then
      /*D20*/ perform public._formula_rechazar('forma', v_donde, format(c_forma, 'diseno.secciones.' || i || '.titulo'));
    end if;
    if (jsonb_typeof(v_s -> 'presentacion') = 'string' and (v_s ->> 'presentacion') in ('principal', 'avanzado')) is not true then
      /*D21*/ perform public._formula_rechazar('forma', v_donde, format(c_forma, 'diseno.secciones.' || i || '.presentacion'));
    end if;
    if v_s ? 'nivel_ver' and (jsonb_typeof(v_s -> 'nivel_ver') = 'string' and (v_s ->> 'nivel_ver') ~ c_id) is not true then
      /*D22*/ perform public._formula_rechazar('forma', v_donde, format(c_forma, 'diseno.secciones.' || i || '.nivel_ver'));
    end if;
    if v_s ? 'nivel_editar' and (jsonb_typeof(v_s -> 'nivel_editar') = 'string' and (v_s ->> 'nivel_editar') ~ c_id) is not true then
      /*D23*/ perform public._formula_rechazar('forma', v_donde, format(c_forma, 'diseno.secciones.' || i || '.nivel_editar'));
    end if;
    -- Las columnas y las filas de la rejilla de las secciones: enteros como los lee JS (`z.int().min(1).max(n)`, la plantilla de D55–D58), en
    -- línea y sin llamar a otra función.
    foreach v_clave in array array['ancho', 'alto'] loop
      continue when not (v_s ? v_clave);
      v_max := case v_clave when 'ancho' then 12 else 4 end;
      if jsonb_typeof(v_s -> v_clave) is distinct from 'number' then
        /*D60*/ perform public._formula_rechazar('forma', v_donde, format(c_forma, 'diseno.secciones.' || i || '.' || v_clave));
      end if;
      v_num := (v_s -> v_clave)::numeric;
      if abs(v_num) < 1e-300 then
        /*D61*/ perform public._formula_rechazar('forma', v_donde, format(c_forma, 'diseno.secciones.' || i || '.' || v_clave));
      elsif abs(v_num) >= v_max + 1 then
        /*D62*/ perform public._formula_rechazar('forma', v_donde, format(c_forma, 'diseno.secciones.' || i || '.' || v_clave));
      else
        v_f := v_num::float8;
        if v_f <> trunc(v_f) or v_f < 1 or v_f > v_max then
          /*D63*/ perform public._formula_rechazar('forma', v_donde, format(c_forma, 'diseno.secciones.' || i || '.' || v_clave));
        end if;
      end if;
    end loop;
    -- La posición en su espacio (la rejilla de las secciones o la lista de las avanzadas): un objeto estricto con la columna (1 a 12) y la fila (1 a
    -- 200), enteros como los lee JS (la plantilla de D60–D63).
    v_pos := v_s -> 'posicion';
    if jsonb_typeof(v_pos) is distinct from 'object' then
      /*D100*/ perform public._formula_rechazar('forma', v_donde, format(c_forma, 'diseno.secciones.' || i || '.posicion'));
    end if;
    if (v_pos - array['columna', 'fila']) <> '{}'::jsonb then
      /*D101*/ perform public._formula_rechazar('forma', v_donde, format(c_forma, 'diseno.secciones.' || i || '.posicion'));
    end if;
    foreach v_clave in array array['columna', 'fila'] loop
      v_max := case v_clave when 'columna' then 12 else 200 end;
      v_f := null;
      if jsonb_typeof(v_pos -> v_clave) = 'number' then
        v_num := (v_pos -> v_clave)::numeric;
        v_f := case when abs(v_num) >= 1e-300 and abs(v_num) < v_max + 1 then v_num::float8 end;
      end if;
      if v_f is null or v_f <> trunc(v_f) or v_f < 1 or v_f > v_max then
        if v_clave = 'columna' then
          /*D102*/ perform public._formula_rechazar('forma', v_donde, format(c_forma, 'diseno.secciones.' || i || '.posicion.columna'));
        else
          /*D103*/ perform public._formula_rechazar('forma', v_donde, format(c_forma, 'diseno.secciones.' || i || '.posicion.fila'));
        end if;
      end if;
    end loop;
    if v_s ? 'relleno' and (jsonb_typeof(v_s -> 'relleno') = 'string' and (v_s ->> 'relleno') in ('minimo', 'chico', 'medio', 'grande')) is not true then
      /*D64*/ perform public._formula_rechazar('forma', v_donde, format(c_forma, 'diseno.secciones.' || i || '.relleno'));
    end if;
    if v_s ? 'separacion' and (jsonb_typeof(v_s -> 'separacion') = 'string' and (v_s ->> 'separacion') in ('chica', 'media', 'grande')) is not true then
      /*D65*/ perform public._formula_rechazar('forma', v_donde, format(c_forma, 'diseno.secciones.' || i || '.separacion'));
    end if;
    if v_s ? 'densidad' and (jsonb_typeof(v_s -> 'densidad') = 'string' and (v_s ->> 'densidad') in ('compacta', 'comoda')) is not true then
      /*D66*/ perform public._formula_rechazar('forma', v_donde, format(c_forma, 'diseno.secciones.' || i || '.densidad'));
    end if;
    if v_s ? 'letra' and (jsonb_typeof(v_s -> 'letra') = 'string' and (v_s ->> 'letra') in ('muy-chica', 'chica', 'normal', 'grande')) is not true then
      /*D67*/ perform public._formula_rechazar('forma', v_donde, format(c_forma, 'diseno.secciones.' || i || '.letra'));
    end if;
    if v_s ? 'enfasis' and (jsonb_typeof(v_s -> 'enfasis') = 'string' and (v_s ->> 'enfasis') in ('normal', 'fuerte')) is not true then
      /*D68*/ perform public._formula_rechazar('forma', v_donde, format(c_forma, 'diseno.secciones.' || i || '.enfasis'));
    end if;
    if v_s ? 'tono' and (jsonb_typeof(v_s -> 'tono') = 'string' and (v_s ->> 'tono') ~ c_id) is not true then
      /*D69*/ perform public._formula_rechazar('forma', v_donde, format(c_forma, 'diseno.secciones.' || i || '.tono'));
    end if;
    -- La alineación de sus piezas (docs/GLOSARIO.md › «Alineación (de la sección)»): arriba o abajo; sin la clave, arriba.
    if v_s ? 'alineacion' and (jsonb_typeof(v_s -> 'alineacion') = 'string' and (v_s ->> 'alineacion') in ('arriba', 'abajo')) is not true then
      /*D110*/ perform public._formula_rechazar('forma', v_donde, format(c_forma, 'diseno.secciones.' || i || '.alineacion'));
    end if;
    v_its := v_s -> 'items';
    if jsonb_typeof(v_its) is distinct from 'array' then
      /*D24*/ perform public._formula_rechazar('forma', v_donde, format(c_forma, 'diseno.secciones.' || i || '.items'));
    end if;
    if jsonb_array_length(v_its) < 1 then
      /*D34*/ perform public._formula_rechazar('forma', v_donde, format(c_forma, 'diseno.secciones.' || i || '.items'));
    end if;
    for k in 0 .. jsonb_array_length(v_its) - 1 loop
      if not public._diseno_forma_item(v_its -> k) then
        /*D25*/ perform public._formula_rechazar('forma', v_donde, format(c_forma, 'diseno.secciones.' || i || '.items.' || k));
      end if;
    end loop;
  end loop;

  -- La tarjeta del total: el nodo y sus secundarios.
  v_t := p_diseno -> 'tarjeta_total';
  if jsonb_typeof(v_t) is distinct from 'object' then
    /*D26*/ perform public._formula_rechazar('forma', null, format(c_forma, 'diseno.tarjeta_total'));
  end if;
  if (v_t - array['nodo', 'secundarios']) <> '{}'::jsonb then
    /*D27*/ perform public._formula_rechazar('forma', null, format(c_forma, 'diseno.tarjeta_total'));
  end if;
  if (jsonb_typeof(v_t -> 'nodo') = 'string' and (v_t ->> 'nodo') ~ c_id) is not true then
    /*D28*/ perform public._formula_rechazar('forma', null, format(c_forma, 'diseno.tarjeta_total.nodo'));
  end if;
  v_its := v_t -> 'secundarios';
  if jsonb_typeof(v_its) is distinct from 'array' then
    /*D29*/ perform public._formula_rechazar('forma', null, format(c_forma, 'diseno.tarjeta_total.secundarios'));
  end if;
  for k in 0 .. jsonb_array_length(v_its) - 1 loop
    if (jsonb_typeof(v_its -> k) = 'string' and (v_its ->> k) ~ c_id) is not true then
      /*D30*/ perform public._formula_rechazar('forma', null, format(c_forma, 'diseno.tarjeta_total.secundarios.' || k));
    end if;
  end loop;

  -- El bloque «Avanzado» (el total suelto, el botón y el cierre): una fila entera de la rejilla de las secciones, de 1 a 200.
  if p_diseno ? 'avanzado' then
    v_pos := p_diseno -> 'avanzado';
    if jsonb_typeof(v_pos) is distinct from 'object' then
      /*D104*/ perform public._formula_rechazar('forma', null, format(c_forma, 'diseno.avanzado'));
    end if;
    if (v_pos - 'fila') <> '{}'::jsonb then
      /*D104*/ perform public._formula_rechazar('forma', null, format(c_forma, 'diseno.avanzado'));
    end if;
    v_f := null;
    if jsonb_typeof(v_pos -> 'fila') = 'number' then
      v_num := (v_pos -> 'fila')::numeric;
      v_f := case when abs(v_num) >= 1e-300 and abs(v_num) < 201 then v_num::float8 end;
    end if;
    if v_f is null or v_f <> trunc(v_f) or v_f < 1 or v_f > 200 then
      /*D105*/ perform public._formula_rechazar('forma', null, format(c_forma, 'diseno.avanzado.fila'));
    end if;
  end if;

  if (p_diseno - array['cabecera', 'secciones', 'tarjeta_total', 'avanzado']) <> '{}'::jsonb then
    /*D31*/ perform public._formula_rechazar('forma', null, format(c_forma, 'diseno'));
  end if;
end;
$_$;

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
  if p_i ? 'letra' and (jsonb_typeof(p_i -> 'letra') = 'string' and (p_i ->> 'letra') in ('muy-chica', 'chica', 'normal', 'grande')) is not true then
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
