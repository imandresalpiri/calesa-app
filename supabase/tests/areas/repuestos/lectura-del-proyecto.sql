-- La lectura de la página de un proyecto de repuestos en una llamada (`repuestos_items_del_proyecto`), el proveedor por ítem
-- (`repuestos_proveedores_de_items`) y el AP y los ítems por fase de la lista (`repuestos_proyectos_listar`). No depende de otro archivo
-- (`SOLO=areas/repuestos/lectura-del-proyecto.sql`); los ayudantes son copia de `listar.sql`. Cada bloque abre su transacción y la revierte; el
-- transporte se siembra directo (la invariante es diferida y el bloque se revierte antes de comprobarla).
--
-- Qué asegura:
--   L1. Cada ítem trae las claves de la hoja (las de PostgREST más las nuevas), la fase con su `fase_desde`, los seis valores de catálogo resueltos (el
--       desactivado con `activo` falso) y su transporte propio: el contenedor que comparte con otro ítem, sin embarque, y `de_otro_origen` sólo si el
--       contenedor no es del origen del vehículo del proyecto.
--   L2. Un ítem que viaja con el vehículo trae el contenedor y las fechas del vehículo sólo para quien lo ve (si no, nulos, y la llegada del vehículo
--       nula); la llegada es la ETA estimada y, con arribo, el arribo.
--   L3. Sin `repuestos.ver`, o con el proyecto inexistente o eliminado, nulo; con 205 ítems, 201 en orden de alta.
--   L4. El proveedor de cada ítem es el de su compra viva más reciente (nulo si esa no lo dice); un ítem eliminado no sale; sin
--       `repuestos.costos.ver`, vacío; 201 ítems, 22023 hint `p_items`.
--   L5. La lista trae el vencimiento AP y los ítems por fase (en el orden de las fases, los sin fase al final) que suman lo mismo que `items`, hasta
--       201 con 205 ítems.

create or replace function pg_temp.rlp_sin_duena() returns void language plpgsql as $f$
begin
  if not exists (select 1 from auth.users) then
    insert into auth.users (id, email, raw_app_meta_data) values (gen_random_uuid(), 'relleno-rlp@ejemplo.com', '{"invitado": true}');
  end if;
end $f$;

-- Una persona con un rol propio: cada concesión es `clave` o `clave@origen`.
create or replace function pg_temp.rlp_persona(p_concesiones text[]) returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid(); v_rol uuid; c text;
begin
  perform pg_temp.rlp_sin_duena();
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  insert into public.roles (clave, nombre) values ('rlp_' || substr(v_id::text, 1, 8), 'rlp ' || substr(v_id::text, 1, 8)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (v_id, v_rol, true);
  foreach c in array p_concesiones loop
    insert into public.roles_permisos (rol_id, permiso_clave, origen_id, alcance)
    values (v_rol, split_part(c, '@', 1), nullif(split_part(c, '@', 2), '')::uuid, 'todos');
  end loop;
  return v_id;
end $f$;

-- Un origen que usa repuestos, con una fase en su flujo de repuestos.
create or replace function pg_temp.rlp_origen() returns uuid language plpgsql as $f$
declare s text := substr(replace(gen_random_uuid()::text, '-', ''), 1, 8); o uuid;
begin
  insert into public.origenes (clave, nombre, tipo, usa_repuestos) values ('rlp_' || s, 'rlp origen ' || s, 'manual', true) returning id into o;
  insert into public.fases (flujo_id, nombre, orden) select f.id, 'rlp fase', 10 from public.flujos f where f.origen_repuestos_id = o;
  return o;
end $f$;

create or replace function pg_temp.rlp_vehiculo(p_origen uuid) returns uuid language sql as $f$
  insert into public.vehiculos (origen_id, titulo) values (p_origen, 'rlp vehículo') returning id;
$f$;

-- Corre `p_sql` como `p_quien` (authenticated): el jsonb que devuelve, o `{error, mensaje, hint}`.
create or replace function pg_temp.rlp_corre(p_quien uuid, p_sql text) returns jsonb language plpgsql as $f$
declare v jsonb; v_m text; v_e text; v_h text;
begin
  perform set_config('request.jwt.claim.sub', p_quien::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  set local role authenticated;
  begin
    execute p_sql into v;
  exception when others then
    get stacked diagnostics v_m = message_text, v_e = returned_sqlstate, v_h = pg_exception_hint;
    reset role;
    return jsonb_build_object('error', v_e, 'mensaje', v_m, 'hint', nullif(v_h, ''));
  end;
  reset role;
  return coalesce(v, '{}'::jsonb);
end $f$;

create or replace function pg_temp.rlp_es(p_que text, p_r jsonb, p_estado text, p_hint text) returns void language plpgsql as $f$
begin
  if p_r ->> 'error' is distinct from p_estado or p_r ->> 'hint' is distinct from p_hint then
    raise exception '%: debía dar % (hint %) y dio %', p_que, p_estado, p_hint, p_r;
  end if;
end $f$;

create or replace function pg_temp.rlp_ok(p_que text, p_r jsonb) returns jsonb language plpgsql as $f$
begin
  if p_r ? 'error' then raise exception '%: debía pasar y dio %', p_que, p_r; end if;
  return p_r;
end $f$;

create or replace function pg_temp.rlp_proyecto(p_quien uuid, p_vehiculo uuid default null) returns uuid language plpgsql as $f$
declare i uuid := gen_random_uuid();
begin
  perform pg_temp.rlp_ok('proyecto', pg_temp.rlp_corre(p_quien, format('select public.repuesto_proyecto_crear(%L, %L)', i,
    case when p_vehiculo is null then '{"vehiculo_etiqueta": "rlp"}'::jsonb else jsonb_build_object('vehiculo_id', p_vehiculo) end)));
  return i;
end $f$;

create or replace function pg_temp.rlp_item(p_proyecto uuid, p_descripcion text default 'rlp ítem') returns uuid language sql as $f$
  insert into public.repuestos_items (proyecto_id, descripcion) values (p_proyecto, p_descripcion) returning id;
$f$;

create or replace function pg_temp.rlp_catalogo(p_catalogo text) returns uuid language sql as $f$
  insert into public.repuestos_catalogos (catalogo, nombre) values (p_catalogo, 'rlp ' || p_catalogo) returning id;
$f$;

create or replace function pg_temp.rlp_contenedor(p_origen uuid, p_numero text) returns uuid language sql as $f$
  insert into public.contenedores (origen_id, numero) values (p_origen, p_numero) returning id;
$f$;

-- La lectura como `p_quien`: nula se ve como "nulo".
create or replace function pg_temp.rlp_leer(p_quien uuid, p_proyecto uuid) returns jsonb language sql as $f$
  select pg_temp.rlp_corre(p_quien, format('select coalesce(public.repuestos_items_del_proyecto(%L), ''"nulo"'')', p_proyecto));
$f$;

-- El ítem `p_item` de una lectura.
create or replace function pg_temp.rlp_del(p_r jsonb, p_item uuid) returns jsonb language sql as $f$
  select jsonb_path_query_first(p_r, '$.items[*] ? (@.id == $id)', jsonb_build_object('id', p_item));
$f$;

-- @test repuestos: la lectura del proyecto resuelve catálogos, fase y el transporte propio de cada ítem (L1)
begin;
do $$
declare
  o uuid := pg_temp.rlp_origen(); otro uuid := pg_temp.rlp_origen(); v uuid := pg_temp.rlp_vehiculo(o);
  ed uuid := pg_temp.rlp_persona(array['repuestos.ver', 'repuestos.editar', 'vehiculos.ver@' || o]);
  p uuid; i1 uuid; i2 uuid; i3 uuid; fa uuid; c uuid; c_otro uuid;
  tp uuid := pg_temp.rlp_catalogo('tipo_pieza'); cd uuid := pg_temp.rlp_catalogo('condicion'); po uuid := pg_temp.rlp_catalogo('pais_origen');
  mt uuid := pg_temp.rlp_catalogo('modo_transporte'); ta uuid := pg_temp.rlp_catalogo('taller'); bo uuid := pg_temp.rlp_catalogo('bodega');
  r jsonb; x jsonb;
begin
  p := pg_temp.rlp_proyecto(ed, v);
  select id into fa from public.fases where flujo_id = (select flujo_id from public.repuestos_proyectos where id = p);
  i1 := pg_temp.rlp_item(p, 'rlp uno'); i2 := pg_temp.rlp_item(p, 'rlp dos'); i3 := pg_temp.rlp_item(p, 'rlp tres');
  update public.repuestos_items set tipo_pieza_id = tp, condicion_id = cd, pais_origen_id = po, modo_transporte_id = mt, taller_id = ta, bodega_id = bo,
    pedido_el = date '2026-11-02', numero_de_orden = 'OC-9', fase_id = fa, fase_desde = now() where id = i1;
  update public.repuestos_catalogos set activo = false where id = cd;
  c := pg_temp.rlp_contenedor(o, 'RLPC1'); c_otro := pg_temp.rlp_contenedor(otro, 'RLPC2');
  insert into public.transportes (repuesto_id, contenedor_id, zarpe_el, notas) values (i1, c, date '2026-11-05', 'rlp nota'), (i2, c, null, null);
  insert into public.transportes (repuesto_id, contenedor_id) values (i3, c_otro);

  r := pg_temp.rlp_ok('L1 leer', pg_temp.rlp_leer(ed, p));
  if (select array_agg(k order by k) from jsonb_object_keys(r) k) is distinct from array['items', 'proyecto']
     or (select array_agg(k order by k) from jsonb_object_keys(r -> 'proyecto') k) is distinct from array['actualizado_en', 'ap_vence_el', 'id', 'llegada_del_vehiculo'] then
    raise exception 'L1: claves de la respuesta %', r;
  end if;
  x := pg_temp.rlp_del(r, i1);
  if (select array_agg(k order by k) from jsonb_object_keys(x) k) is distinct from array['actualizado_en', 'bodega_id', 'cantidad', 'condicion_id', 'descripcion',
       'en_stock_desde', 'fase', 'fase_desde', 'id', 'modo_transporte_id', 'moneda', 'notas', 'numero_de_orden', 'pais_origen_id', 'pedido_el',
       'precio_cliente', 'proyecto_id', 'stock_cantidad', 'taller_id', 'tipo_pieza_id', 'tracking', 'transporte', 'valores'] then
    raise exception 'L1: claves del ítem %', x;
  end if;
  if x ->> 'pedido_el' is distinct from '2026-11-02' or x ->> 'numero_de_orden' is distinct from 'OC-9' or x ->> 'taller_id' is distinct from ta::text or x ->> 'fase_desde' is null then
    raise exception 'L1: los datos de la hoja %', x;
  end if;
  if (select array_agg(k order by k) from jsonb_object_keys(x -> 'fase') k) is distinct from array['color', 'es_final', 'id', 'nombre'] or x #>> '{fase,id}' is distinct from fa::text then
    raise exception 'L1: la fase %', x -> 'fase';
  end if;
  if (select array_agg(k order by k) from jsonb_object_keys(x -> 'valores') k) is distinct from array['bodega', 'condicion', 'modo_transporte', 'pais_origen', 'taller', 'tipo_pieza']
     or (select array_agg(k order by k) from jsonb_object_keys(x #> '{valores,taller}') k) is distinct from array['activo', 'id', 'nombre'] then
    raise exception 'L1: los valores %', x -> 'valores';
  end if;
  if x #> '{valores,condicion,activo}' is distinct from 'false'::jsonb or x #> '{valores,taller,activo}' is distinct from 'true'::jsonb
     or x #>> '{valores,bodega,nombre}' is distinct from 'rlp bodega' or x #>> '{valores,tipo_pieza,id}' is distinct from tp::text then
    raise exception 'L1: los valores resueltos %', x -> 'valores';
  end if;
  if (select array_agg(k order by k) from jsonb_object_keys(x -> 'transporte') k) is distinct from array['actualizado_en', 'arribo_el', 'contenedor', 'embarque', 'eta_el',
       'id', 'notas', 'sigue_al_vehiculo', 'zarpe_el']
     or x #>> '{transporte,contenedor,numero}' is distinct from 'RLPC1' or x #> '{transporte,contenedor,de_otro_origen}' is distinct from 'false'::jsonb
     or x #> '{transporte,embarque}' is distinct from 'null'::jsonb or x #>> '{transporte,zarpe_el}' is distinct from '2026-11-05' or x #>> '{transporte,notas}' is distinct from 'rlp nota' then
    raise exception 'L1: el transporte propio %', x -> 'transporte';
  end if;
  -- El mismo contenedor en otro ítem; uno de otro origen se rotula.
  if pg_temp.rlp_del(r, i2) #>> '{transporte,contenedor,id}' is distinct from c::text then raise exception 'L1: el contenedor compartido'; end if;
  if pg_temp.rlp_del(r, i3) #> '{transporte,contenedor,de_otro_origen}' is distinct from 'true'::jsonb then raise exception 'L1: de_otro_origen'; end if;
  -- Sin fase ni catálogos: nulos.
  x := pg_temp.rlp_del(r, i2);
  if x -> 'fase' is distinct from 'null'::jsonb or jsonb_path_query_array(x, '$.valores.*') is distinct from '[null, null, null, null, null, null]'::jsonb then
    raise exception 'L1: un ítem sin fase ni catálogos %', x;
  end if;
end $$;
rollback;

-- @test repuestos: viajar con el vehículo trae lo del vehículo sólo para quien lo ve; la llegada es la ETA y después el arribo (L2)
begin;
do $$
declare
  o uuid := pg_temp.rlp_origen(); v uuid := pg_temp.rlp_vehiculo(o);
  ed uuid := pg_temp.rlp_persona(array['repuestos.ver', 'repuestos.editar', 'vehiculos.ver@' || o]);
  ciego uuid := pg_temp.rlp_persona(array['repuestos.ver']);
  p uuid; i uuid; c uuid; r jsonb; x jsonb;
begin
  p := pg_temp.rlp_proyecto(ed, v);
  i := pg_temp.rlp_item(p);
  c := pg_temp.rlp_contenedor(o, 'RLPV1');
  insert into public.transportes (vehiculo_id, contenedor_id, eta_el) values (v, c, date '2027-01-10');
  insert into public.transportes (repuesto_id, sigue_al_vehiculo, notas) values (i, true, 'con el auto');

  r := pg_temp.rlp_ok('L2 leer', pg_temp.rlp_leer(ed, p));
  x := pg_temp.rlp_del(r, i);
  if x #> '{transporte,sigue_al_vehiculo}' is distinct from 'true'::jsonb or x #>> '{transporte,contenedor,numero}' is distinct from 'RLPV1'
     or x #>> '{transporte,eta_el}' is distinct from '2027-01-10' or x #> '{transporte,embarque}' is distinct from 'null'::jsonb or x #>> '{transporte,notas}' is distinct from 'con el auto' then
    raise exception 'L2: lo del vehículo %', x -> 'transporte';
  end if;
  if r #> '{proyecto,llegada_del_vehiculo}' is distinct from '{"fecha": "2027-01-10", "estimada": true}'::jsonb then
    raise exception 'L2: la llegada estimada %', r -> 'proyecto';
  end if;

  r := pg_temp.rlp_ok('L2 sin ver el vehículo', pg_temp.rlp_leer(ciego, p));
  x := pg_temp.rlp_del(r, i);
  if x #> '{transporte,sigue_al_vehiculo}' is distinct from 'true'::jsonb or x #> '{transporte,contenedor}' is distinct from 'null'::jsonb or x #> '{transporte,eta_el}' is distinct from 'null'::jsonb
     or r #> '{proyecto,llegada_del_vehiculo}' is distinct from 'null'::jsonb then
    raise exception 'L2: sin vehiculos.ver no debía ver lo del vehículo %', r;
  end if;

  update public.transportes set arribo_el = date '2027-01-12' where vehiculo_id = v;
  r := pg_temp.rlp_ok('L2 arribo', pg_temp.rlp_leer(ed, p));
  if r #> '{proyecto,llegada_del_vehiculo}' is distinct from '{"fecha": "2027-01-12", "estimada": false}'::jsonb then
    raise exception 'L2: con arribo, la llegada es el arribo %', r -> 'proyecto';
  end if;
end $$;
rollback;

-- @test repuestos: la lectura del proyecto es nula sin repuestos.ver o sin el proyecto, y trae hasta 201 ítems en orden de alta (L3)
begin;
do $$
declare
  ed uuid := pg_temp.rlp_persona(array['repuestos.ver', 'repuestos.editar']);
  sin_ver uuid := pg_temp.rlp_persona(array['repuestos.editar']);
  p uuid := pg_temp.rlp_proyecto(ed); r jsonb;
begin
  insert into public.repuestos_items (proyecto_id, descripcion) select p, 'rlp ' || n from generate_series(1, 205) n;
  r := pg_temp.rlp_ok('L3 leer', pg_temp.rlp_leer(ed, p));
  if jsonb_array_length(r -> 'items') is distinct from 201 then raise exception 'L3: debía traer 201 y trajo %', jsonb_array_length(r -> 'items'); end if;
  -- Mismo creado_en (una transacción): el desempate es el id.
  if (select array_agg(e ->> 'id' order by k) from jsonb_array_elements(r -> 'items') with ordinality t(e, k))
     is distinct from (select array_agg(id::text order by creado_en, id) from (select id, creado_en from public.repuestos_items where proyecto_id = p order by creado_en, id limit 201) y) then
    raise exception 'L3: el orden debía ser el de alta';
  end if;
  if pg_temp.rlp_leer(sin_ver, p) is distinct from '"nulo"'::jsonb then raise exception 'L3: sin repuestos.ver debía ser nulo'; end if;
  if pg_temp.rlp_leer(ed, gen_random_uuid()) is distinct from '"nulo"'::jsonb then raise exception 'L3: un proyecto inexistente debía ser nulo'; end if;
  update public.repuestos_proyectos set eliminado_en = now() where id = p;
  if pg_temp.rlp_leer(ed, p) is distinct from '"nulo"'::jsonb then raise exception 'L3: un proyecto eliminado debía ser nulo'; end if;
end $$;
rollback;

-- @test repuestos: el proveedor de cada ítem es el de su compra viva más reciente, sólo con repuestos.costos.ver (L4)
begin;
do $$
declare
  ed uuid := pg_temp.rlp_persona(array['repuestos.ver', 'repuestos.editar']);
  costos uuid := pg_temp.rlp_persona(array['repuestos.ver', 'repuestos.costos.ver']);
  p uuid := pg_temp.rlp_proyecto(ed); a uuid; b uuid; c uuid; d uuid; r jsonb;
  q constant text := 'select coalesce(jsonb_object_agg(x.item_id, x.proveedor), ''{}'') from public.repuestos_proveedores_de_items(%L::uuid[]) x';
begin
  insert into public.monedas (codigo, nombre, simbolo) values ('XTS', 'Prueba', 'X') on conflict do nothing;
  a := pg_temp.rlp_item(p); b := pg_temp.rlp_item(p); c := pg_temp.rlp_item(p); d := pg_temp.rlp_item(p);
  insert into public.repuestos_compras (proyecto_id, item_id, proveedor, moneda, monto, fecha, eliminado_en) values
    (p, a, 'Viejo', 'XTS', 1, date '2026-11-01', null),
    (p, a, ' Nuevo ', 'XTS', 1, date '2026-11-20', null),
    (p, a, 'Borrado', 'XTS', 1, date '2026-12-01', now()),
    (p, b, 'Antes', 'XTS', 1, date '2026-11-01', null),
    (p, b, '  ', 'XTS', 1, date '2026-11-02', null),
    (p, d, 'De un eliminado', 'XTS', 1, date '2026-11-01', null);
  update public.repuestos_items set eliminado_en = now() where id = d;
  r := pg_temp.rlp_ok('L4 leer', pg_temp.rlp_corre(costos, format(q, array[a, b, c, d, a])));
  if r is distinct from jsonb_build_object(a, 'Nuevo', b, null, c, null) then raise exception 'L4: los proveedores %', r; end if;
  if pg_temp.rlp_corre(ed, format(q, array[a, b])) is distinct from '{}'::jsonb then raise exception 'L4: sin repuestos.costos.ver debía salir vacío'; end if;
  perform pg_temp.rlp_es('L4 201 ítems', pg_temp.rlp_corre(costos, format(q, (select array_agg(gen_random_uuid()) from generate_series(1, 201)))), '22023', 'p_items');
end $$;
rollback;

-- @test repuestos: la lista de proyectos trae el vencimiento AP y los ítems por fase, hasta 201 (L5)
begin;
do $$
declare
  ve uuid := pg_temp.rlp_persona(array['repuestos.ver', 'repuestos.editar']);
  fl uuid := (select id from public.flujos where ambito = 'repuestos' and origen_repuestos_id is null);
  a uuid; b uuid; p uuid := pg_temp.rlp_proyecto(ve); grande uuid := pg_temp.rlp_proyecto(ve); r jsonb;
  q constant text := 'select to_jsonb(x) from public.repuestos_proyectos_listar(null, 100, null, null) x where x.id = %L';
begin
  insert into public.fases (flujo_id, nombre, orden, color) values (fl, 'rlp b', 1020, '#00aa00') returning id into b;
  insert into public.fases (flujo_id, nombre, orden, color) values (fl, 'rlp a', 1010, '#aa0000') returning id into a;
  insert into public.repuestos_items (proyecto_id, descripcion, fase_id) values (p, 'b1', b), (p, 'sin', null), (p, 'a1', a), (p, 'b2', b);
  insert into public.repuestos_items (proyecto_id, descripcion, fase_id, eliminado_en) values (p, 'eliminado', a, now());
  update public.repuestos_proyectos set ap_vence_el = date '2027-05-01' where id = p;
  r := pg_temp.rlp_ok('L5 listar', pg_temp.rlp_corre(ve, format(q, p)));
  if r ->> 'ap_vence_el' is distinct from '2027-05-01' or r ->> 'items' is distinct from '4' then raise exception 'L5: el AP y las cuentas %', r; end if;
  if jsonb_path_query_array(r, '$.fases[*].fase_id') is distinct from jsonb_build_array(a, b, null)
     or jsonb_path_query_array(r, '$.fases[*].items') is distinct from '[1, 2, 1]'::jsonb
     or jsonb_path_query_array(r, '$.fases[*].nombre') is distinct from '["rlp a", "rlp b", null]'::jsonb
     or r #>> '{fases,0,color}' is distinct from '#aa0000' then
    raise exception 'L5: los ítems por fase %', r -> 'fases';
  end if;
  if (select array_agg(k order by k) from jsonb_object_keys(r #> '{fases,0}') k) is distinct from array['color', 'fase_id', 'items', 'nombre'] then
    raise exception 'L5: claves de una fase %', r #> '{fases,0}';
  end if;
  insert into public.repuestos_items (proyecto_id, descripcion, fase_id) select grande, 'rlp ' || n, case when n % 2 = 0 then a else b end from generate_series(1, 205) n;
  r := pg_temp.rlp_ok('L5 grande', pg_temp.rlp_corre(ve, format(q, grande)));
  if r ->> 'items' is distinct from '201' or (select sum((e ->> 'items')::int) from jsonb_array_elements(r -> 'fases') e) is distinct from 201 or r -> 'ap_vence_el' is distinct from 'null'::jsonb then
    raise exception 'L5: con 205 ítems, 201 en las cuentas y en las fases %', r;
  end if;
  -- Sin ítems, sin fases.
  update public.repuestos_items set eliminado_en = now() where proyecto_id = p;
  if pg_temp.rlp_corre(ve, format(q, p)) -> 'fases' is distinct from '[]'::jsonb then raise exception 'L5: sin ítems, fases vacías'; end if;
end $$;
rollback;
