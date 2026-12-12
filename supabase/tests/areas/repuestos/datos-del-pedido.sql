-- Los datos de la hoja «Pedidos» en el ítem de repuesto (fecha de pedido, taller de destino, bodega, N.º de orden) y el vencimiento AP del proyecto.
-- No depende de otro archivo (`SOLO=areas/repuestos/datos-del-pedido.sql`); los ayudantes son copia de `escritura-directa.sql`. Cada bloque abre su
-- transacción y la revierte.
--
-- Qué asegura:
--   P1. El `update` directo de `taller_id` o `bodega_id` pide un valor activo de su catálogo (22023 con la columna en el hint); nulo vale; el taller
--       desactivado que ya tenía se conserva al editar otra columna.
--   P2. Con el proyecto cerrado, `pedido_el` y `numero_de_orden` no cambian (23514 hint `proyecto`: el trigger vigila las columnas nuevas); abierto,
--       un N.º de orden de 61 caracteres o con espacios al borde da 22023 hint `numero_de_orden`, y una fecha de pedido infinita, 22023 `pedido_el`.
--   P3. `repuesto_item_crear` guarda los cuatro datos (el N.º de orden sin espacios al borde); un taller que es de bodega da 22023 `taller_id`; una
--       fecha imposible o una palabra que `date` aceptaría dan 22023 `pedido_el`.
--   P4. Un taller o una bodega en uso no se borra (23514 `en_uso`); sin uso, sí.
--   P5. `repuesto_proyecto_ap_guardar` guarda y vacía el vencimiento; igual no mueve la versión; con la versión vieja da PT409; infinito da 22023
--       `ap_vence_el`; cerrado da 23514 `proyecto`; sin `repuestos.editar`, 42501; sin `repuestos.ver`, PT409. Nadie escribe `ap_vence_el` con un `update` directo, y `anon` no
--       ejecuta las funciones nuevas.

create or replace function pg_temp.rdp_sin_duena() returns void language plpgsql as $f$
begin
  if not exists (select 1 from auth.users) then
    insert into auth.users (id, email, raw_app_meta_data) values (gen_random_uuid(), 'relleno-rdp@ejemplo.com', '{"invitado": true}');
  end if;
end $f$;

-- Una persona con un rol propio: cada concesión es `clave` o `clave@origen`.
create or replace function pg_temp.rdp_persona(p_concesiones text[]) returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid(); v_rol uuid; c text;
begin
  perform pg_temp.rdp_sin_duena();
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  insert into public.roles (clave, nombre) values ('rdp_' || substr(v_id::text, 1, 8), 'rdp ' || substr(v_id::text, 1, 8)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (v_id, v_rol, true);
  foreach c in array p_concesiones loop
    insert into public.roles_permisos (rol_id, permiso_clave, origen_id, alcance)
    values (v_rol, split_part(c, '@', 1), nullif(split_part(c, '@', 2), '')::uuid, 'todos');
  end loop;
  return v_id;
end $f$;

-- Corre `p_sql` como `p_quien` (authenticated): el jsonb que devuelve, o `{error, mensaje, hint}`.
create or replace function pg_temp.rdp_corre(p_quien uuid, p_sql text) returns jsonb language plpgsql as $f$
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

create or replace function pg_temp.rdp_es(p_que text, p_r jsonb, p_estado text, p_hint text, p_mensaje text default null) returns void language plpgsql as $f$
begin
  if p_r ->> 'error' is distinct from p_estado or p_r ->> 'hint' is distinct from p_hint
     or (p_mensaje is not null and p_r ->> 'mensaje' is distinct from p_mensaje) then
    raise exception '%: debía dar % (hint %) «%» y dio %', p_que, p_estado, p_hint, coalesce(p_mensaje, '…'), p_r;
  end if;
end $f$;

create or replace function pg_temp.rdp_ok(p_que text, p_r jsonb) returns jsonb language plpgsql as $f$
begin
  if p_r ? 'error' then raise exception '%: debía pasar y dio %', p_que, p_r; end if;
  return p_r;
end $f$;

create or replace function pg_temp.rdp_proyecto(p_quien uuid) returns uuid language plpgsql as $f$
declare i uuid := gen_random_uuid();
begin
  perform pg_temp.rdp_ok('proyecto', pg_temp.rdp_corre(p_quien, format('select public.repuesto_proyecto_crear(%L, %L)', i, '{"vehiculo_etiqueta": "rdp"}')));
  return i;
end $f$;

create or replace function pg_temp.rdp_crear(p_quien uuid, p_proyecto uuid, p_datos jsonb, p_id uuid default gen_random_uuid()) returns jsonb language sql as $f$
  select pg_temp.rdp_corre(p_quien, format('select public.repuesto_item_crear(%L, %L, %L)', p_id, p_proyecto, p_datos));
$f$;

create or replace function pg_temp.rdp_item(p_quien uuid, p_proyecto uuid, p_datos jsonb default '{"descripcion": "x"}') returns uuid language plpgsql as $f$
declare i uuid := gen_random_uuid();
begin
  perform pg_temp.rdp_ok('ítem', pg_temp.rdp_crear(p_quien, p_proyecto, p_datos, i));
  return i;
end $f$;

create or replace function pg_temp.rdp_cerrar(p_quien uuid, p_proyecto uuid) returns void language plpgsql as $f$
begin
  perform pg_temp.rdp_ok('cerrar', pg_temp.rdp_corre(p_quien, format('select public.repuesto_proyecto_cerrar(%L, %L)', p_proyecto,
    (select actualizado_en from public.repuestos_proyectos where id = p_proyecto))));
end $f$;

-- Un `update` directo de una columna del ítem, como lo manda la hoja: el número de filas, o el error.
create or replace function pg_temp.rdp_poner(p_quien uuid, p_item uuid, p_columna text, p_valor text) returns jsonb language sql as $f$
  select pg_temp.rdp_corre(p_quien, format('with x as (update public.repuestos_items set %I = %L where id = %L returning 1) select to_jsonb(count(*)) from x',
    p_columna, p_valor, p_item));
$f$;

create or replace function pg_temp.rdp_catalogo(p_catalogo text, p_activo boolean default true) returns uuid language sql as $f$
  insert into public.repuestos_catalogos (catalogo, nombre, activo) values (p_catalogo, 'rdp ' || p_catalogo || ' ' || gen_random_uuid(), p_activo) returning id;
$f$;

-- Borra un valor del catálogo como lo haría la configuración: nada, o `{error, hint}`.
create or replace function pg_temp.rdp_borrar(p_id uuid) returns jsonb language plpgsql as $f$
declare v_e text; v_h text;
begin
  delete from public.repuestos_catalogos where id = p_id;
  return '{}'::jsonb;
exception when others then
  get stacked diagnostics v_e = returned_sqlstate, v_h = pg_exception_hint;
  return jsonb_build_object('error', v_e, 'hint', nullif(v_h, ''));
end $f$;

create or replace function pg_temp.rdp_ap(p_quien uuid, p_proyecto uuid, p_fecha text, p_esperada timestamptz) returns jsonb language sql as $f$
  select pg_temp.rdp_corre(p_quien, format('select public.repuesto_proyecto_ap_guardar(%L, %L, %L)', p_proyecto, p_fecha, p_esperada));
$f$;

-- @test repuestos: el taller y la bodega del ítem piden un valor activo de su catálogo; el desactivado guardado se conserva (P1)
begin;
do $$
declare
  ed uuid := pg_temp.rdp_persona(array['repuestos.ver', 'repuestos.editar']);
  p uuid := pg_temp.rdp_proyecto(ed); i uuid;
  taller uuid := pg_temp.rdp_catalogo('taller'); bodega uuid := pg_temp.rdp_catalogo('bodega');
  taller_inactivo uuid := pg_temp.rdp_catalogo('taller', false);
  v_taller uuid; v_bodega uuid;
begin
  i := pg_temp.rdp_item(ed, p);
  perform pg_temp.rdp_es('P1 taller que es bodega', pg_temp.rdp_poner(ed, i, 'taller_id', bodega::text), '22023', 'taller_id',
    'Ese valor ya no está en el catálogo.');
  perform pg_temp.rdp_es('P1 bodega que es taller', pg_temp.rdp_poner(ed, i, 'bodega_id', taller::text), '22023', 'bodega_id');
  perform pg_temp.rdp_es('P1 taller inactivo', pg_temp.rdp_poner(ed, i, 'taller_id', taller_inactivo::text), '22023', 'taller_id');
  if pg_temp.rdp_ok('P1 taller', pg_temp.rdp_poner(ed, i, 'taller_id', taller::text)) is distinct from '1'::jsonb then raise exception 'P1: el taller debía guardarse'; end if;
  if pg_temp.rdp_ok('P1 bodega', pg_temp.rdp_poner(ed, i, 'bodega_id', bodega::text)) is distinct from '1'::jsonb then raise exception 'P1: la bodega debía guardarse'; end if;
  -- Desactivado después de elegirlo: editar otra columna no lo pierde ni lo rechaza.
  update public.repuestos_catalogos set activo = false where id = taller;
  perform pg_temp.rdp_ok('P1 otra columna', pg_temp.rdp_poner(ed, i, 'notas', 'otra'));
  select taller_id, bodega_id into v_taller, v_bodega from public.repuestos_items where id = i;
  if v_taller is distinct from taller or v_bodega is distinct from bodega then raise exception 'P1: el taller desactivado debía conservarse'; end if;
  perform pg_temp.rdp_ok('P1 nulo', pg_temp.rdp_poner(ed, i, 'taller_id', null));
  if (select taller_id from public.repuestos_items where id = i) is not null then raise exception 'P1: nulo debía vaciar el taller'; end if;
end $$;
rollback;

-- @test repuestos: con el proyecto cerrado no cambian la fecha de pedido ni el N.º de orden; el N.º de orden lleva hasta 60 sin espacios al borde (P2)
begin;
do $$
declare
  ed uuid := pg_temp.rdp_persona(array['repuestos.ver', 'repuestos.editar']);
  p uuid := pg_temp.rdp_proyecto(ed); i uuid; v_fecha date; v_orden text;
begin
  i := pg_temp.rdp_item(ed, p);
  perform pg_temp.rdp_cerrar(ed, p);
  perform pg_temp.rdp_es('P2 fecha cerrado', pg_temp.rdp_poner(ed, i, 'pedido_el', '2026-12-01'), '23514', 'proyecto',
    'El proyecto está cerrado: reábrelo para cambiar los ítems.');
  perform pg_temp.rdp_es('P2 orden cerrado', pg_temp.rdp_poner(ed, i, 'numero_de_orden', 'OC-1'), '23514', 'proyecto');
  perform pg_temp.rdp_es('P2 taller cerrado', pg_temp.rdp_poner(ed, i, 'taller_id', pg_temp.rdp_catalogo('taller')::text), '23514', 'proyecto');
  update public.repuestos_proyectos set cerrado_en = null where id = p;
  perform pg_temp.rdp_es('P2 orden largo', pg_temp.rdp_poner(ed, i, 'numero_de_orden', repeat('x', 61)), '22023', 'numero_de_orden',
    'El N.º de orden lleva hasta 60 caracteres.');
  perform pg_temp.rdp_es('P2 orden con espacios', pg_temp.rdp_poner(ed, i, 'numero_de_orden', ' OC-1'), '22023', 'numero_de_orden');
  perform pg_temp.rdp_es('P2 fecha infinita', pg_temp.rdp_poner(ed, i, 'pedido_el', 'infinity'), '22023', 'pedido_el',
    'La fecha de pedido no es válida.');
  perform pg_temp.rdp_es('P2 fecha menos infinita', pg_temp.rdp_poner(ed, i, 'pedido_el', '-infinity'), '22023', 'pedido_el');
  perform pg_temp.rdp_ok('P2 orden', pg_temp.rdp_poner(ed, i, 'numero_de_orden', repeat('x', 60)));
  perform pg_temp.rdp_ok('P2 fecha', pg_temp.rdp_poner(ed, i, 'pedido_el', '2026-12-01'));
  select pedido_el, numero_de_orden into v_fecha, v_orden from public.repuestos_items where id = i;
  if v_fecha is distinct from date '2026-12-01' or v_orden is distinct from repeat('x', 60) then raise exception 'P2: abierto debía guardar los dos'; end if;
end $$;
rollback;

-- @test repuestos: el alta del ítem guarda los datos de la hoja y valida catálogo, fecha y N.º de orden (P3)
begin;
do $$
declare
  ed uuid := pg_temp.rdp_persona(array['repuestos.ver', 'repuestos.editar']);
  p uuid := pg_temp.rdp_proyecto(ed); i uuid;
  taller uuid := pg_temp.rdp_catalogo('taller'); bodega uuid := pg_temp.rdp_catalogo('bodega');
  v_fecha date; v_taller uuid; v_bodega uuid; v_orden text;
begin
  i := pg_temp.rdp_item(ed, p, jsonb_build_object('descripcion', 'Faro', 'pedido_el', '2026-11-30', 'taller_id', taller, 'bodega_id', bodega,
    'numero_de_orden', '  OC-77 '));
  select pedido_el, taller_id, bodega_id, numero_de_orden into v_fecha, v_taller, v_bodega, v_orden from public.repuestos_items where id = i;
  if v_fecha is distinct from date '2026-11-30' or v_taller is distinct from taller or v_bodega is distinct from bodega or v_orden is distinct from 'OC-77' then
    raise exception 'P3: el alta debía guardar los cuatro datos';
  end if;
  perform pg_temp.rdp_es('P3 taller que es bodega', pg_temp.rdp_crear(ed, p, jsonb_build_object('descripcion', 'x', 'taller_id', bodega)), '22023', 'taller_id');
  perform pg_temp.rdp_es('P3 bodega que es taller', pg_temp.rdp_crear(ed, p, jsonb_build_object('descripcion', 'x', 'bodega_id', taller)), '22023', 'bodega_id');
  perform pg_temp.rdp_es('P3 fecha imposible', pg_temp.rdp_crear(ed, p, '{"descripcion": "x", "pedido_el": "2026-02-30"}'), '22023', 'pedido_el',
    'La fecha de pedido no es válida.');
  perform pg_temp.rdp_es('P3 fecha en palabras', pg_temp.rdp_crear(ed, p, '{"descripcion": "x", "pedido_el": "today"}'), '22023', 'pedido_el');
  perform pg_temp.rdp_es('P3 orden largo', pg_temp.rdp_crear(ed, p, jsonb_build_object('descripcion', 'x', 'numero_de_orden', repeat('9', 61))), '22023',
    'numero_de_orden');
  -- En blanco es vacío.
  i := pg_temp.rdp_item(ed, p, '{"descripcion": "x", "numero_de_orden": "   ", "pedido_el": ""}');
  if (select numero_de_orden is not null or pedido_el is not null from public.repuestos_items where id = i) then raise exception 'P3: en blanco debía quedar vacío'; end if;
end $$;
rollback;

-- @test repuestos: un taller o una bodega en uso no se borra (P4)
begin;
do $$
declare
  ed uuid := pg_temp.rdp_persona(array['repuestos.ver', 'repuestos.editar']);
  p uuid := pg_temp.rdp_proyecto(ed);
  taller uuid := pg_temp.rdp_catalogo('taller'); bodega uuid := pg_temp.rdp_catalogo('bodega'); libre uuid := pg_temp.rdp_catalogo('taller');
begin
  perform pg_temp.rdp_item(ed, p, jsonb_build_object('descripcion', 'x', 'taller_id', taller, 'bodega_id', bodega));
  perform pg_temp.rdp_es('P4 taller en uso', pg_temp.rdp_borrar(taller), '23514', 'en_uso');
  perform pg_temp.rdp_es('P4 bodega en uso', pg_temp.rdp_borrar(bodega), '23514', 'en_uso');
  perform pg_temp.rdp_ok('P4 taller libre', pg_temp.rdp_borrar(libre));
  if not exists (select 1 from public.repuestos_catalogos where id = taller) or exists (select 1 from public.repuestos_catalogos where id = libre) then
    raise exception 'P4: debía quedar el taller en uso y no el libre';
  end if;
end $$;
rollback;

-- @test repuestos: el vencimiento AP del proyecto se guarda por su RPC, con versión, abierto y con permiso (P5)
begin;
do $$
declare
  ed uuid := pg_temp.rdp_persona(array['repuestos.ver', 'repuestos.editar']);
  solo_ver uuid := pg_temp.rdp_persona(array['repuestos.ver']);
  sin_ver uuid := pg_temp.rdp_persona(array['repuestos.editar']);
  p uuid := pg_temp.rdp_proyecto(ed); r jsonb; v1 timestamptz; v2 timestamptz;
begin
  v1 := (select actualizado_en from public.repuestos_proyectos where id = p);
  r := pg_temp.rdp_ok('P5 guardar', pg_temp.rdp_ap(ed, p, '2027-01-15', v1));
  if (select array_agg(k order by k) from jsonb_object_keys(r) k) is distinct from array['actualizado_en', 'ap_vence_el', 'id'] then raise exception 'P5: claves %', r; end if;
  if r ->> 'ap_vence_el' is distinct from '2027-01-15' or (select ap_vence_el from public.repuestos_proyectos where id = p) is distinct from date '2027-01-15' then
    raise exception 'P5: debía guardar el vencimiento: %', r;
  end if;
  v2 := (r ->> 'actualizado_en')::timestamptz;
  perform pg_temp.rdp_es('P5 versión vieja', pg_temp.rdp_ap(ed, p, '2027-02-01', v2 - interval '1 microsecond'), 'PT409', null);
  perform pg_temp.rdp_es('P5 infinito', pg_temp.rdp_ap(ed, p, 'infinity', v2), '22023', 'ap_vence_el', 'El vencimiento AP no es una fecha válida.');
  r := pg_temp.rdp_ok('P5 igual', pg_temp.rdp_ap(ed, p, '2027-01-15', v2));
  if (r ->> 'actualizado_en')::timestamptz is distinct from v2 then raise exception 'P5: igual no debía mover la versión'; end if;
  perform pg_temp.rdp_es('P5 sin editar', pg_temp.rdp_ap(solo_ver, p, '2027-02-01', v2), '42501', null);
  perform pg_temp.rdp_es('P5 sin ver', pg_temp.rdp_ap(sin_ver, p, '2027-02-01', v2), 'PT409', 'conflicto');
  -- Nadie lo escribe con un update directo: la columna no tiene grant.
  perform pg_temp.rdp_es('P5 update directo',
    pg_temp.rdp_corre(ed, format('update public.repuestos_proyectos set ap_vence_el = %L where id = %L', '2030-01-01', p)), '42501', null);
  r := pg_temp.rdp_ok('P5 vaciar', pg_temp.rdp_ap(ed, p, null, v2));
  if r -> 'ap_vence_el' is distinct from 'null'::jsonb then raise exception 'P5: nulo debía vaciar: %', r; end if;
  perform pg_temp.rdp_cerrar(ed, p);
  perform pg_temp.rdp_es('P5 cerrado', pg_temp.rdp_ap(ed, p, '2027-03-01', (select actualizado_en from public.repuestos_proyectos where id = p)), '23514', 'proyecto',
    'El proyecto está cerrado: reábrelo para cambiar el vencimiento AP.');
  -- Las funciones nuevas: para authenticated, nunca para anon.
  if has_function_privilege('anon', 'public.repuesto_proyecto_ap_guardar(uuid, date, timestamptz)', 'execute')
     or has_function_privilege('anon', 'public.repuestos_items_del_proyecto(uuid)', 'execute')
     or has_function_privilege('anon', 'public.repuestos_proveedores_de_items(uuid[])', 'execute')
     or has_function_privilege('anon', 'public.transporte_seguir_al_vehiculo(uuid, boolean, timestamptz)', 'execute')
     or has_function_privilege('anon', 'public.contenedores_para_el_item(uuid, text, integer)', 'execute')
     or has_function_privilege('anon', 'public.repuestos_proyectos_listar(bigint, integer, text, text, uuid, text, date)', 'execute') then
    raise exception 'P5: anon no debía ejecutar las funciones nuevas';
  end if;
  if not has_function_privilege('authenticated', 'public.repuesto_proyecto_ap_guardar(uuid, date, timestamptz)', 'execute')
     or not has_function_privilege('authenticated', 'public.repuestos_items_del_proyecto(uuid)', 'execute')
     or not has_function_privilege('authenticated', 'public.repuestos_proyectos_listar(bigint, integer, text, text, uuid, text, date)', 'execute') then
    raise exception 'P5: authenticated debía ejecutar las funciones nuevas';
  end if;
  if has_column_privilege('authenticated', 'public.repuestos_proyectos', 'ap_vence_el', 'update')
     or not has_column_privilege('authenticated', 'public.repuestos_items', 'numero_de_orden', 'update') then
    raise exception 'P5: el grant de update debía ir a las columnas del ítem y no al vencimiento AP';
  end if;
end $$;
rollback;
