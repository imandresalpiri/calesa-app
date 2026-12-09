-- La ayuda de una celda en el Modo Live en la base (docs/GLOSARIO.md › «Ayuda en el Live», docs/COTIZADOR.md › «La ayuda en el Live»): la forma de lo que un
-- bloque esconde (`oculto_en_live`, `columnas_ocultas_en_live`, `filas_ocultas_en_live`, `titulo_en_live`; qué diseño da cada marca lo cubre el corpus), lo
-- que `cotizacion_hoja()` manda de eso (el lugar de cada tabla y sus columnas ocultas, nunca sus filas) y la tabla que `cotizacion_tabla(…, p_nodo, p_bloque)`
-- devuelve para la hoja del Live: sin las filas ni las columnas ocultas, con el título del Live, viva o congelada. Sobre la semilla `planilla_usa` publicada en
-- un origen propio, con tablas propias: la celda «Flete» es del nivel «costos» (la de `subasta_usa`, la de la demo, no tiene niveles).
-- Corre en PGlite (`pnpm db:probar`, después de la lista fija); cada bloque arma su terreno dentro de su transacción y la revierte.

create or replace function pg_temp.ael_como(p_quien uuid) returns void language plpgsql as $f$
begin
  perform set_config('request.jwt.claim.sub', p_quien::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_quien, 'role', 'authenticated')::text, true);
end $f$;

-- Corre un SQL como esa persona (authenticated): su resultado, o {error, detail, hint, mensaje} si falla.
create or replace function pg_temp.ael_corre(p_quien uuid, p_sql text) returns jsonb language plpgsql as $f$
declare v jsonb; v_d text; v_h text; v_m text; v_e text;
begin
  perform pg_temp.ael_como(p_quien);
  set local role authenticated;
  begin
    execute p_sql into v;
  exception when others then
    get stacked diagnostics v_d = pg_exception_detail, v_h = pg_exception_hint, v_m = message_text;
    v_e := sqlstate;
    reset role;
    return jsonb_build_object('error', v_e, 'detail', v_d, 'hint', v_h, 'mensaje', v_m);
  end;
  reset role;
  return coalesce(v, '{}'::jsonb);
end $f$;

-- Una persona con un rol propio y esas claves en ese origen.
create or replace function pg_temp.ael_persona(p_id uuid, p_origen uuid, p_claves text[]) returns void language plpgsql as $f$
declare v_rol uuid; c text;
begin
  insert into auth.users (id, email, raw_app_meta_data) values (p_id, p_id || '@ejemplo.com', '{"invitado": true}');
  update public.perfiles set nombre = 'Live ' || right(p_id::text, 4), invitacion_aceptada_en = now() where id = p_id;
  delete from public.usuarios_roles where usuario_id = p_id;
  insert into public.roles (clave, nombre) values ('ael_' || right(p_id::text, 4), 'Live ' || right(p_id::text, 4)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (p_id, v_rol, true);
  foreach c in array p_claves loop
    insert into public.roles_permisos (rol_id, permiso_clave, origen_id, alcance)
    values (v_rol, c, case when c like 'cotizaciones.nivel.%' then null else p_origen end, 'todos');
  end loop;
end $f$;

-- Una tabla de referencia del origen con esas columnas y esas filas (en ese orden).
create or replace function pg_temp.ael_tabla(p_origen uuid, p_clave text, p_columnas text[], p_filas jsonb) returns void language plpgsql as $f$
declare v uuid;
begin
  insert into public.tablas_referencia (origen_id, clave, nombre, columnas)
  values (p_origen, p_clave, 'Tabla ' || p_clave,
          (select jsonb_agg(jsonb_build_object('clave', c, 'etiqueta', initcap(c), 'tipo', 'texto') order by o) from unnest(p_columnas) with ordinality x (c, o)))
  returning id into v;
  insert into public.tablas_referencia_filas (tabla_id, valores, orden) select v, f.value, (f.ord - 1)::smallint from jsonb_array_elements(p_filas) with ordinality f (value, ord);
end $f$;

-- Las filas de las tarifas: «scz» es la que se oculta en el Live.
create or replace function pg_temp.ael_filas() returns jsonb language sql as $f$
  select '[{"destino": "lpz", "cliente": 100, "oficina": 80}, {"destino": "scz", "cliente": 120, "oficina": 90}, {"destino": "cbba", "cliente": 110.5, "oficina": 85}]'::jsonb
$f$;

-- El origen `p_clave` con quien lo configura (`q`, con «costos») y la asesora (`a`, sin «costos»); las tablas `ael_tarifas` y `ael_muchas` (1.001 filas) y la
-- semilla `planilla_usa` guardada y publicada por `q` con esta ayuda en «Remate» (bloques: 0 título, 1 texto oculto, 2 las tarifas con lo que esconden, 3 las
-- muchas con una fila oculta) y la de «Flete» (sin nada oculto: la ayuda de antes del Live). Devuelve {o, f}.
create or replace function pg_temp.ael_terreno(p_clave text) returns jsonb language plpgsql as $f$
declare
  o uuid; s public.formulas; d jsonb; i int; k int; r jsonb; f uuid; v_nodo text;
  q constant uuid := '00000000-0000-4000-8000-00000000ae11';
  v_ayudas jsonb := jsonb_build_object(
    'remate', jsonb_build_array(
      '{"tipo": "titulo", "texto": "Tarifas"}'::jsonb,
      '{"tipo": "texto", "texto": "Lo de **oficina** es interno.", "oculto_en_live": true}'::jsonb,
      jsonb_build_object('tipo', 'tabla', 'tabla', 'ael_tarifas', 'columnas', '[{"columna": "destino"}, {"columna": "cliente"}, {"columna": "oficina"}]'::jsonb,
                         'columnas_ocultas_en_live', '["oficina"]'::jsonb, 'filas_ocultas_en_live', jsonb_build_array(pg_temp.ael_filas() -> 1),
                         'titulo_en_live', 'Fletes'),
      '{"tipo": "tabla", "tabla": "ael_muchas", "filas_ocultas_en_live": [{"n": 5}]}'::jsonb),
    'flete', '[{"tipo": "tabla", "tabla": "ael_tarifas", "columnas": [{"columna": "destino"}]}]'::jsonb);
begin
  insert into public.origenes (clave, nombre) values (p_clave, 'Live ' || p_clave) returning id into o;
  perform pg_temp.ael_persona(q, o, array['cotizaciones.configurar', 'cotizaciones.ver', 'cotizaciones.crear', 'cotizaciones.nivel.costos.ver']);
  perform pg_temp.ael_persona('00000000-0000-4000-8000-00000000ae12', o, array['cotizaciones.ver', 'cotizaciones.crear']);
  perform pg_temp.ael_tabla(o, 'ael_tarifas', array['destino', 'cliente', 'oficina'], pg_temp.ael_filas());
  perform pg_temp.ael_tabla(o, 'ael_muchas', array['n'], (select jsonb_agg(jsonb_build_object('n', g) order by g) from generate_series(1, 1001) g));
  select f.* into s from public.formulas f join public.origenes x on x.id = f.origen_id where x.clave = 'planilla_usa' and f.estado = 'publicada';
  d := s.diseno;
  for i in 0 .. jsonb_array_length(d -> 'secciones') - 1 loop
    for k in 0 .. jsonb_array_length(d -> 'secciones' -> i -> 'items') - 1 loop
      v_nodo := d -> 'secciones' -> i -> 'items' -> k ->> 'nodo';
      if d -> 'secciones' -> i -> 'items' -> k ->> 'tipo' = 'celda' and v_ayudas ? v_nodo then
        d := jsonb_set(d, array['secciones', i::text, 'items', k::text, 'ayuda'], v_ayudas -> v_nodo);
      end if;
    end loop;
  end loop;
  r := pg_temp.ael_corre(q, format('select public.formula_guardar_borrador(p_origen => %L, p_def => %L, p_params => %L, p_diseno => %L, p_actualizado_en_esperado => null)',
                                   o, s.definicion, s.params, d));
  if r ? 'error' then raise exception 'guardar el borrador: %', r; end if;
  r := pg_temp.ael_corre(q, format('select to_jsonb(public.formula_publicar(p_origen => %L, p_nota => %L))', o, 'Live'));
  if r ? 'error' then raise exception 'publicar: %', r; end if;
  select x.id into f from public.formulas x where x.origen_id = o and x.estado = 'publicada';
  return jsonb_build_object('o', o, 'f', f);
end $f$;

-- La tabla que `cotizacion_tabla()` da a esa persona con esos argumentos de más (`p_nodo`, `p_bloque`, o nada), o {error}.
create or replace function pg_temp.ael_leer(p_quien uuid, p_origen uuid, p_tabla text, p_extra text default '') returns jsonb language plpgsql as $f$
begin
  return pg_temp.ael_corre(p_quien, format('select public.cotizacion_tabla(%L, null, %L%s)', p_tabla, p_origen, p_extra));
end $f$;

-- Lo que se compara de una tabla leída: el nombre, las claves de columna en orden, las claves que traen las filas y el destino de cada fila en orden.
create or replace function pg_temp.ael_resumen(p jsonb) returns jsonb language sql as $f$
  select case when p ? 'error' then jsonb_build_object('error', p ->> 'error') else jsonb_build_object(
    'nombre', p -> 'nombre',
    'columnas', (select jsonb_agg(c ->> 'clave' order by o) from jsonb_array_elements(p -> 'columnas') with ordinality x (c, o)),
    'claves', (select coalesce(jsonb_agg(distinct k order by k), '[]'::jsonb) from jsonb_array_elements(p -> 'filas') r, jsonb_object_keys(r) k),
    'destinos', (select jsonb_agg(r ->> 'destino' order by o) from jsonb_array_elements(p -> 'filas') with ordinality x (r, o)),
    'congelada', p -> 'congelada') end
$f$;

-- El rechazo de validar_diseno sobre un diseño mínimo con `p_ayuda` como la ayuda de la celda «a» (en la sección «s»); nulo si vale.
create or replace function pg_temp.ael_rechazo(p_ayuda jsonb) returns jsonb language plpgsql as $f$
declare
  v_def jsonb := '{"nodos": [{"id": "a", "tipo": "input", "etiqueta": "A", "salida": "total", "bucket": "exterior"},
                             {"id": "tc_p", "tipo": "tipo_cambio", "clave": "paralelo", "etiqueta": "P", "formato": "raw"}],
                   "buckets": {"exterior": "tc_p"}, "total_en": "tc_p"}';
  v_diseno jsonb := '{"cabecera": {"modos": [{"clave": "paralelo", "nombre": "Paralelo", "buckets": [{"bucket": "exterior", "nodo": "tc_p"}], "total_en": "tc_p"}],
                                   "ver_total_bs": true},
                      "secciones": [{"id": "s", "presentacion": "principal",
                                     "items": [{"tipo": "celda", "nodo": "a", "ancho": "completo"}, {"tipo": "celda", "nodo": "tc_p", "ancho": "completo"}]}],
                      "tarjeta_total": {"nodo": "a", "secundarios": []}}';
  v_d text; v_h text;
begin
  v_diseno := jsonb_set(v_diseno, '{secciones,0,items,0,ayuda}', p_ayuda);
  perform public.validar_diseno(v_def, v_diseno, '{}', '{}', '{}', null);
  return null;
exception when invalid_parameter_value then
  get stacked diagnostics v_d = pg_exception_detail, v_h = pg_exception_hint;
  return jsonb_build_object('regla', v_d, 'donde', v_h);
end $f$;

-- @test ayuda en el Live: la forma acepta lo que esconde cada bloque y rechaza un oculto que no es true, uno en una tabla, una columna repetida, 501 filas, una fila con un nulo y un título de 81
begin;
do $$
declare
  v_tabla jsonb := '{"tipo": "tabla", "tabla": "tarifas"}';
  v_malo jsonb;
begin
  if pg_temp.ael_rechazo(jsonb_build_array(
       '{"tipo": "titulo", "texto": "T", "oculto_en_live": true}'::jsonb, '{"tipo": "texto", "texto": "x", "oculto_en_live": true}'::jsonb,
       '{"tipo": "enlaces", "enlaces": [{"titulo": "C", "url": "https://www.copart.com/"}], "oculto_en_live": true}'::jsonb,
       v_tabla || jsonb_build_object('columnas_ocultas_en_live', '["oficina"]'::jsonb, 'titulo_en_live', repeat('t', 80),
                                     'filas_ocultas_en_live', (select jsonb_agg(jsonb_build_object('n', g, 'a', repeat('x', 200), 'b', true)) from generate_series(1, 500) g))))
     is not null then
    raise exception 'la ayuda con todo lo del Live no pasa: %', pg_temp.ael_rechazo(jsonb_build_array(v_tabla));
  end if;
  foreach v_malo in array array[
    '{"tipo": "titulo", "texto": "T", "oculto_en_live": false}'::jsonb,
    '{"tipo": "texto", "texto": "x", "oculto_en_live": "si"}'::jsonb,
    v_tabla || '{"oculto_en_live": true}',
    v_tabla || '{"columnas_ocultas_en_live": ["oficina", "oficina"]}',
    v_tabla || '{"columnas_ocultas_en_live": []}',
    v_tabla || jsonb_build_object('filas_ocultas_en_live', (select jsonb_agg(jsonb_build_object('n', g)) from generate_series(1, 501) g)),
    v_tabla || '{"filas_ocultas_en_live": [{"destino": null}]}',
    v_tabla || '{"filas_ocultas_en_live": [{"Destino": "lpz"}]}',
    v_tabla || jsonb_build_object('filas_ocultas_en_live', jsonb_build_array(jsonb_build_object('destino', repeat('x', 201)))),
    v_tabla || jsonb_build_object('titulo_en_live', repeat('t', 81))
  ] loop
    if pg_temp.ael_rechazo(jsonb_build_array(v_malo)) is distinct from '{"regla": "forma", "donde": "s"}'::jsonb then
      raise exception 'la forma deja pasar %: %', v_malo, pg_temp.ael_rechazo(jsonb_build_array(v_malo));
    end if;
  end loop;
end $$;
rollback;

-- @test ayuda en el Live: la hoja trae el lugar de cada tabla, sus columnas ocultas y lo oculto de cada bloque, y nunca las filas ocultas ni el título del Live
begin;
do $$
declare
  q constant uuid := '00000000-0000-4000-8000-00000000ae11';
  a constant uuid := '00000000-0000-4000-8000-00000000ae12';
  t jsonb; o uuid; r jsonb; v jsonb; v_quien uuid;
begin
  t := pg_temp.ael_terreno('ael_hoja');
  o := (t ->> 'o')::uuid;
  foreach v_quien in array array[q, a] loop
    r := pg_temp.ael_corre(v_quien, format('select public.cotizacion_hoja(%L)', o));
    if r ->> 'estado' is distinct from 'lista' then raise exception 'la hoja de %: %', v_quien, left(r::text, 300); end if;
    v := (select i -> 'ayuda' from jsonb_path_query(r, 'strict $.secciones[*].items[*]') i where i ->> 'tipo' = 'celda' and i ->> 'nodo' = 'remate');
    if v -> 1 is distinct from '{"tipo": "texto", "texto": "Lo de **oficina** es interno.", "oculto_en_live": true}'::jsonb then
      raise exception 'el texto oculto de %: %', v_quien, v -> 1;
    end if;
    if (v -> 2) - 'id' is distinct from '{"tipo": "tabla", "tabla": "ael_tarifas", "indice": 2, "columnas_ocultas_en_live": ["oficina"],
                                         "columnas": [{"columna": "destino"}, {"columna": "cliente"}, {"columna": "oficina"}]}'::jsonb then
      raise exception 'la tabla de las tarifas de %: %', v_quien, v -> 2;
    end if;
    if jsonb_path_exists(r, 'lax $.**.filas_ocultas_en_live') or jsonb_path_exists(r, 'lax $.**.titulo_en_live') then
      raise exception 'la hoja de % trae las filas ocultas o el título del Live', v_quien;
    end if;
  end loop;
  -- La asesora no lee las muchas (ningún nodo que ve la lee y el bloque no nombra columnas): no viaja, y la de antes conserva su lugar.
  if jsonb_array_length(v) <> 3 then raise exception 'la asesora recibe las muchas: %', v; end if;
  -- La guardada: la misma `_cotizacion_hoja()`.
  perform pg_temp.ael_como(a);
  if (select i -> 'ayuda' from jsonb_path_query(public._cotizacion_hoja((t ->> 'f')::uuid, o, false), 'strict $.secciones[*].items[*]') i where i ->> 'nodo' = 'remate') is distinct from v then
    raise exception 'la ayuda de la guardada no es la de la hoja';
  end if;
end $$;
rollback;

-- @test ayuda en el Live: con el bloque, cotizacion_tabla quita las filas y las columnas ocultas y pone el título del Live, viva y congelada, a quien configura y a la asesora; sin el bloque, como siempre
begin;
do $$
declare
  q constant uuid := '00000000-0000-4000-8000-00000000ae11';
  a constant uuid := '00000000-0000-4000-8000-00000000ae12';
  t jsonb; o uuid; v_quien uuid; v jsonb;
  v_live constant jsonb := '{"nombre": "Fletes", "columnas": ["destino", "cliente"], "claves": ["cliente", "destino"], "destinos": ["lpz", "cbba"], "congelada": false}';
  v_entera constant jsonb := '{"nombre": "Tabla ael_tarifas", "columnas": ["destino", "cliente", "oficina"], "claves": ["cliente", "destino", "oficina"],
                               "destinos": ["lpz", "scz", "cbba"], "congelada": false}';
begin
  t := pg_temp.ael_terreno('ael_tabla');
  o := (t ->> 'o')::uuid;
  foreach v_quien in array array[q, a] loop
    v := pg_temp.ael_resumen(pg_temp.ael_leer(v_quien, o, 'ael_tarifas', ', null, ''remate'', 2'));
    if v is distinct from v_live then raise exception 'la tabla del Live de %: %', v_quien, v; end if;
    -- Sin el bloque, la de siempre (la asesora lee las tres columnas: las nombra la ayuda de una celda que ve).
    v := pg_temp.ael_resumen(pg_temp.ael_leer(v_quien, o, 'ael_tarifas'));
    if v is distinct from v_entera then raise exception 'la tabla sin el bloque de %: %', v_quien, v; end if;
  end loop;
  -- Un bloque sin nada oculto (la ayuda de antes del Live): todo, con su nombre.
  v := pg_temp.ael_resumen(pg_temp.ael_leer(q, o, 'ael_tarifas', ', null, ''flete'', 0'));
  if v is distinct from v_entera then raise exception 'el bloque sin nada oculto: %', v; end if;

  -- La congelada de la versión manda: con otras filas, la oculta se reconoce por sus valores (110.5 y 110.50 son la misma fila).
  update public.formulas set params = params || jsonb_build_object('tablas', coalesce(params -> 'tablas', '{}'::jsonb) || jsonb_build_object('ael_tarifas',
           '[{"destino": "scz", "cliente": 120, "oficina": 90}, {"destino": "tja", "cliente": 120}, {"destino": "scz", "cliente": 120.0, "oficina": 90.00}, {"destino": "cbba", "cliente": 110.50, "oficina": 85}]'::jsonb))
   where id = (t ->> 'f')::uuid;
  update public.formulas set diseno = jsonb_set(diseno, '{secciones}', (
           select jsonb_agg(case when s ? 'items' then jsonb_set(s, '{items}', (
                    select jsonb_agg(case when it ->> 'nodo' = 'remate' then jsonb_set(it, '{ayuda,2,filas_ocultas_en_live}', '[{"destino": "scz", "cliente": 120, "oficina": 90}, {"destino": "cbba", "cliente": 110.5, "oficina": 85}]') else it end order by io)
                      from jsonb_array_elements(s -> 'items') with ordinality y (it, io))) else s end order by so)
             from jsonb_array_elements(diseno -> 'secciones') with ordinality x (s, so)))
   where id = (t ->> 'f')::uuid;
  foreach v_quien in array array[q, a] loop
    v := pg_temp.ael_resumen(pg_temp.ael_leer(v_quien, o, 'ael_tarifas', ', null, ''remate'', 2'));
    if v is distinct from '{"nombre": "Fletes", "columnas": ["destino", "cliente"], "claves": ["cliente", "destino"], "destinos": ["tja"], "congelada": true}'::jsonb then
      raise exception 'la congelada del Live de %: %', v_quien, v;
    end if;
  end loop;
end $$;
rollback;

-- @test ayuda en el Live: un bloque que no es una tabla de esa clave, que no existe o de una celda que no se ve da el error de una tabla que no existe; el nodo sin el bloque (o al revés), 22023
begin;
do $$
declare
  q constant uuid := '00000000-0000-4000-8000-00000000ae11';
  a constant uuid := '00000000-0000-4000-8000-00000000ae12';
  t jsonb; o uuid; v_caso text[]; v jsonb;
begin
  t := pg_temp.ael_terreno('ael_errores');
  o := (t ->> 'o')::uuid;
  foreach v_caso slice 1 in array array[
    array[q::text, 'ael_tarifas', ', null, ''remate'', 1', '42501'],
    array[q::text, 'ael_tarifas', ', null, ''remate'', 3', '42501'],
    array[q::text, 'ael_muchas', ', null, ''remate'', 2', '42501'],
    array[q::text, 'ael_tarifas', ', null, ''remate'', 9', '42501'],
    array[q::text, 'ael_tarifas', ', null, ''remate'', -1', '42501'],
    array[q::text, 'ael_tarifas', ', null, ''no_existe'', 0', '42501'],
    array[a::text, 'ael_tarifas', ', null, ''flete'', 0', '42501'],
    array[q::text, 'ael_tarifas', ', null, ''remate''', '22023'],
    array[q::text, 'ael_tarifas', ', null, null, 2', '22023']
  ] loop
    v := pg_temp.ael_leer(v_caso[1]::uuid, o, v_caso[2], v_caso[3]);
    if v ->> 'error' is distinct from v_caso[4] then raise exception 'cotizacion_tabla(%) de %: %', v_caso[2] || v_caso[3], v_caso[1], v; end if;
  end loop;
  -- Quien configura sí lee el bloque de una celda de «costos».
  if pg_temp.ael_leer(q, o, 'ael_tarifas', ', null, ''flete'', 0') ? 'error' then raise exception 'quien configura no lee el bloque de Flete'; end if;
end $$;
rollback;

-- @test ayuda en el Live: las filas ocultas se quitan antes del tope de 1.000: con 1.001 y una oculta entre las primeras, llegan 1.000 y no hay más, viva y congelada
begin;
do $$
declare
  q constant uuid := '00000000-0000-4000-8000-00000000ae11';
  t jsonb; o uuid; v jsonb;
begin
  t := pg_temp.ael_terreno('ael_tope');
  o := (t ->> 'o')::uuid;
  v := pg_temp.ael_leer(q, o, 'ael_muchas');
  if jsonb_array_length(v -> 'filas') <> 1000 or v -> 'hay_mas' is distinct from 'true'::jsonb then raise exception 'sin el bloque: % filas, %', jsonb_array_length(v -> 'filas'), v -> 'hay_mas'; end if;
  v := pg_temp.ael_leer(q, o, 'ael_muchas', ', null, ''remate'', 3');
  if jsonb_array_length(v -> 'filas') <> 1000 or v -> 'hay_mas' is distinct from 'false'::jsonb
     or v -> 'filas' @> '[{"n": 5}]' or v -> 'filas' -> 999 is distinct from '{"n": 1001}'::jsonb then
    raise exception 'con el bloque: % filas, %, la última %', jsonb_array_length(v -> 'filas'), v -> 'hay_mas', v -> 'filas' -> 999;
  end if;
  update public.formulas set params = params || jsonb_build_object('tablas', coalesce(params -> 'tablas', '{}'::jsonb) || jsonb_build_object('ael_muchas',
           (select jsonb_agg(jsonb_build_object('n', g) order by g) from generate_series(1, 1001) g)))
   where id = (t ->> 'f')::uuid;
  v := pg_temp.ael_leer(q, o, 'ael_muchas', ', null, ''remate'', 3');
  if jsonb_array_length(v -> 'filas') <> 1000 or v -> 'hay_mas' is distinct from 'false'::jsonb or v -> 'congelada' is distinct from 'true'::jsonb
     or v -> 'filas' @> '[{"n": 5}]' then
    raise exception 'la congelada con el bloque: % filas, %', jsonb_array_length(v -> 'filas'), v -> 'hay_mas';
  end if;
end $$;
rollback;
