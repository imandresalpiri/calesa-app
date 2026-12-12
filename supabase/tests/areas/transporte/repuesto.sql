-- El transporte de un ítem de repuesto: su contenedor, «viaja con el vehículo» (`transporte_seguir_al_vehiculo`) y los contenedores que se le ofrecen
-- (`contenedores_para_el_item`). No depende de otro archivo (`SOLO=areas/transporte/repuesto.sql`); los ayudantes son copia de `guardar.sql`. Cada
-- bloque abre su transacción, comprueba las invariantes diferidas y la revierte.
--
-- Qué asegura:
--   R1. `transporte_guardar` de un repuesto de un proyecto externo crea el contenedor sin origen; el de un proyecto con vehículo, en el origen del
--       vehículo; dos ítems de proyectos distintos comparten el contenedor por su número.
--   R2. `transporte_seguir_al_vehiculo` vacía lo propio (las notas quedan) y devuelve {id, actualizado_en, sin_cambios}; igual no mueve la versión;
--       sin vehículo da 23514 `sigue_al_vehiculo`; con versión vieja, con la esperada nula y la fila ya creada, o con una esperada sin fila, PT409; sin
--       `repuestos.editar`, 42501; sin fila y sin seguir no crea nada; después, `transporte_guardar` con un contenedor da 23514 `contenedor`.
--   R3. `contenedores_para_el_item` ofrece sólo los del origen de la unidad (sin origen en un proyecto externo), por número, con prefijo normalizado y
--       tope + 1 (`hay_mas`); un prefijo inválido da 22023 `prefijo`; con el contenedor apagado en el flujo, nada; sin `repuestos.editar`, 42501.

-- La primera cuenta de una base vacía queda dueña (con `SOLO=`): una de relleno antes, para que ninguna de la prueba lo sea.
create or replace function pg_temp.trr_persona(p_concesiones text[]) returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid(); v_rol uuid; c text;
begin
  if not exists (select 1 from auth.users) then
    insert into auth.users (id, email, raw_app_meta_data) values (gen_random_uuid(), 'relleno-trr@ejemplo.com', '{"invitado": true}');
  end if;
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  insert into public.roles (clave, nombre) values ('trr_' || substr(v_id::text, 1, 8), 'trr ' || substr(v_id::text, 1, 8)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (v_id, v_rol, true);
  foreach c in array p_concesiones loop
    insert into public.roles_permisos (rol_id, permiso_clave, origen_id, alcance)
    values (v_rol, split_part(c, '@', 1), nullif(split_part(c, '@', 2), '')::uuid, 'todos');
  end loop;
  return v_id;
end $f$;

-- Dos orígenes con un vehículo cada uno, una fase en el flujo de repuestos del primero y otra en el de los proyectos externos.
create or replace function pg_temp.trr_terreno() returns jsonb language plpgsql as $f$
declare o uuid; o2 uuid; v uuid; fo uuid; fe uuid; s text := substr(replace(gen_random_uuid()::text, '-', ''), 1, 8);
begin
  insert into public.origenes (clave, nombre, tipo) values ('trr_' || s, 'trr origen ' || s, 'manual') returning id into o;
  insert into public.origenes (clave, nombre, tipo) values ('trr2_' || s, 'trr origen 2 ' || s, 'manual') returning id into o2;
  insert into public.vehiculos (origen_id, titulo) values (o, 'trr vehículo') returning id into v;
  insert into public.fases (flujo_id, nombre, orden) select f.id, 'trr en tránsito', 10 from public.flujos f where f.origen_repuestos_id = o returning id into fo;
  insert into public.fases (flujo_id, nombre, orden)
    select f.id, 'trr externo', 1910 from public.flujos f where f.ambito = 'repuestos' and f.origen_repuestos_id is null returning id into fe;
  return jsonb_build_object('o', o, 'o2', o2, 'v', v, 'fo', fo, 'fe', fe);
end $f$;

-- Un ítem en la fase dada: del proyecto del vehículo si se pasa (uno por vehículo), de un proyecto externo nuevo si no.
create or replace function pg_temp.trr_item(p_fase uuid, p_vehiculo uuid default null) returns uuid language plpgsql as $f$
declare pr uuid; i uuid;
begin
  if p_vehiculo is null then
    insert into public.repuestos_proyectos (vehiculo_etiqueta) values ('trr proyecto') returning id into pr;
  else
    select id into pr from public.repuestos_proyectos where vehiculo_id = p_vehiculo and eliminado_en is null;
    if pr is null then
      insert into public.repuestos_proyectos (vehiculo_id) values (p_vehiculo) returning id into pr;
    end if;
  end if;
  insert into public.repuestos_items (proyecto_id, descripcion, fase_id) values (pr, 'trr ítem', p_fase) returning id into i;
  return i;
end $f$;

-- Corre `p_sql` como `p_quien` (authenticated): el jsonb que devuelve, o `{error, mensaje, hint}`.
create or replace function pg_temp.trr_corre(p_quien uuid, p_sql text) returns jsonb language plpgsql as $f$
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

create or replace function pg_temp.trr_guardar(p_quien uuid, p_r uuid, p_esperada timestamptz, p_cambios jsonb) returns jsonb language sql as $f$
  select pg_temp.trr_corre(p_quien, format('select public.transporte_guardar(null, %L, %L, %L, %L, %L)', p_r, p_esperada, p_cambios,
    (select x.embarque_actualizado_en from public.transportes_con_embarque x where p_esperada is not null and x.repuesto_id = p_r),
    (select x.contenedor_actualizado_en from public.transportes_con_embarque x where p_esperada is not null and x.repuesto_id = p_r)));
$f$;

create or replace function pg_temp.trr_seguir(p_quien uuid, p_r uuid, p_sigue boolean, p_esperada timestamptz) returns jsonb language sql as $f$
  select pg_temp.trr_corre(p_quien, format('select public.transporte_seguir_al_vehiculo(%L, %L, %L)', p_r, p_sigue, p_esperada));
$f$;

create or replace function pg_temp.trr_ofrecidos(p_quien uuid, p_r uuid, p_prefijo text, p_tope int) returns jsonb language sql as $f$
  select pg_temp.trr_corre(p_quien, format('select public.contenedores_para_el_item(%L, %L, %L)', p_r, p_prefijo, p_tope));
$f$;

create or replace function pg_temp.trr_es(p_que text, p_r jsonb, p_estado text, p_hint text default null) returns void language plpgsql as $f$
begin
  if p_r ->> 'error' is distinct from p_estado or (p_hint is not null and p_r ->> 'hint' is distinct from p_hint) then
    raise exception '%: debía dar % (hint %) y dio %', p_que, p_estado, p_hint, p_r;
  end if;
end $f$;

create or replace function pg_temp.trr_pasa(p_que text, p_r jsonb) returns timestamptz language plpgsql as $f$
begin
  if p_r ? 'error' or p_r ->> 'actualizado_en' is null then raise exception '%: debía guardar y dio %', p_que, p_r; end if;
  return (p_r ->> 'actualizado_en')::timestamptz;
end $f$;

create or replace function pg_temp.trr_version(p_r uuid) returns timestamptz language sql as $f$
  select actualizado_en from public.transportes where repuesto_id = p_r;
$f$;

-- @test transporte: el contenedor de un repuesto es sin origen en un proyecto externo y del vehículo en uno con vehículo; se comparte por número (R1)
begin;
do $$
declare
  t jsonb := pg_temp.trr_terreno(); ed uuid := pg_temp.trr_persona(array['repuestos.ver', 'repuestos.editar']);
  externo uuid := pg_temp.trr_item((t ->> 'fe')::uuid); otro_externo uuid := pg_temp.trr_item((t ->> 'fe')::uuid);
  con_vehiculo uuid := pg_temp.trr_item((t ->> 'fo')::uuid, (t ->> 'v')::uuid);
  c1 uuid; c2 uuid; c3 uuid; o1 uuid; o3 uuid;
begin
  perform pg_temp.trr_pasa('R1 externo', pg_temp.trr_guardar(ed, externo, null, '{"contenedor": "qztrr1"}'));
  perform pg_temp.trr_pasa('R1 con vehículo', pg_temp.trr_guardar(ed, con_vehiculo, null, '{"contenedor": "QZTRR1"}'));
  perform pg_temp.trr_pasa('R1 otro externo', pg_temp.trr_guardar(ed, otro_externo, null, '{"contenedor": "QZTRR1"}'));
  select t1.contenedor_id, c.origen_id into c1, o1 from public.transportes t1 join public.contenedores c on c.id = t1.contenedor_id where t1.repuesto_id = externo;
  select t1.contenedor_id, c.origen_id into c3, o3 from public.transportes t1 join public.contenedores c on c.id = t1.contenedor_id where t1.repuesto_id = con_vehiculo;
  select t1.contenedor_id into c2 from public.transportes t1 where t1.repuesto_id = otro_externo;
  if c1 is null or o1 is not null then raise exception 'R1: el de un externo debía ser sin origen (%, %)', c1, o1; end if;
  if o3 is distinct from (t ->> 'o')::uuid or c3 is not distinct from c1 then raise exception 'R1: el de uno con vehículo debía ser del origen del vehículo'; end if;
  if c2 is distinct from c1 then raise exception 'R1: dos externos con el mismo número debían compartir el contenedor'; end if;
end $$;
set constraints public.trg_transporte_invariante, public.trg_contenedor_invariante immediate;
rollback;

-- @test transporte: viajar con el vehículo vacía lo propio, con versión y permiso; después no recibe contenedor (R2)
begin;
do $$
declare
  t jsonb := pg_temp.trr_terreno(); ed uuid := pg_temp.trr_persona(array['repuestos.ver', 'repuestos.editar']);
  sin_editar uuid := pg_temp.trr_persona(array['repuestos.ver', 'logistica.ver', 'logistica.transporte.editar']);
  i uuid := pg_temp.trr_item((t ->> 'fo')::uuid, (t ->> 'v')::uuid); nuevo uuid := pg_temp.trr_item((t ->> 'fo')::uuid, (t ->> 'v')::uuid);
  sin_fila uuid := pg_temp.trr_item((t ->> 'fo')::uuid, (t ->> 'v')::uuid); externo uuid := pg_temp.trr_item((t ->> 'fe')::uuid);
  v1 timestamptz; v2 timestamptz; r jsonb; tr public.transportes;
begin
  v1 := pg_temp.trr_pasa('R2 propio', pg_temp.trr_guardar(ed, i, null, '{"contenedor": "QZTRR5", "zarpe_el": "2026-11-01", "notas": "trr nota"}'));
  perform pg_temp.trr_es('R2 sin editar', pg_temp.trr_seguir(sin_editar, i, true, v1), '42501');
  perform pg_temp.trr_es('R2 versión vieja', pg_temp.trr_seguir(ed, i, true, v1 - interval '1 microsecond'), 'PT409');
  perform pg_temp.trr_es('R2 esperada nula con fila', pg_temp.trr_seguir(ed, i, true, null), 'PT409');
  r := pg_temp.trr_seguir(ed, i, true, v1);
  v2 := pg_temp.trr_pasa('R2 seguir', r);
  if (select array_agg(k order by k) from jsonb_object_keys(r) k) is distinct from array['actualizado_en', 'id', 'sin_cambios']
     or r -> 'sin_cambios' is distinct from 'false'::jsonb then
    raise exception 'R2: la respuesta %', r;
  end if;
  select * into tr from public.transportes where repuesto_id = i;
  if not tr.sigue_al_vehiculo or tr.contenedor_id is not null or tr.embarque_id is not null or tr.zarpe_el is not null
     or tr.notas is distinct from 'trr nota' then
    raise exception 'R2: debía vaciar lo propio y dejar las notas: %', to_jsonb(tr);
  end if;
  r := pg_temp.trr_seguir(ed, i, true, v2);
  if r -> 'sin_cambios' is distinct from 'true'::jsonb or (r ->> 'actualizado_en')::timestamptz is distinct from v2 then
    raise exception 'R2: igual no debía mover la versión: %', r;
  end if;
  perform pg_temp.trr_es('R2 contenedor siguiendo', pg_temp.trr_guardar(ed, i, v2, '{"contenedor": "QZTRR6"}'), '23514', 'contenedor');
  perform pg_temp.trr_pasa('R2 dejar de seguir', pg_temp.trr_seguir(ed, i, false, v2));
  if (select sigue_al_vehiculo or contenedor_id is not null from public.transportes where repuesto_id = i) then
    raise exception 'R2: debía dejar de seguir sin traer el contenedor de vuelta';
  end if;
  -- Sin vehículo no sigue a nadie.
  perform pg_temp.trr_es('R2 externo', pg_temp.trr_seguir(ed, externo, true, null), '23514', 'sigue_al_vehiculo');
  -- Sin fila: seguir la crea (esperada nula); otra vez nula, PT409; una esperada sin fila, PT409; no seguir no crea nada.
  perform pg_temp.trr_pasa('R2 crear siguiendo', pg_temp.trr_seguir(ed, nuevo, true, null));
  if not (select sigue_al_vehiculo from public.transportes where repuesto_id = nuevo) then raise exception 'R2: debía crear la fila siguiendo'; end if;
  perform pg_temp.trr_es('R2 crear otra vez', pg_temp.trr_seguir(ed, nuevo, false, null), 'PT409');
  perform pg_temp.trr_es('R2 esperada sin fila', pg_temp.trr_seguir(ed, sin_fila, true, now()), 'PT409');
  r := pg_temp.trr_seguir(ed, sin_fila, false, null);
  if r ? 'error' or r -> 'id' is distinct from 'null'::jsonb or r -> 'sin_cambios' is distinct from 'true'::jsonb
     or exists (select 1 from public.transportes where repuesto_id = sin_fila) then
    raise exception 'R2: sin fila y sin seguir no debía crear nada: %', r;
  end if;
end $$;
set constraints public.trg_transporte_invariante, public.trg_contenedor_invariante immediate;
rollback;

-- @test transporte: los contenedores ofrecidos a un ítem son los del origen de su unidad, con prefijo y tope (R3)
begin;
do $$
declare
  t jsonb := pg_temp.trr_terreno(); ed uuid := pg_temp.trr_persona(array['repuestos.ver', 'repuestos.editar']);
  solo_ver uuid := pg_temp.trr_persona(array['repuestos.ver']);
  i uuid := pg_temp.trr_item((t ->> 'fo')::uuid, (t ->> 'v')::uuid); externo uuid := pg_temp.trr_item((t ->> 'fe')::uuid); r jsonb;
begin
  insert into public.contenedores (origen_id, numero) values
    ((t ->> 'o')::uuid, 'QZTRRA2'), ((t ->> 'o')::uuid, 'QZTRRA1'), ((t ->> 'o')::uuid, 'QZTRRA3'), ((t ->> 'o')::uuid, 'QZTRRB1'),
    ((t ->> 'o2')::uuid, 'QZTRRA0'), (null, 'QZTRRAX');
  r := pg_temp.trr_ofrecidos(ed, i, ' qztrr a ', 2);
  if jsonb_path_query_array(r, '$.contenedores[*].numero') is distinct from '["QZTRRA1", "QZTRRA2"]'::jsonb or r -> 'hay_mas' is distinct from 'true'::jsonb then
    raise exception 'R3: con tope 2 debían ser A1 y A2 y que hay más: %', r;
  end if;
  if (select array_agg(k order by k) from jsonb_object_keys(r #> '{contenedores,0}') k) is distinct from array['id', 'numero'] then
    raise exception 'R3: claves de un contenedor %', r;
  end if;
  r := pg_temp.trr_ofrecidos(ed, i, 'QZTRRA', null);
  if jsonb_path_query_array(r, '$.contenedores[*].numero') is distinct from '["QZTRRA1", "QZTRRA2", "QZTRRA3"]'::jsonb or r -> 'hay_mas' is distinct from 'false'::jsonb then
    raise exception 'R3: sólo los del origen del vehículo: %', r;
  end if;
  r := pg_temp.trr_ofrecidos(ed, externo, 'QZTRR', 10);
  if jsonb_path_query_array(r, '$.contenedores[*].numero') is distinct from '["QZTRRAX"]'::jsonb then
    raise exception 'R3: a un externo, sólo los sin origen: %', r;
  end if;
  perform pg_temp.trr_es('R3 prefijo inválido', pg_temp.trr_ofrecidos(ed, i, 'ab#', 10), '22023', 'prefijo');
  perform pg_temp.trr_es('R3 sin editar', pg_temp.trr_ofrecidos(solo_ver, i, null, 10), '42501');
  update public.flujos_reglas set activa = false
   where regla = 'contenedor' and flujo_id = (select p.flujo_id from public.repuestos_items x join public.repuestos_proyectos p on p.id = x.proyecto_id where x.id = i);
  if pg_temp.trr_ofrecidos(ed, i, 'QZTRR', 10) is distinct from '{"contenedores": [], "hay_mas": false}'::jsonb then
    raise exception 'R3: con el contenedor apagado, nada';
  end if;
end $$;
set constraints public.trg_transporte_invariante, public.trg_contenedor_invariante immediate;
rollback;
