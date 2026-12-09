-- La ayuda de la tarjeta del total en la lectura que abre la hoja (glosario: «Ayuda del total»; docs/COTIZADOR.md › «La lectura que abre la hoja»):
-- `tarjeta_total.ayuda`, con la `descripcion` del nodo del total y, con nodos aparte y un total que es una suma, lo que suma. No depende de otro archivo
-- (`SOLO=areas/cotizaciones/ayuda-del-total.sql`); cada bloque abre su transacción y la revierte.
--
-- Qué asegura:
--   A1. Con descripción, aparte y suma: viajan `texto`, `suma` (los conceptos con nombre, en el orden del total) y `parcial`; a quien no tiene el nivel no
--       le llega el id ni la etiqueta de lo reservado, y `parcial` se lo dice.
--   A2. Lo que la hoja no dibuja (un concepto sin celda o una auxiliar del compilador) no se lista, aunque quien mira lo pueda ver (`parcial`).
--   A3. Sin descripción (o en blanco) no viaja `ayuda`; sin nodos aparte o con una variante en par viaja sólo con `texto`.

-- La primera persona de la base es la dueña (la crea `humo.sql`; sola, este archivo la crea): las de las pruebas tienen que ser las siguientes.
create or replace function pg_temp.at_persona(p_claves text[]) returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid(); v_primera uuid := gen_random_uuid(); v_rol uuid; c text;
begin
  if not exists (select 1 from auth.users) then
    insert into auth.users (id, email, raw_app_meta_data) values (v_primera, v_primera || '@ejemplo.com', '{"invitado": true}');
  end if;
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  insert into public.roles (clave, nombre) values ('at_' || substr(replace(v_id::text, '-', ''), 1, 12), 'at ' || substr(v_id::text, 1, 12)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (v_id, v_rol, true);
  foreach c in array p_claves loop
    insert into public.roles_permisos (rol_id, permiso_clave, alcance) values (v_rol, c, 'todos');
  end loop;
  return v_id;
end $f$;

-- La tarjeta del total que recibe esa persona (authenticated) al abrir la hoja del origen.
create or replace function pg_temp.at_tarjeta(p_quien uuid, p_origen uuid) returns jsonb language plpgsql as $f$
declare v jsonb;
begin
  perform set_config('request.jwt.claim.sub', p_quien::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_quien, 'role', 'authenticated')::text, true);
  set local role authenticated;
  v := public.cotizacion_hoja(p_origen);
  reset role;
  if v ->> 'estado' is distinct from 'lista' then raise exception 'no hay hoja: %', v; end if;
  return v -> 'tarjeta_total';
end $f$;

-- Un origen con su fórmula publicada: `precio` y `flete` abiertos, `reservado` en una sección que sólo ve «costos», el total que los suma y `garantia`
-- aparte. `p_ayuda` es la descripción del total (nula: sin la clave), `p_aparte` si la tarjeta la lleva, `p_en_par` la variante en par y `p_aux` si el total
-- suma además un cálculo sin celda (`margen`) y una auxiliar del compilador (`total__1`).
create or replace function pg_temp.at_terreno(p_ayuda text, p_aparte boolean default true, p_en_par boolean default false, p_aux boolean default false)
returns uuid language plpgsql as $f$
declare o uuid; v_def jsonb; v_dis jsonb; v_total jsonb; v_nodos jsonb;
begin
  v_total := jsonb_build_object('id', 'total', 'tipo', 'calculo', 'op', 'suma', 'etiqueta', 'Total AT', 'salida', 'total', 'bucket', 'origen',
               'de', jsonb_build_array('precio', 'flete', 'reservado') || case when p_aux then '["margen", "total__1"]'::jsonb else '[]'::jsonb end)
          || case when p_ayuda is null then '{}'::jsonb else jsonb_build_object('descripcion', p_ayuda) end
          || case when p_aux then jsonb_build_object('texto', '=precio+flete+reservado+margen+precio*precio') else '{}'::jsonb end;
  v_nodos := jsonb_build_array(
      jsonb_build_object('id', 'tc', 'tipo', 'tipo_cambio', 'clave', 'oficial', 'etiqueta', 'TC', 'formato', 'raw'),
      jsonb_build_object('id', 'v', 'tipo', 'opcion', 'etiqueta', 'Contenedor', 'opciones', jsonb_build_array(
          jsonb_build_object('clave', 'c20', 'etiqueta', '20 pies', 'titulo', 'Un vehículo en 20 pies'),
          jsonb_build_object('clave', 'c40', 'etiqueta', '40 pies', 'titulo', 'Dos vehículos en 40 pies')))
        || case when p_en_par then '{"en_par": true}'::jsonb else '{"por_defecto": "c20"}'::jsonb end,
      jsonb_build_object('id', 'precio', 'tipo', 'input', 'etiqueta', 'Precio', 'bucket', 'origen'),
      jsonb_build_object('id', 'flete', 'tipo', 'input', 'etiqueta', 'Flete', 'bucket', 'origen', 'solo_en', jsonb_build_array('c40'), 'decimales', 0),
      jsonb_build_object('id', 'reservado', 'tipo', 'input', 'etiqueta', 'RESERVADO-AT', 'bucket', 'origen'),
      jsonb_build_object('id', 'garantia', 'tipo', 'input', 'etiqueta', 'Garantía', 'salida', 'aparte', 'bucket', 'origen'))
    || case when p_aux then jsonb_build_array(jsonb_build_object('id', 'margen', 'tipo', 'calculo', 'op', 'multiplicar', 'de', jsonb_build_array('precio', 'precio'),
                                                                 'etiqueta', 'MARGEN-AT', 'bucket', 'origen'),
                                              jsonb_build_object('id', 'total__1', 'tipo', 'calculo', 'op', 'multiplicar', 'de', jsonb_build_array('precio', 'precio'),
                                                                 'etiqueta', 'precio*precio', 'bucket', 'origen')) else '[]'::jsonb end
    || jsonb_build_array(v_total);
  v_def := jsonb_build_object('nodos', v_nodos, 'buckets', jsonb_build_object('origen', 'tc'));
  v_dis := jsonb_build_object('cabecera', jsonb_build_object('ver_total_bs', false, 'modos', '[]'::jsonb),
    'secciones', jsonb_build_array(
      jsonb_build_object('id', 'datos', 'titulo', 'Datos', 'presentacion', 'principal', 'items', jsonb_build_array(
        jsonb_build_object('tipo', 'variante', 'nodo', 'v'), jsonb_build_object('tipo', 'celda', 'nodo', 'precio', 'ancho', 'mitad'),
        jsonb_build_object('tipo', 'celda', 'nodo', 'flete', 'ancho', 'mitad'), jsonb_build_object('tipo', 'celda', 'nodo', 'garantia', 'ancho', 'mitad'))),
      jsonb_build_object('id', 'reservada', 'titulo', 'RESERVADA-AT', 'presentacion', 'principal', 'nivel_ver', 'costos', 'nivel_editar', 'costos',
        'items', '[{"tipo": "celda", "nodo": "reservado", "ancho": "completo"}]'::jsonb)),
    'tarjeta_total', jsonb_build_object('nodo', 'total', 'secundarios', case when p_aparte then '["garantia"]'::jsonb else '[]'::jsonb end));
  insert into public.origenes (clave, nombre) values ('at_' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 20), 'at origen ' || substr(gen_random_uuid()::text, 1, 8)) returning id into o;
  insert into public.formulas (origen_id, version, estado, definicion, params, diseno, visibilidad)
  values (o, 1, 'publicada', v_def, '{}', v_dis, public._preparar_publicacion(v_def, '{}'::jsonb, v_dis, false));
  return o;
end $f$;

-- @test ayuda del total: A1 viajan el texto y lo que suma; sin el nivel, sin lo reservado y diciendo que la lista es parcial
begin;
do $$
declare
  o uuid := pg_temp.at_terreno('  Todo con papeles  ');
  sin uuid := pg_temp.at_persona(array['cotizaciones.ver', 'cotizaciones.crear']);
  con uuid := pg_temp.at_persona(array['cotizaciones.ver', 'cotizaciones.crear', 'cotizaciones.nivel.costos.ver']);
  t jsonb;
  v_abierta constant jsonb := '[{"nodo": "precio", "etiqueta": "Precio", "formato": "usd"}, {"nodo": "flete", "etiqueta": "Flete", "formato": "usd", "decimales": 0}]';
begin
  t := pg_temp.at_tarjeta(con, o) -> 'ayuda';
  if t ->> 'texto' is distinct from 'Todo con papeles' then raise exception 'A1: el texto: %', t; end if;
  if t -> 'suma' is distinct from v_abierta || '[{"nodo": "reservado", "etiqueta": "RESERVADO-AT", "formato": "usd"}]'::jsonb then raise exception 'A1: lo que suma con el nivel: %', t; end if;
  if t -> 'parcial' is distinct from 'false'::jsonb then raise exception 'A1: con el nivel no hay más: %', t; end if;
  t := pg_temp.at_tarjeta(sin, o) -> 'ayuda';
  if t -> 'suma' is distinct from v_abierta or t -> 'parcial' is distinct from 'true'::jsonb then raise exception 'A1: lo que suma sin el nivel: %', t; end if;
  if exists (select 1 from jsonb_path_query(t, 'strict $.**') h where jsonb_typeof(h) = 'string' and h #>> '{}' in ('reservado', 'RESERVADO-AT')) then
    raise exception 'A1: viaja lo reservado: %', t;
  end if;
end $$;
rollback;

-- @test ayuda del total: A2 lo que la hoja no dibuja no se lista
begin;
do $$
declare
  o uuid := pg_temp.at_terreno('Todo', true, false, true);
  con uuid := pg_temp.at_persona(array['cotizaciones.ver', 'cotizaciones.crear', 'cotizaciones.nivel.costos.ver']);
  t jsonb;
begin
  t := pg_temp.at_tarjeta(con, o) -> 'ayuda';
  if (select array_agg(x ->> 'nodo' order by n) from jsonb_array_elements(t -> 'suma') with ordinality s (x, n)) is distinct from array['precio', 'flete', 'reservado'] then
    raise exception 'A2: se lista lo que la hoja no dibuja: %', t;
  end if;
  if t -> 'parcial' is distinct from 'true'::jsonb then raise exception 'A2: quedó algo fuera y no se dice: %', t; end if;
end $$;
rollback;

-- @test ayuda del total: A3 sin descripción no viaja nada; sin nodos aparte o en par, sólo el texto
begin;
do $$
declare
  sin_ayuda uuid := pg_temp.at_terreno(null); en_blanco uuid := pg_temp.at_terreno('   ');
  sin_aparte uuid := pg_temp.at_terreno('Todo', false); en_par uuid := pg_temp.at_terreno('Todo', true, true);
  quien uuid := pg_temp.at_persona(array['cotizaciones.ver', 'cotizaciones.crear']);
  v_origen uuid; t jsonb;
begin
  foreach v_origen in array array[sin_ayuda, en_blanco] loop
    t := pg_temp.at_tarjeta(quien, v_origen);
    if t ? 'ayuda' then raise exception 'A3: sin descripción viaja la ayuda: %', t; end if;
  end loop;
  foreach v_origen in array array[sin_aparte, en_par] loop
    t := pg_temp.at_tarjeta(quien, v_origen);
    if t -> 'ayuda' is distinct from '{"texto": "Todo"}'::jsonb then raise exception 'A3: sin aparte o en par: %', t; end if;
  end loop;
end $$;
rollback;
