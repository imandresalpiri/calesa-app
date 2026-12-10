-- El color propio de una celda de la hoja (glosario: «Color (del catálogo)»; docs/COTIZADOR.md › «El diseño de la hoja»): un `tono` opcional en el ítem
-- `celda` del diseño, que pisa al de su grupo sólo en esa celda. Las fórmulas se publican por `_preparar_publicacion()` (valida el diseño y compila la
-- visibilidad). No depende de otro archivo (`SOLO=areas/cotizaciones/color-de-la-celda.sql`); cada bloque abre su transacción y la revierte. Compara
-- claves y hojas de la respuesta, nunca texto suelto.
--
-- Qué asegura:
--   C1. `cotizacion_hoja`: la celda con color propio lo trae; su vecina del mismo grupo, el del grupo; `tonos` trae las filas de los dos. Una celda
--       sin color propio y el subtotal quedan igual que con un diseño sin ninguno.
--   C2. `cotizacion_hoja_guardada` de una cotización de esa versión: lo mismo.
--   C3. Quien no ve la celda (su nivel) no recibe la celda ni, si nada más lo pinta, la fila de su color en `tonos`.
--   C4. `validar_diseno()`: el color de una celda que no está en el catálogo da 22023 con `tono_inexistente` en DETAIL y su nodo en HINT; con el de la
--       sección también fuera, manda la sección. La forma: un color que no es una clave, o un color en un subtotal, es `forma`.
--   C5. Un color que sólo nombra una celda (un borrador o una versión archivada): `_tono_en_uso()` lo encuentra por el índice de expresión
--       (`formulas_tonos_del_diseno_idx`), `tono_eliminar` da 23503 con la fórmula que lo usa, y sin esa celda se elimina.

-- La primera persona de la base es la dueña (la crea `humo.sql`; sola, este archivo la crea): las de las pruebas tienen que ser las siguientes.
create or replace function pg_temp.colcel_duena() returns void language plpgsql as $f$
declare v uuid := gen_random_uuid();
begin
  if not exists (select 1 from auth.users) then
    insert into auth.users (id, email, raw_app_meta_data) values (v, v || '@ejemplo.com', '{"invitado": true}');
  end if;
end $f$;

-- Una persona con un rol propio y esas claves en todos los orígenes.
create or replace function pg_temp.colcel_persona(p_claves text[]) returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid(); v_rol uuid; c text;
begin
  perform pg_temp.colcel_duena();
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  insert into public.roles (clave, nombre) values ('cc_' || substr(replace(v_id::text, '-', ''), 1, 12), 'cc ' || substr(v_id::text, 1, 12)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (v_id, v_rol, true);
  foreach c in array p_claves loop
    insert into public.roles_permisos (rol_id, permiso_clave, alcance) values (v_rol, c, 'todos');
  end loop;
  return v_id;
end $f$;

-- Corre `p_sql` como esa persona (authenticated): su jsonb, o {error, mensaje} si falla.
create or replace function pg_temp.colcel_corre(p_quien uuid, p_sql text) returns jsonb language plpgsql as $f$
declare v jsonb; v_e text; v_m text;
begin
  perform set_config('request.jwt.claim.sub', p_quien::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_quien, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin
    execute p_sql into v;
  exception when others then
    get stacked diagnostics v_m = message_text;
    v_e := sqlstate;
    reset role;
    return jsonb_build_object('error', v_e, 'mensaje', v_m);
  end;
  reset role;
  return v;
end $f$;

-- Tres colores de prueba en el catálogo (los del grupo, de una celda y de la celda reservada), con los colores de «verde».
create or replace function pg_temp.colcel_colores() returns void language sql as $f$
  insert into public.tonos (clave, nombre, hex, claro_fondo, claro_borde, claro_tinta, oscuro_fondo, oscuro_borde, oscuro_tinta)
  select x.clave, x.nombre, '#31869b', t.claro_fondo, t.claro_borde, t.claro_tinta, t.oscuro_fondo, t.oscuro_borde, t.oscuro_tinta
    from public.tonos t, (values ('colcel_a', 'Colcel A'), ('colcel_b', 'Colcel B'), ('colcel_c', 'Colcel C')) x (clave, nombre)
   where t.clave = 'verde'
$f$;

-- La fórmula: `precio`, `flete` y `reservado` en el grupo «compra» (color `colcel_a`), el subtotal `neto` (sin grupo: sumar miembros desde el grupo
-- los contaría dos veces) y el total.
create or replace function pg_temp.colcel_definicion() returns jsonb language sql as $f$
  select jsonb_build_object('nodos', jsonb_build_array(
      jsonb_build_object('id', 'tc', 'tipo', 'tipo_cambio', 'clave', 'oficial', 'etiqueta', 'TC', 'formato', 'raw'),
      jsonb_build_object('id', 'precio', 'tipo', 'input', 'etiqueta', 'Precio', 'grupo', 'compra'),
      jsonb_build_object('id', 'flete', 'tipo', 'input', 'etiqueta', 'Flete', 'grupo', 'compra'),
      jsonb_build_object('id', 'reservado', 'tipo', 'input', 'etiqueta', 'Reservado', 'grupo', 'compra'),
      jsonb_build_object('id', 'neto', 'tipo', 'calculo', 'op', 'suma', 'de', jsonb_build_array('precio', 'flete'), 'etiqueta', 'Neto'),
      jsonb_build_object('id', 'total', 'tipo', 'calculo', 'op', 'suma', 'de', jsonb_build_array('precio', 'flete', 'reservado'), 'etiqueta', 'Total',
                         'salida', 'total')),
    'buckets', jsonb_build_object('origen', 'tc'), 'total_en', 'tc',
    'grupos', jsonb_build_array(jsonb_build_object('id', 'compra', 'etiqueta', 'Compra', 'tono', 'colcel_a', 'bucket', 'origen')))
$f$;

-- El diseño: «datos» con `precio` (color propio `p_precio`, sin él si es nulo), `flete`, el subtotal `neto` y `reservado` (sólo «costos», color propio
-- `p_reservado`).
create or replace function pg_temp.colcel_diseno(p_precio text, p_reservado text) returns jsonb language sql as $f$
  select jsonb_build_object('cabecera', jsonb_build_object('ver_total_bs', false, 'modos', '[]'::jsonb),
    'secciones', jsonb_build_array(
      jsonb_build_object('id', 'datos', 'titulo', 'Datos', 'presentacion', 'principal', 'items', jsonb_build_array(
        jsonb_strip_nulls(jsonb_build_object('tipo', 'celda', 'nodo', 'precio', 'ancho', 'mitad', 'tono', p_precio)),
        jsonb_build_object('tipo', 'celda', 'nodo', 'flete', 'ancho', 'mitad'),
        jsonb_build_object('tipo', 'subtotal', 'nodo', 'neto'),
        jsonb_strip_nulls(jsonb_build_object('tipo', 'celda', 'nodo', 'reservado', 'ancho', 'mitad', 'nivel_ver', 'costos', 'nivel_editar', 'costos',
                                             'tono', p_reservado))))),
    'tarjeta_total', jsonb_build_object('nodo', 'total', 'secundarios', '[]'::jsonb))
$f$;

-- Un origen con la fórmula publicada con ese diseño; devuelve {o, f}.
create or replace function pg_temp.colcel_terreno(p_diseno jsonb) returns jsonb language plpgsql as $f$
declare o uuid; f uuid; v_def jsonb := pg_temp.colcel_definicion();
begin
  insert into public.origenes (clave, nombre) values ('cc_' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 20), 'cc origen ' || substr(gen_random_uuid()::text, 1, 8)) returning id into o;
  insert into public.formulas (origen_id, version, estado, definicion, params, diseno, visibilidad)
  values (o, 1, 'publicada', v_def, '{}', p_diseno, public._preparar_publicacion(v_def, '{}'::jsonb, p_diseno, false)) returning id into f;
  return jsonb_build_object('o', o, 'f', f);
end $f$;

-- Una cotización de esa versión escrita como postgres, de `p_quien`.
create or replace function pg_temp.colcel_cotizacion(t jsonb, p_quien uuid) returns uuid language plpgsql as $f$
declare v_ent jsonb; v_res jsonb; c uuid;
begin
  v_ent := '{"inputs": {"precio": 100, "flete": 20, "reservado": 5}, "banderas": {}, "overrides": {}, "vehiculo": {}, "tablas": {}}'::jsonb
           || jsonb_build_object('tipos_cambio', jsonb_build_object('oficial', (select valor from public.tipos_cambio where clave = 'oficial')));
  v_res := public.evaluar_formula(pg_temp.colcel_definicion(), '{}', v_ent, null);
  insert into public.cotizaciones (origen_id, creado_por, formula_id, valores, fuentes, tipos_cambio, totales, total_base)
  values ((t ->> 'o')::uuid, p_quien, (t ->> 'f')::uuid, v_res -> 'valores', v_res -> 'fuentes', v_ent -> 'tipos_cambio', v_res -> 'totales',
          (v_res #>> '{totales,usd}')::numeric)
  returning id into c;
  return c;
end $f$;

-- El ítem de un nodo en una hoja, y las claves de `tonos`, en orden.
create or replace function pg_temp.colcel_item(r jsonb, p_nodo text) returns jsonb language sql as $f$
  select i from jsonb_path_query(r, 'strict $.secciones[*].items[*]') i where i ->> 'nodo' = p_nodo limit 1
$f$;
create or replace function pg_temp.colcel_tonos(r jsonb) returns text[] language sql as $f$
  select coalesce(array_agg(t ->> 'clave' order by t ->> 'clave'), '{}') from jsonb_path_query(r, 'strict $.tonos[*]') t
$f$;

-- Lo que comparten C1 y C2: con el nivel, precio con el suyo, flete, el subtotal y reservado (el suyo); sin él, sin reservado ni su color. Flete y el
-- subtotal son los mismos ítems que con un diseño sin colores propios, y precio también salvo su `tono`.
create or replace function pg_temp.colcel_revisar(p_bloque text, r jsonb, r_antes jsonb, p_con_nivel boolean) returns void language plpgsql as $f$
begin
  if r ? 'error' or r_antes ? 'error' then raise exception '%: no hay hoja: % / %', p_bloque, r, r_antes; end if;
  if pg_temp.colcel_item(r, 'precio') ->> 'tono' is distinct from 'colcel_b' then
    raise exception '%: precio no trae su color: %', p_bloque, pg_temp.colcel_item(r, 'precio');
  end if;
  if pg_temp.colcel_item(r_antes, 'precio') ->> 'tono' is distinct from 'colcel_a'
     or pg_temp.colcel_item(r, 'precio') - 'tono' is distinct from pg_temp.colcel_item(r_antes, 'precio') - 'tono' then
    raise exception '%: precio cambió algo más que su color: % / %', p_bloque, pg_temp.colcel_item(r, 'precio'), pg_temp.colcel_item(r_antes, 'precio');
  end if;
  if pg_temp.colcel_item(r, 'flete') ->> 'tono' is distinct from 'colcel_a' or pg_temp.colcel_item(r, 'flete') is distinct from pg_temp.colcel_item(r_antes, 'flete') then
    raise exception '%: flete no sigue al grupo: %', p_bloque, pg_temp.colcel_item(r, 'flete');
  end if;
  if pg_temp.colcel_item(r, 'neto') is null or pg_temp.colcel_item(r, 'neto') is distinct from pg_temp.colcel_item(r_antes, 'neto') then
    raise exception '%: el subtotal cambió: %', p_bloque, pg_temp.colcel_item(r, 'neto');
  end if;
  if p_con_nivel then
    if pg_temp.colcel_item(r, 'reservado') ->> 'tono' is distinct from 'colcel_c' then
      raise exception '%: reservado no trae su color: %', p_bloque, pg_temp.colcel_item(r, 'reservado');
    end if;
    if pg_temp.colcel_tonos(r) is distinct from array['colcel_a', 'colcel_b', 'colcel_c'] then raise exception '%: los tonos: %', p_bloque, pg_temp.colcel_tonos(r); end if;
  else
    if pg_temp.colcel_item(r, 'reservado') is not null then raise exception '%: sin el nivel viaja reservado', p_bloque; end if;
    if pg_temp.colcel_tonos(r) is distinct from array['colcel_a', 'colcel_b'] then raise exception '%: los tonos sin el nivel: %', p_bloque, pg_temp.colcel_tonos(r); end if;
  end if;
  if pg_temp.colcel_tonos(r_antes) is distinct from array['colcel_a'] then raise exception '%: los tonos sin colores propios: %', p_bloque, pg_temp.colcel_tonos(r_antes); end if;
end $f$;

-- La regla y el hint de un rechazo de `validar_diseno()` (22023), o 'sin error'; el catálogo es el de los tres colores de prueba.
create or replace function pg_temp.colcel_motivo(p_diseno jsonb) returns text language plpgsql as $f$
declare v_d text; v_h text;
begin
  perform public.validar_diseno(pg_temp.colcel_definicion(), p_diseno, array['costos'], '{}', array['colcel_a', 'colcel_b', 'colcel_c']);
  return 'sin error';
exception when others then
  get stacked diagnostics v_d = pg_exception_detail, v_h = pg_exception_hint;
  return sqlstate || ':' || coalesce(v_d, '-') || '@' || coalesce(v_h, '');
end $f$;

-- @test color de la celda: C1 cotizacion_hoja trae el color propio de la celda y el del grupo en su vecina, y el subtotal igual; C3 sin el nivel, ni la celda ni su color
begin;
do $$
declare
  t jsonb; t_antes jsonb;
  sin uuid := pg_temp.colcel_persona(array['cotizaciones.ver', 'cotizaciones.crear', 'cotizaciones.editar']);
  con uuid := pg_temp.colcel_persona(array['cotizaciones.ver', 'cotizaciones.crear', 'cotizaciones.editar', 'cotizaciones.nivel.costos.ver', 'cotizaciones.nivel.costos.editar']);
  v_quien uuid;
begin
  perform pg_temp.colcel_colores();
  t := pg_temp.colcel_terreno(pg_temp.colcel_diseno('colcel_b', 'colcel_c'));
  t_antes := pg_temp.colcel_terreno(pg_temp.colcel_diseno(null, null));
  foreach v_quien in array array[sin, con] loop
    perform pg_temp.colcel_revisar(case when v_quien = con then 'C1' else 'C3' end,
                                   pg_temp.colcel_corre(v_quien, format('select public.cotizacion_hoja(%L)', t ->> 'o')),
                                   pg_temp.colcel_corre(v_quien, format('select public.cotizacion_hoja(%L)', t_antes ->> 'o')),
                                   v_quien = con);
  end loop;
end $$;
rollback;

-- @test color de la celda: C2 cotizacion_hoja_guardada de una cotización de esa versión trae lo mismo, con y sin el nivel
begin;
do $$
declare
  t jsonb; t_antes jsonb;
  sin uuid := pg_temp.colcel_persona(array['cotizaciones.ver', 'cotizaciones.crear', 'cotizaciones.editar']);
  con uuid := pg_temp.colcel_persona(array['cotizaciones.ver', 'cotizaciones.crear', 'cotizaciones.editar', 'cotizaciones.nivel.costos.ver', 'cotizaciones.nivel.costos.editar']);
  v_quien uuid;
begin
  perform pg_temp.colcel_colores();
  t := pg_temp.colcel_terreno(pg_temp.colcel_diseno('colcel_b', 'colcel_c'));
  t_antes := pg_temp.colcel_terreno(pg_temp.colcel_diseno(null, null));
  foreach v_quien in array array[sin, con] loop
    perform pg_temp.colcel_revisar('C2',
                                   pg_temp.colcel_corre(v_quien, format('select public.cotizacion_hoja_guardada(%L)', pg_temp.colcel_cotizacion(t, v_quien))),
                                   pg_temp.colcel_corre(v_quien, format('select public.cotizacion_hoja_guardada(%L)', pg_temp.colcel_cotizacion(t_antes, v_quien))),
                                   v_quien = con);
  end loop;
end $$;
rollback;

-- @test color de la celda: C4 validar_diseno rechaza el color de una celda fuera del catálogo (después de la sección) y la forma de un color que no es una clave o va en un subtotal
do $$
declare v text; v_mala jsonb;
begin
  v := pg_temp.colcel_motivo(pg_temp.colcel_diseno('colcel_b', 'colcel_c'));
  if v <> 'sin error' then raise exception 'C4: el diseño con colores propios no valida: %', v; end if;
  v := pg_temp.colcel_motivo(pg_temp.colcel_diseno('colcel_x', null));
  if v <> '22023:tono_inexistente@precio' then raise exception 'C4: el color de la celda fuera del catálogo: %', v; end if;
  v := pg_temp.colcel_motivo(jsonb_set(pg_temp.colcel_diseno('colcel_x', null), '{secciones,0,tono}', '"colcel_y"'));
  if v <> '22023:tono_inexistente@datos' then raise exception 'C4: con la sección también fuera, manda la sección: %', v; end if;
  foreach v_mala in array array['"Mala"', '7', '"#ff0000"']::jsonb[] loop
    v := pg_temp.colcel_motivo(jsonb_set(pg_temp.colcel_diseno(null, null), '{secciones,0,items,0,tono}', v_mala));
    if v not like '22023:forma@%' then raise exception 'C4: el color % en una celda no es forma: %', v_mala, v; end if;
  end loop;
  v := pg_temp.colcel_motivo(jsonb_set(pg_temp.colcel_diseno(null, null), '{secciones,0,items,2,tono}', '"colcel_a"'));
  if v not like '22023:forma@%' then raise exception 'C4: un subtotal con color no es forma: %', v; end if;
end $$;

-- @test color de la celda: C5 un color que sólo nombra una celda (borrador o archivada) está en uso por el índice, no se elimina y, sin la celda, sí
begin;
do $$
declare
  t jsonb; v_id uuid; v_ver timestamptz; r jsonb; v_plan text; v_linea text; v_estado text;
  cfg uuid := pg_temp.colcel_persona(array['cotizaciones.configurar']);
  v_nombre text;
begin
  perform pg_temp.colcel_colores();
  -- El origen publica sin colores propios: `colcel_c` no lo nombra ninguna fórmula.
  t := pg_temp.colcel_terreno(pg_temp.colcel_diseno(null, null));
  v_nombre := (select nombre from public.origenes where id = (t ->> 'o')::uuid);
  select id, actualizado_en into v_id, v_ver from public.tonos where clave = 'colcel_c';
  if public._tono_en_uso('colcel_c') is not null then raise exception 'C5: un color libre figura en uso'; end if;
  foreach v_estado in array array['borrador', 'archivada'] loop
    -- La archivada lleva la visibilidad de la publicada (una versión que no es borrador la exige).
    insert into public.formulas (origen_id, version, estado, definicion, params, diseno, visibilidad)
    values ((t ->> 'o')::uuid, case when v_estado = 'archivada' then 9001 end, v_estado::public.estado_version, pg_temp.colcel_definicion(), '{}',
            pg_temp.colcel_diseno(null, 'colcel_c'),
            case when v_estado = 'archivada' then (select visibilidad from public.formulas where id = (t ->> 'f')::uuid) end);
    if public._tono_en_uso('colcel_c') is distinct from v_nombre then raise exception 'C5: % no cuenta el color de la celda: %', v_estado, public._tono_en_uso('colcel_c'); end if;
    -- Por el índice de expresión: con el recorrido apagado, el plan lo nombra y la fila aparece.
    set local enable_seqscan = off;
    v_plan := '';
    for v_linea in execute 'explain (format text) select f.id from public.formulas f where public._tonos_del_diseno(f.diseno) @> ''["colcel_c"]''::jsonb' loop
      v_plan := v_plan || v_linea || ' / ';
    end loop;
    if v_plan not like '%formulas_tonos_del_diseno_idx%' then raise exception 'C5: no entra por el índice: %', v_plan; end if;
    if not exists (select 1 from public.formulas f where public._tonos_del_diseno(f.diseno) @> '["colcel_c"]'::jsonb and f.estado::text = v_estado) then
      raise exception 'C5: el índice no devuelve la % que lo nombra', v_estado;
    end if;
    reset enable_seqscan;
    r := pg_temp.colcel_corre(cfg, format('select public.tono_eliminar(%L, %L)', v_id, v_ver));
    if r ->> 'error' is distinct from '23503' or r ->> 'mensaje' not like format('«Colcel C» lo usa la fórmula de «%s»%%', v_nombre) then
      raise exception 'C5: eliminar el color de una celda (%): %', v_estado, r;
    end if;
    delete from public.formulas where origen_id = (t ->> 'o')::uuid and estado::text = v_estado;
  end loop;
  if public._tono_en_uso('colcel_c') is not null then raise exception 'C5: sin la celda sigue en uso'; end if;
  r := pg_temp.colcel_corre(cfg, format('select public.tono_eliminar(%L, %L)', v_id, v_ver));
  if r ? 'error' or exists (select 1 from public.tonos where id = v_id) then raise exception 'C5: sin la celda no se elimina: %', r; end if;
end $$;
rollback;
