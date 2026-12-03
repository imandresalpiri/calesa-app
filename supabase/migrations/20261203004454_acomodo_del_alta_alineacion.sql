-- Cada tarjeta y cada campo del acomodo de un alta puede decir si va arriba o abajo (docs/GLOSARIO.md › «Acomodo del alta»): `alineacion`
-- (`arriba` | `abajo`) en la tarjeta y en el campo, y `alineacion_campos` en la tarjeta para los que no dicen la suya. Sin las claves, todo va arriba:
-- ningún acomodo guardado cambia. Misma firma: conserva su dueño y sus grants, y los `check` de las dos tablas la siguen usando.

CREATE OR REPLACE FUNCTION "public"."_acomodo_del_alta_motivo"("p" "jsonb", "p_obligatorios" "text"[], "p_falta" "text") RETURNS "text"
    LANGUAGE "plpgsql" IMMUTABLE
    SET "search_path" TO ''
    AS $_$
declare
  -- Espejo de los topes de src/shared/lib/acomodo/forma.ts; los obligatorios y su motivo, del alta que valida (`ObligatoriosDelAcomodo`).
  v_tope_de_tarjetas constant int := 20;
  v_tope_de_campos constant int := 200;
  v_tope_de_bytes constant int := 32768;
  v_tarjetas jsonb;
  v_t jsonb;
  v_c jsonb;
  v_k text;
  v_texto text;
  v_nombre text;
  v_ids text[] := '{}'::text[];
  v_claves text[] := '{}'::text[];
  v_nombres text[] := '{}'::text[];
  v_col int[] := '{}'::int[];
  v_fil int[] := '{}'::int[];
  v_anc int[] := '{}'::int[];
  v_alt int[] := '{}'::int[];
begin
  if p is null then
    return null;
  end if;
  if jsonb_typeof(p) <> 'object' or p -> 'version' is distinct from '1'::jsonb then
    return 'Este acomodo no tiene una forma que se conozca: recarga la página.';
  end if;
  if octet_length(p::text) > v_tope_de_bytes then
    return 'El acomodo pasa de 32 KB: quita tarjetas o acorta sus textos.';
  end if;
  v_tarjetas := p -> 'tarjetas';
  if jsonb_typeof(v_tarjetas) is distinct from 'array' or jsonb_array_length(v_tarjetas) = 0 then
    return 'El formulario necesita al menos una tarjeta.';
  end if;
  if jsonb_array_length(v_tarjetas) > v_tope_de_tarjetas then
    return 'Hasta 20 tarjetas.';
  end if;
  for v_t in select x.value from jsonb_array_elements(v_tarjetas) x loop
    if jsonb_typeof(v_t) <> 'object' or jsonb_typeof(v_t -> 'id') is distinct from 'string'
       or (v_t ->> 'id') !~ '^[a-z0-9-]{1,48}$' then
      return 'Una tarjeta no tiene un id válido.';
    end if;
    if (v_t ->> 'id') = any (v_ids) then
      return 'Dos tarjetas tienen el mismo id: «' || (v_t ->> 'id') || '».';
    end if;
    v_ids := v_ids || (v_t ->> 'id');
    -- Cómo se nombra en un motivo: su título o, si es el automático, su id.
    v_nombre := coalesce(case when jsonb_typeof(v_t -> 'titulo') = 'string' then v_t ->> 'titulo' end, v_t ->> 'id');
    if coalesce(jsonb_typeof(v_t -> 'titulo'), 'null') <> 'null' then
      v_texto := v_t ->> 'titulo';
      if jsonb_typeof(v_t -> 'titulo') <> 'string' or char_length(v_texto) not between 1 and 60
         or v_texto ~ '^[[:space:]]|[[:space:]]$' then
        return 'El título de «' || (v_t ->> 'id') || '» tiene de 1 a 60 letras, sin espacios en los bordes.';
      end if;
    end if;
    if coalesce(jsonb_typeof(v_t -> 'nota'), 'null') <> 'null'
       and (jsonb_typeof(v_t -> 'nota') <> 'string' or char_length(v_t ->> 'nota') > 120) then
      return 'La descripción de «' || v_nombre || '» tiene hasta 120 letras.';
    end if;
    foreach v_k in array array['columna', 'fila', 'ancho', 'alto'] loop
      if jsonb_typeof(v_t -> v_k) is distinct from 'number' or (v_t ->> v_k) !~ '^[0-9]{1,3}$' then
        return 'El lugar de «' || v_nombre || '» no se puede leer.';
      end if;
    end loop;
    if (v_t ->> 'columna')::int not between 1 and 12 or (v_t ->> 'fila')::int not between 1 and 200
       or (v_t ->> 'ancho')::int not between 1 and 12 or (v_t ->> 'alto')::int not between 1 and 6 then
      return 'El lugar de «' || v_nombre || '» va de la columna 1 a la 12, de la fila 1 a la 200, con hasta 6 filas de alto.';
    end if;
    if (v_t ->> 'columna')::int + (v_t ->> 'ancho')::int - 1 > 12 then
      return '«' || v_nombre || '» se sale de las 12 columnas.';
    end if;
    -- Sin la clave, la tarjeta sigue al formulario y sus campos van arriba.
    if v_t ? 'alineacion' and (v_t -> 'alineacion') not in ('"arriba"'::jsonb, '"abajo"'::jsonb) then
      return '«' || v_nombre || '» va arriba o abajo: elige una de las dos.';
    end if;
    if v_t ? 'alineacion_campos' and (v_t -> 'alineacion_campos') not in ('"arriba"'::jsonb, '"abajo"'::jsonb) then
      return 'Los campos de «' || v_nombre || '» van arriba o abajo: elige una de las dos.';
    end if;
    v_nombres := v_nombres || v_nombre;
    v_col := v_col || (v_t ->> 'columna')::int;
    v_fil := v_fil || (v_t ->> 'fila')::int;
    v_anc := v_anc || (v_t ->> 'ancho')::int;
    v_alt := v_alt || (v_t ->> 'alto')::int;
    if jsonb_typeof(v_t -> 'campos') is distinct from 'array' then
      return 'Los campos de «' || v_nombre || '» no se pueden leer.';
    end if;
    for v_c in select x.value from jsonb_array_elements(v_t -> 'campos') x loop
      if jsonb_typeof(v_c) <> 'object' or jsonb_typeof(v_c -> 'clave') is distinct from 'string'
         or (v_c ->> 'clave') !~ '^[a-z][a-z0-9_]{1,40}$'
         or jsonb_typeof(v_c -> 'ancho') is distinct from 'string'
         or (v_c ->> 'ancho') not in ('tercio', 'mitad', 'entera') then
        return 'Un campo de «' || v_nombre || '» no tiene una clave o un ancho válidos.';
      end if;
      -- Sin la clave, el campo sigue a su tarjeta.
      if v_c ? 'alineacion' and (v_c -> 'alineacion') not in ('"arriba"'::jsonb, '"abajo"'::jsonb) then
        return 'El campo «' || (v_c ->> 'clave') || '» va arriba o abajo: elige una de las dos.';
      end if;
      if (v_c ->> 'clave') = any (v_claves) then
        return 'El campo «' || (v_c ->> 'clave') || '» está dos veces en el formulario.';
      end if;
      v_claves := v_claves || (v_c ->> 'clave');
      if cardinality(v_claves) > v_tope_de_campos then
        return 'Hasta 200 campos en el formulario.';
      end if;
    end loop;
  end loop;
  if not (coalesce(p_obligatorios, '{}'::text[]) <@ v_claves) then
    return p_falta;
  end if;
  for i in 1 .. cardinality(v_col) loop
    for j in i + 1 .. cardinality(v_col) loop
      if v_col[i] <= v_col[j] + v_anc[j] - 1 and v_col[j] <= v_col[i] + v_anc[i] - 1
         and v_fil[i] <= v_fil[j] + v_alt[j] - 1 and v_fil[j] <= v_fil[i] + v_alt[i] - 1 then
        return 'Dos tarjetas se pisan: «' || v_nombres[i] || '» y «' || v_nombres[j] || '».';
      end if;
    end loop;
  end loop;
  return null;
end;
$_$;

COMMENT ON COLUMN "public"."ajustes_leads"."alta_acomodo" IS 'Acomodo de «Nuevo lead»: {version: 1, tarjetas: [{id, titulo, nota, columna, fila, ancho, alto, campos: [{clave, ancho: tercio|mitad|entera, alineacion?: arriba|abajo}], alineacion?: arriba|abajo, alineacion_campos?: arriba|abajo}]}. Nulo: el de fábrica. Sólo por alta_acomodo_guardar(); la forma la valida _alta_acomodo_motivo().';
