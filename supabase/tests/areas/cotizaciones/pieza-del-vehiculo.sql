-- La tarjeta del vehículo como pieza del diseño (glosario: «Lugar del vehículo»; docs/COTIZADOR.md › «El diseño de la hoja»). La pieza (`{tipo: 'vehiculo'}`, sin
-- nodo) dice en qué sección y lugar se dibuja la tarjeta del vehículo de la hoja de cotizar; no es dinero: viaja a todo nivel y también en par. Las fórmulas se
-- publican por `_preparar_publicacion()` (valida el diseño y compila la visibilidad). No depende de otro archivo (`SOLO=areas/cotizaciones/pieza-del-vehiculo.sql`);
-- cada bloque abre su transacción y la revierte. Publicar con la pieza y su rechazo en una avanzada van en `publicar-diseno.sql`.
--
-- Qué asegura:
--   V1. `cotizacion_hoja` manda la pieza en su sección y su lugar, como {tipo} más su aspecto y su posición, una sola vez: para quien ve los nodos de esa sección y
--       para quien no ve ninguno (la sección viaja con la pieza sola).
--   V2. Sin la pieza ningún ítem `vehiculo` viaja.
--   V3. Con una variante en par la pieza también viaja.
--   V5. `validar_diseno()` rechaza dos piezas (`vehiculo_repetido`), una en una avanzada (`vehiculo_en_avanzado`) y una en una sección con nivel
--       (`vehiculo_con_nivel`), con 22023, la regla en DETAIL y la sección en HINT.
--   V6. La forma: la pieza con `nodo`, con `letra` o de 13 columnas es `forma`.

-- La primera persona de la base es la dueña (la crea `humo.sql`; sola, este archivo la crea): las de las pruebas tienen que ser las siguientes.
create or replace function pg_temp.pzveh_duena() returns void language plpgsql as $f$
declare v uuid := gen_random_uuid();
begin
  if not exists (select 1 from auth.users) then
    insert into auth.users (id, email, raw_app_meta_data) values (v, v || '@ejemplo.com', '{"invitado": true}');
  end if;
end $f$;

-- Una persona con un rol propio y esas claves en todos los orígenes.
create or replace function pg_temp.pzveh_persona(p_claves text[]) returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid(); v_rol uuid; c text;
begin
  perform pg_temp.pzveh_duena();
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  insert into public.roles (clave, nombre) values ('pv_' || substr(replace(v_id::text, '-', ''), 1, 12), 'pv ' || substr(v_id::text, 1, 12)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (v_id, v_rol, true);
  foreach c in array p_claves loop
    insert into public.roles_permisos (rol_id, permiso_clave, alcance) values (v_rol, c, 'todos');
  end loop;
  return v_id;
end $f$;

-- `cotizacion_hoja` del origen como esa persona (authenticated), o {error, mensaje} si falla.
create or replace function pg_temp.pzveh_hoja(p_quien uuid, p_origen uuid) returns jsonb language plpgsql as $f$
declare v jsonb; v_e text; v_m text;
begin
  perform set_config('request.jwt.claim.sub', p_quien::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_quien, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin
    v := public.cotizacion_hoja(p_origen);
  exception when others then
    get stacked diagnostics v_m = message_text;
    v_e := sqlstate;
    reset role;
    return jsonb_build_object('error', v_e, 'mensaje', v_m);
  end;
  reset role;
  return v;
end $f$;

-- La fórmula de las pruebas: la variante `v` (en par con `p_en_par`), `precio` y `flete` abiertos, `reservado` (que en el diseño sólo ve «costos») y el total.
create or replace function pg_temp.pzveh_definicion(p_en_par boolean) returns jsonb language sql as $f$
  select jsonb_build_object('nodos', jsonb_build_array(
      jsonb_build_object('id', 'tc', 'tipo', 'tipo_cambio', 'clave', 'oficial', 'etiqueta', 'TC', 'formato', 'raw'),
      jsonb_build_object('id', 'v', 'tipo', 'opcion', 'etiqueta', 'Contenedor', 'opciones', jsonb_build_array(
          jsonb_build_object('clave', 'c20', 'etiqueta', '20 pies', 'titulo', 'Un vehículo en 20 pies'),
          jsonb_build_object('clave', 'c40', 'etiqueta', '40 pies', 'titulo', 'Dos vehículos en 40 pies')))
        || case when p_en_par then '{"en_par": true}'::jsonb else '{"por_defecto": "c20"}'::jsonb end,
      jsonb_build_object('id', 'precio', 'tipo', 'input', 'etiqueta', 'Precio', 'bucket', 'origen'),
      jsonb_build_object('id', 'flete', 'tipo', 'input', 'etiqueta', 'Flete', 'bucket', 'origen', 'solo_en', jsonb_build_array('c40')),
      jsonb_build_object('id', 'reservado', 'tipo', 'input', 'etiqueta', 'RESERVADO-PV', 'bucket', 'origen'),
      jsonb_build_object('id', 'total', 'tipo', 'calculo', 'op', 'suma', 'de', jsonb_build_array('precio', 'flete', 'reservado'), 'etiqueta', 'Total PV',
                         'salida', 'total', 'bucket', 'origen')),
    'buckets', jsonb_build_object('origen', 'tc'))
$f$;

-- El diseño de las pruebas: «datos» (la variante, precio y flete) y «extra», principal y sin nivel, con `reservado` sólo para «costos» y, con `p_pieza`, la tarjeta del
-- vehículo de 6 columnas antes de él (quien no tiene «costos» ve la sección con la pieza sola).
create or replace function pg_temp.pzveh_diseno(p_pieza boolean) returns jsonb language sql as $f$
  select jsonb_build_object('cabecera', jsonb_build_object('ver_total_bs', false, 'modos', '[]'::jsonb),
    'secciones', jsonb_build_array(
      jsonb_build_object('id', 'datos', 'titulo', 'Datos', 'presentacion', 'principal', 'items', jsonb_build_array(
        jsonb_build_object('tipo', 'variante', 'nodo', 'v'), jsonb_build_object('tipo', 'celda', 'nodo', 'precio', 'ancho', 'mitad'),
        jsonb_build_object('tipo', 'celda', 'nodo', 'flete', 'ancho', 'mitad'))),
      jsonb_build_object('id', 'extra', 'titulo', 'Extra', 'presentacion', 'principal', 'items',
        case when p_pieza then '[{"tipo": "vehiculo", "ancho": 6}]'::jsonb else '[]'::jsonb end
        || '[{"tipo": "celda", "nodo": "reservado", "ancho": "mitad", "nivel_ver": "costos", "nivel_editar": "costos"}]'::jsonb)),
    'tarjeta_total', jsonb_build_object('nodo', 'total', 'secundarios', '[]'::jsonb))
$f$;

-- Un origen con la fórmula publicada.
create or replace function pg_temp.pzveh_terreno(p_pieza boolean, p_en_par boolean default false) returns uuid language plpgsql as $f$
declare o uuid; v_def jsonb := pg_temp.pzveh_definicion(p_en_par); v_dis jsonb := pg_temp.pzveh_diseno(p_pieza);
begin
  insert into public.origenes (clave, nombre) values ('pv_' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 20), 'pv origen ' || substr(gen_random_uuid()::text, 1, 8)) returning id into o;
  insert into public.formulas (origen_id, version, estado, definicion, params, diseno, visibilidad)
  values (o, 1, 'publicada', v_def, '{}', v_dis, public._preparar_publicacion(v_def, '{}'::jsonb, v_dis, false));
  return o;
end $f$;

-- Los ítems de una hoja, en orden: «sección/tipo:nodo».
create or replace function pg_temp.pzveh_items(p jsonb) returns text[] language sql as $f$
  select coalesce(array_agg((s.v ->> 'id') || '/' || (i.v ->> 'tipo') || ':' || coalesce(i.v ->> 'nodo', '') order by s.o, i.o), '{}')
    from jsonb_array_elements(coalesce(p -> 'secciones', '[]'::jsonb)) with ordinality s (v, o),
         jsonb_array_elements(s.v -> 'items') with ordinality i (v, o)
$f$;

-- La regla y el hint de un rechazo de `validar_diseno()` (22023), o 'sin error'.
create or replace function pg_temp.pzveh_motivo(p_diseno jsonb) returns text language plpgsql as $f$
declare v_d text; v_h text;
begin
  perform public.validar_diseno(pg_temp.pzveh_definicion(false), p_diseno, array['costos'], '{}', '{}');
  return 'sin error';
exception when others then
  get stacked diagnostics v_d = pg_exception_detail, v_h = pg_exception_hint;
  return sqlstate || ':' || coalesce(v_d, '-') || '@' || coalesce(v_h, '');
end $f$;

-- El diseño con la sección «extra» cambiada por `p_extra` (sus claves se suman a las de la sección).
create or replace function pg_temp.pzveh_con_extra(p_extra jsonb) returns jsonb language sql as $f$
  select jsonb_set(pg_temp.pzveh_diseno(true), '{secciones,1}', (pg_temp.pzveh_diseno(true) -> 'secciones' -> 1) || p_extra)
$f$;

-- @test pieza del vehículo: V1 viaja en su sección y su lugar, con su aspecto y su posición, a quien ve los nodos de la sección y a quien no ve ninguno
begin;
do $$
declare
  o uuid := pg_temp.pzveh_terreno(true);
  sin uuid := pg_temp.pzveh_persona(array['cotizaciones.ver', 'cotizaciones.crear', 'cotizaciones.editar']);
  con uuid := pg_temp.pzveh_persona(array['cotizaciones.ver', 'cotizaciones.crear', 'cotizaciones.editar', 'cotizaciones.nivel.costos.ver', 'cotizaciones.nivel.costos.editar']);
  v_quien uuid; r jsonb; v_con boolean;
  v_pieza constant jsonb := '{"tipo": "vehiculo", "ancho": 6, "posicion": {"columna": 1, "fila": 1}}';
  v_datos constant text[] := array['datos/variante:v', 'datos/celda:precio', 'datos/celda:flete'];
begin
  foreach v_quien in array array[sin, con] loop
    v_con := v_quien = con;
    r := pg_temp.pzveh_hoja(v_quien, o);
    if r ? 'error' or r ->> 'estado' is distinct from 'lista' then raise exception 'V1: no hay hoja (con el nivel: %): %', v_con, r; end if;
    if pg_temp.pzveh_items(r) is distinct from (v_datos || array['extra/vehiculo:'] || case when v_con then array['extra/celda:reservado'] else '{}'::text[] end) then
      raise exception 'V1: los ítems (con el nivel: %): %', v_con, pg_temp.pzveh_items(r);
    end if;
    if r -> 'secciones' -> 1 -> 'items' -> 0 is distinct from v_pieza then
      raise exception 'V1: la pieza (con el nivel: %): %', v_con, r -> 'secciones' -> 1 -> 'items' -> 0;
    end if;
    if (r -> 'secciones' -> 1 ->> 'id') is distinct from 'extra' or (r -> 'secciones' -> 1) ? 'nivel_ver' then
      raise exception 'V1: la sección de la pieza (con el nivel: %): %', v_con, r -> 'secciones' -> 1;
    end if;
  end loop;
end $$;
rollback;

-- @test pieza del vehículo: V2 sin la pieza ningún ítem vehiculo viaja; V3 con una variante en par la pieza también viaja
begin;
do $$
declare
  o_sin uuid := pg_temp.pzveh_terreno(false); o_par uuid := pg_temp.pzveh_terreno(true, true);
  sin uuid := pg_temp.pzveh_persona(array['cotizaciones.ver', 'cotizaciones.crear', 'cotizaciones.editar']);
  con uuid := pg_temp.pzveh_persona(array['cotizaciones.ver', 'cotizaciones.crear', 'cotizaciones.editar', 'cotizaciones.nivel.costos.ver', 'cotizaciones.nivel.costos.editar']);
  v_quien uuid; r jsonb;
begin
  foreach v_quien in array array[sin, con] loop
    r := pg_temp.pzveh_hoja(v_quien, o_sin);
    if r ? 'error' then raise exception 'V2: no hay hoja: %', r; end if;
    if exists (select 1 from jsonb_path_query(r, 'strict $.secciones[*].items[*]') i where i ->> 'tipo' = 'vehiculo') then raise exception 'V2: sin la pieza viaja una'; end if;
    r := pg_temp.pzveh_hoja(v_quien, o_par);
    if r ? 'error' or r -> 'par' ->> 'nodo' is distinct from 'v' then raise exception 'V3: la hoja no está en par: %', r; end if;
    if (select count(*) from jsonb_path_query(r, 'strict $.secciones[*].items[*]') i where i = '{"tipo": "vehiculo", "ancho": 6, "posicion": {"columna": 1, "fila": 1}}'::jsonb) <> 1 then
      raise exception 'V3: en par la pieza no viaja una vez (con el nivel: %): %', v_quien = con, pg_temp.pzveh_items(r);
    end if;
  end loop;
end $$;
rollback;

-- @test pieza del vehículo: V5 dos piezas, una en una avanzada o en una sección con nivel se rechazan con su regla y la sección; V6 la forma
do $$
declare v text;
begin
  if pg_temp.pzveh_motivo(pg_temp.pzveh_diseno(true)) <> 'sin error' then raise exception 'V5: el diseño con la pieza no valida: %', pg_temp.pzveh_motivo(pg_temp.pzveh_diseno(true)); end if;
  v := pg_temp.pzveh_motivo(jsonb_set(pg_temp.pzveh_diseno(true), '{secciones,0,items}', (pg_temp.pzveh_diseno(true) -> 'secciones' -> 0 -> 'items') || '[{"tipo": "vehiculo"}]'::jsonb));
  if v <> '22023:vehiculo_repetido@extra' then raise exception 'V5: dos piezas: %', v; end if;
  v := pg_temp.pzveh_motivo(pg_temp.pzveh_con_extra('{"presentacion": "avanzado"}'));
  if v <> '22023:vehiculo_en_avanzado@extra' then raise exception 'V5: en una avanzada: %', v; end if;
  v := pg_temp.pzveh_motivo(pg_temp.pzveh_con_extra('{"nivel_ver": "costos", "nivel_editar": "costos"}'));
  if v <> '22023:vehiculo_con_nivel@extra' then raise exception 'V5: con nivel: %', v; end if;
  foreach v in array array['{"nodo": "precio"}', '{"letra": "grande"}', '{"ancho": 13}'] loop
    if pg_temp.pzveh_motivo(jsonb_set(pg_temp.pzveh_diseno(true), '{secciones,1,items,0}', '{"tipo": "vehiculo"}'::jsonb || v::jsonb)) not like '22023:forma@%' then
      raise exception 'V6: la pieza con % no es forma: %', v, pg_temp.pzveh_motivo(jsonb_set(pg_temp.pzveh_diseno(true), '{secciones,1,items,0}', '{"tipo": "vehiculo"}'::jsonb || v::jsonb));
    end if;
  end loop;
end $$;
