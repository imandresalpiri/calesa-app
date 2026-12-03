-- Los tipos de documento se escriben sólo por RPC (5.03): un compartido pide `logistica.catalogos.gestionar` en cada origen que lo usa (el que lo
-- tapa con un propio activo de su clave no cuenta) y uno del flujo de un origen, `puede_configurar_flujo()` o esa clave en su origen; el nombre
-- repetido dice su grupo; la versión da PT409; en uso se desactiva y sin uso se borra; achicar los formatos que pide un requisito falla; la
-- escritura directa da 42501. Lo que valen los datos, en tipos-de-documento-datos.sql. Corre en PGlite (`pnpm db:probar`, después de la lista fija); cada bloque arma su terreno y lo revierte.

-- @test tipos de documento: los ayudantes
reset role;
create or replace function pg_temp.td_como(p_quien uuid) returns void language plpgsql as $f$
begin
  perform set_config('request.jwt.claim.sub', p_quien::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_quien, 'role', 'authenticated')::text, true);
end $f$;

-- El error de un SQL corrido como esa persona: «sqlstate» o «sqlstate/hint», o «sin error».
create or replace function pg_temp.td_codigo(p_quien uuid, p_sql text) returns text language plpgsql as $f$
declare v_hint text;
begin
  perform pg_temp.td_como(p_quien);
  set local role authenticated;
  execute p_sql;
  reset role;
  return 'sin error';
exception when others then
  get stacked diagnostics v_hint = pg_exception_hint;
  reset role;
  return sqlstate || coalesce('/' || nullif(v_hint, ''), '');
end $f$;

-- El error de un SQL corrido como esa persona con su texto: «sqlstate: mensaje», o «sin error».
create or replace function pg_temp.td_mensaje(p_quien uuid, p_sql text) returns text language plpgsql as $f$
begin
  perform pg_temp.td_como(p_quien);
  set local role authenticated;
  execute p_sql;
  reset role;
  return 'sin error';
exception when others then
  reset role;
  return sqlstate || ': ' || sqlerrm;
end $f$;

-- La respuesta jsonb de una RPC corrida como esa persona (un error sube).
create or replace function pg_temp.td_json(p_quien uuid, p_sql text) returns jsonb language plpgsql as $f$
declare r jsonb;
begin
  perform pg_temp.td_como(p_quien);
  set local role authenticated;
  execute p_sql into r;
  reset role;
  return r;
end $f$;

-- Dos orígenes (sus flujos nacen solos), una fase en el de A, un tipo global y uno de A, y tres personas con rol propio (la primera cuenta nace
-- dueña): Flor configura el flujo de A, Cata gestiona los catálogos de logística y Ana no tiene claves.
create or replace function pg_temp.td_preparar() returns void language plpgsql as $f$
declare a uuid; b uuid; p uuid; v_rol uuid; i int := 0;
begin
  insert into public.origenes (clave, nombre) values ('prueba_td_a', 'Prueba td A') returning id into a;
  insert into public.origenes (clave, nombre) values ('prueba_td_b', 'Prueba td B') returning id into b;
  insert into public.fases (flujo_id, nombre) select f.id, 'TD fase' from public.flujos f where f.origen_id = a;
  insert into public.tipos_documento (id, flujo_id, nombre) values ('00000000-0000-4000-8000-000000007d01', null, 'TD global');
  insert into public.tipos_documento (id, flujo_id, nombre)
  select '00000000-0000-4000-8000-000000007d02', f.id, 'TD de A' from public.flujos f where f.origen_id = a;
  foreach p in array array['00000000-0000-4000-8000-000000007d0f', '00000000-0000-4000-8000-000000007d0c',
                           '00000000-0000-4000-8000-000000007d0a']::uuid[] loop
    i := i + 1;
    insert into auth.users (id, email, raw_app_meta_data) values (p, p || '@ejemplo.com', '{"invitado": true}');
    update public.perfiles set nombre = 'TD ' || i, invitacion_aceptada_en = now() where id = p;
    delete from public.usuarios_roles where usuario_id = p;
    insert into public.roles (clave, nombre) values ('td_rol_' || i, 'TD rol ' || i) returning id into v_rol;
    insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (p, v_rol, true);
    if i = 1 then
      insert into public.roles_permisos (rol_id, permiso_clave, origen_id, alcance) values (v_rol, 'flujos.configurar', a, 'todos');
    elsif i = 2 then
      insert into public.roles_permisos (rol_id, permiso_clave, origen_id, alcance) values (v_rol, 'logistica.catalogos.gestionar', null, 'todos');
    end if;
  end loop;
end $f$;

-- Una persona más, con rol propio y las concesiones «clave@origen» (origen vacío: todos). Va después de td_preparar(): no nace dueña.
create or replace function pg_temp.td_persona(p uuid, p_concesiones text[]) returns void language plpgsql as $f$
declare v_rol uuid; c text;
begin
  insert into auth.users (id, email, raw_app_meta_data) values (p, p || '@ejemplo.com', '{"invitado": true}');
  update public.perfiles set nombre = 'TD ' || substr(p::text, 33), invitacion_aceptada_en = now() where id = p;
  delete from public.usuarios_roles where usuario_id = p;
  insert into public.roles (clave, nombre) values ('td_rol_' || substr(p::text, 33), 'TD rol ' || substr(p::text, 33)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (p, v_rol, true);
  foreach c in array p_concesiones loop
    insert into public.roles_permisos (rol_id, permiso_clave, origen_id, alcance)
    values (v_rol, split_part(c, '@', 1), nullif(split_part(c, '@', 2), '')::uuid, 'todos');
  end loop;
end $f$;

create or replace function pg_temp.td_flujo(p_clave text) returns uuid language sql as $f$
  select f.id from public.flujos f join public.origenes o on o.id = f.origen_id where o.clave = p_clave
$f$;

create or replace function pg_temp.td_version(p_id uuid) returns timestamptz language sql as $f$
  select actualizado_en from public.tipos_documento where id = p_id
$f$;

-- @test tipos de documento: crear pide el permiso de su grupo (compartido: catálogos; de flujo: configurar ese flujo o los catálogos de su origen)
begin;
select pg_temp.td_preparar();
do $$
declare flor uuid := '00000000-0000-4000-8000-000000007d0f'; cata uuid := '00000000-0000-4000-8000-000000007d0c';
        ana uuid := '00000000-0000-4000-8000-000000007d0a'; fa uuid := pg_temp.td_flujo('prueba_td_a'); fb uuid := pg_temp.td_flujo('prueba_td_b');
        r text;
begin
  r := pg_temp.td_codigo(flor, format('select public.tipo_documento_crear(gen_random_uuid(), null, %L)', '{"nombre":"Global de Flor"}'));
  if r <> '42501' then raise exception 'Flor creó un global: %', r; end if;
  r := pg_temp.td_codigo(flor, format('select public.tipo_documento_crear(gen_random_uuid(), %L, %L)', fb, '{"nombre":"De B por Flor"}'));
  if r <> '42501' then raise exception 'Flor creó uno del flujo de B: %', r; end if;
  r := pg_temp.td_codigo(ana, format('select public.tipo_documento_crear(gen_random_uuid(), %L, %L)', fa, '{"nombre":"De A por Ana"}'));
  if r <> '42501' then raise exception 'Ana creó uno del flujo de A: %', r; end if;
  r := pg_temp.td_codigo(cata, format('select public.tipo_documento_crear(gen_random_uuid(), null, %L)', '{"nombre":"Global de Cata"}'));
  if r <> 'sin error' then raise exception 'Cata no creó un global: %', r; end if;
  r := pg_temp.td_codigo(flor, format('select public.tipo_documento_crear(gen_random_uuid(), %L, %L)', fa, '{"nombre":"De A por Flor"}'));
  if r <> 'sin error' then raise exception 'Flor no creó uno del flujo de A: %', r; end if;
  r := pg_temp.td_codigo(cata, format('select public.tipo_documento_crear(gen_random_uuid(), %L, %L)', fa, '{"nombre":"De A por Cata"}'));
  if r <> 'sin error' then raise exception 'Cata, con los catálogos de A, no creó uno del flujo de A: %', r; end if;
  if (select count(*) from (select 1 from public.tipos_documento where nombre in ('Global de Cata', 'De A por Flor', 'De A por Cata') limit 4) q) <> 3 then
    raise exception 'no quedaron los tres tipos creados';
  end if;
end $$;
rollback;

-- @test tipos de documento: guardar pide el permiso del grupo de la fila, antes que la versión
begin;
select pg_temp.td_preparar();
do $$
declare flor uuid := '00000000-0000-4000-8000-000000007d0f'; cata uuid := '00000000-0000-4000-8000-000000007d0c';
        ana uuid := '00000000-0000-4000-8000-000000007d0a';
        g uuid := '00000000-0000-4000-8000-000000007d01'; a uuid := '00000000-0000-4000-8000-000000007d02'; r text;
begin
  r := pg_temp.td_codigo(flor, format('select public.tipo_documento_guardar(%L, %L, %L)', g, pg_temp.td_version(g), '{"nombre":"Por Flor"}'));
  if r <> '42501' then raise exception 'Flor guardó el global: %', r; end if;
  r := pg_temp.td_codigo(flor, format('select public.tipo_documento_guardar(%L, %L, %L)', g, '2000-01-01', '{"nombre":"Por Flor"}'));
  if r <> '42501' then raise exception 'Flor con versión vieja no recibió 42501 en el global: %', r; end if;
  r := pg_temp.td_codigo(cata, format('select public.tipo_documento_guardar(%L, %L, %L)', a, pg_temp.td_version(a), '{"nombre":"De A por Cata"}'));
  if r <> 'sin error' then raise exception 'Cata, con los catálogos de A, no guardó el de A: %', r; end if;
  r := pg_temp.td_codigo(ana, format('select public.tipo_documento_guardar(%L, %L, %L)', a, pg_temp.td_version(a), '{"nombre":"Por Ana"}'));
  if r <> '42501' then raise exception 'Ana guardó el de A: %', r; end if;
  r := pg_temp.td_codigo(cata, format('select public.tipo_documento_guardar(%L, %L, %L)', g, pg_temp.td_version(g), '{"nombre":"Por Cata"}'));
  if r <> 'sin error' then raise exception 'Cata no guardó el global: %', r; end if;
  r := pg_temp.td_codigo(flor, format('select public.tipo_documento_guardar(%L, %L, %L)', a, pg_temp.td_version(a), '{"nombre":"Por Flor"}'));
  if r <> 'sin error' then raise exception 'Flor no guardó el de A: %', r; end if;
  if (select nombre from public.tipos_documento where id = g) <> 'Por Cata' or (select nombre from public.tipos_documento where id = a) <> 'Por Flor' then
    raise exception 'guardar no dejó los nombres';
  end if;
  r := pg_temp.td_codigo(cata, format('select public.tipo_documento_guardar(%L, %L, %L)', g, pg_temp.td_version(g), '{"proposito":"titulo"}'));
  if r <> '22023/proposito' then raise exception 'guardar cambió el propósito: %', r; end if;
end $$;
rollback;

-- @test tipos de documento: mover pide el permiso del grupo de la fila y no cambia versiones
begin;
select pg_temp.td_preparar();
do $$
declare flor uuid := '00000000-0000-4000-8000-000000007d0f'; cata uuid := '00000000-0000-4000-8000-000000007d0c';
        ana uuid := '00000000-0000-4000-8000-000000007d0a';
        g uuid := '00000000-0000-4000-8000-000000007d01'; a uuid := '00000000-0000-4000-8000-000000007d02'; r text; v timestamptz;
begin
  r := pg_temp.td_codigo(flor, format('select public.tipo_documento_mover(%L, %L)', g, pg_temp.td_version(g)));
  if r <> '42501' then raise exception 'Flor movió el global: %', r; end if;
  r := pg_temp.td_codigo(ana, format('select public.tipo_documento_mover(%L, %L)', a, pg_temp.td_version(a)));
  if r <> '42501' then raise exception 'Ana movió el de A: %', r; end if;
  v := pg_temp.td_version(g);
  r := pg_temp.td_codigo(cata, format('select public.tipo_documento_mover(%L, %L)', g, v));
  if r <> 'sin error' then raise exception 'Cata no movió el global: %', r; end if;
  if (select min(orden) from public.tipos_documento where flujo_id is null) <> (select orden from public.tipos_documento where id = g)
     or pg_temp.td_version(g) <> v then
    raise exception 'el global no quedó primero o cambió su versión';
  end if;
  r := pg_temp.td_codigo(flor, format('select public.tipo_documento_mover(%L, %L, %L)', a, pg_temp.td_version(a), g));
  if r <> 'PT409' then raise exception 'mover el de A después de un global dio %', r; end if;
  r := pg_temp.td_codigo(flor, format('select public.tipo_documento_mover(%L, %L)', a, pg_temp.td_version(a)));
  if r <> 'sin error' then raise exception 'Flor no movió el de A: %', r; end if;
end $$;
rollback;
-- @test tipos de documento: los catálogos de un origen, sin configurar su flujo, alcanzan para sus propios y no para los de otro origen
begin;
select pg_temp.td_preparar();
do $$
declare lia uuid := '00000000-0000-4000-8000-000000007d0e'; fa uuid := pg_temp.td_flujo('prueba_td_a'); fb uuid := pg_temp.td_flujo('prueba_td_b');
        a uuid := '00000000-0000-4000-8000-000000007d02'; b uuid := gen_random_uuid(); r text;
begin
  perform pg_temp.td_persona(lia, array['logistica.catalogos.gestionar@' || (select id from public.origenes where clave = 'prueba_td_b')]);
  r := pg_temp.td_codigo(lia, format('select public.tipo_documento_crear(%L, %L, %L)', b, fb, '{"nombre":"De B por Lía"}'));
  if r <> 'sin error' then raise exception 'Lía no creó uno del flujo de B: %', r; end if;
  r := pg_temp.td_codigo(lia, format('select public.tipo_documento_guardar(%L, %L, %L)', b, pg_temp.td_version(b), '{"nombre":"De B, otro"}'));
  if r <> 'sin error' then raise exception 'Lía no guardó el de B: %', r; end if;
  r := pg_temp.td_codigo(lia, format('select public.tipo_documento_mover(%L, %L)', b, pg_temp.td_version(b)));
  if r <> 'sin error' then raise exception 'Lía no movió el de B: %', r; end if;
  r := pg_temp.td_codigo(lia, format('select public.tipo_documento_crear(gen_random_uuid(), %L, %L)', fa, '{"nombre":"De A por Lía"}'));
  if r <> '42501' then raise exception 'Lía creó uno del flujo de A: %', r; end if;
  r := pg_temp.td_codigo(lia, format('select public.tipo_documento_guardar(%L, %L, %L)', a, pg_temp.td_version(a), '{"nombre":"Por Lía"}'));
  if r <> '42501' then raise exception 'Lía guardó el de A: %', r; end if;
  r := pg_temp.td_mensaje(lia, format('select public.tipo_documento_crear(gen_random_uuid(), null, %L)', '{"nombre":"Global de Lía"}'));
  if r !~ '^42501: No puedes cambiar «Global de Lía»: lo usaría .+, donde no puedes configurar la logística\.$' then
    raise exception 'Lía creó un compartido que usarían orígenes donde no gestiona: %', r;
  end if;
  r := pg_temp.td_codigo(lia, format('select public.tipo_documento_eliminar(%L, %L)', b, pg_temp.td_version(b)));
  if r <> 'sin error' then raise exception 'Lía no eliminó el de B: %', r; end if;
end $$;
rollback;

-- @test tipos de documento: un compartido pide los catálogos en cada origen que lo usa; el que lo tapa con un propio activo no cuenta
begin;
select pg_temp.td_preparar();
do $$
declare cata uuid := '00000000-0000-4000-8000-000000007d0c'; flor uuid := '00000000-0000-4000-8000-000000007d0f';
        lia uuid := '00000000-0000-4000-8000-000000007d0e'; fa uuid := pg_temp.td_flujo('prueba_td_a'); fb uuid := pg_temp.td_flujo('prueba_td_b');
        g uuid := '00000000-0000-4000-8000-000000007d01'; tb uuid := gen_random_uuid(); v_fase uuid := (select id from public.fases where nombre = 'TD fase');
        c text[]; r text;
begin
  -- Lía gestiona los catálogos en todos los orígenes menos B.
  select array_agg('logistica.catalogos.gestionar@' || o.id) into c from public.origenes o where o.clave <> 'prueba_td_b';
  perform pg_temp.td_persona(lia, c);
  r := pg_temp.td_mensaje(lia, format('select public.tipo_documento_guardar(%L, %L, %L)', g, pg_temp.td_version(g), '{"formatos":["application/pdf"]}'));
  if r <> '42501: No puedes cambiar «TD global»: lo usa Prueba td B, donde no puedes configurar la logística.' then
    raise exception 'Lía cambió un compartido que usa B: %', r;
  end if;
  r := pg_temp.td_mensaje(lia, format('select public.tipo_documento_crear(gen_random_uuid(), null, %L)', '{"nombre":"TD nuevo"}'));
  if r <> '42501: No puedes cambiar «TD nuevo»: lo usaría Prueba td B, donde no puedes configurar la logística.' then
    raise exception 'Lía creó un compartido que usaría B: %', r;
  end if;
  -- B los tapa con propios de la misma clave: ya no los usa. Un requisito que pedía el compartido lo sigue pidiendo.
  insert into public.fases_requisitos (fase_id, tipo, tipo_documento_id) values (v_fase, 'documento', g);
  perform pg_temp.td_json(cata, format('select public.tipo_documento_crear(%L, %L, %L)', tb, fb, '{"nombre":"td  GLÓBAL"}'));
  perform pg_temp.td_json(cata, format('select public.tipo_documento_crear(gen_random_uuid(), %L, %L)', fb, '{"nombre":"TD Nuevo "}'));
  perform pg_temp.td_json(flor, format('select public.tipo_documento_crear(gen_random_uuid(), %L, %L)', fa, '{"nombre":"TD Global"}'));
  if (select tipo_documento_id from public.fases_requisitos where fase_id = v_fase) <> g then raise exception 'tapar reescribió el requisito'; end if;
  r := pg_temp.td_codigo(lia, format('select public.tipo_documento_guardar(%L, %L, %L)', g, pg_temp.td_version(g), '{"formatos":["application/pdf"]}'));
  if r <> 'sin error' then raise exception 'con B tapándolo, Lía no cambió el compartido: %', r; end if;
  r := pg_temp.td_codigo(lia, format('select public.tipo_documento_crear(gen_random_uuid(), null, %L)', '{"nombre":"td nuevo"}'));
  if r <> 'sin error' then raise exception 'con B tapándolo, Lía no creó el compartido: %', r; end if;
  -- Renombrarlo lo devuelve a B, que ya no lo tapa con el nombre nuevo.
  r := pg_temp.td_mensaje(lia, format('select public.tipo_documento_guardar(%L, %L, %L)', g, pg_temp.td_version(g), '{"nombre":"TD otro"}'));
  if r <> '42501: No puedes cambiar «TD global»: lo usa Prueba td B, donde no puedes configurar la logística.' then
    raise exception 'Lía renombró un compartido que B pasaría a usar: %', r;
  end if;
  -- Un propio inactivo no tapa.
  perform pg_temp.td_json(cata, format('select public.tipo_documento_guardar(%L, %L, %L)', tb, pg_temp.td_version(tb), '{"activo":false}'));
  r := pg_temp.td_codigo(lia, format('select public.tipo_documento_eliminar(%L, %L)', g, pg_temp.td_version(g)));
  if r <> '42501' then raise exception 'con el propio de B inactivo, Lía eliminó el compartido: %', r; end if;
  r := pg_temp.td_codigo(lia, format('select public.tipo_documento_mover(%L, %L)', g, pg_temp.td_version(g)));
  if r <> '42501' then raise exception 'con el propio de B inactivo, Lía movió el compartido: %', r; end if;
end $$;
rollback;

-- @test tipos de documento: el nombre repetido dice en qué grupo está (el origen, los compartidos o repuestos)
begin;
select pg_temp.td_preparar();
do $$
declare flor uuid := '00000000-0000-4000-8000-000000007d0f'; cata uuid := '00000000-0000-4000-8000-000000007d0c'; fa uuid := pg_temp.td_flujo('prueba_td_a');
        r text;
begin
  r := pg_temp.td_mensaje(flor, format('select public.tipo_documento_crear(gen_random_uuid(), %L, %L)', fa, '{"nombre":"  td DE a"}'));
  if r <> '23505: Ya hay un tipo de documento «TD de A» en Prueba td A.' then raise exception 'el repetido del origen dijo %', r; end if;
  r := pg_temp.td_mensaje(cata, format('select public.tipo_documento_crear(gen_random_uuid(), null, %L)', '{"nombre":"TD GLÓBAL"}'));
  if r <> '23505: Ya hay un tipo de documento «TD global» compartido con todos los orígenes.' then raise exception 'el repetido compartido dijo %', r; end if;
  r := public._tipo_documento_repetido('Factura', (select id from public.flujos where ambito = 'repuestos' and origen_repuestos_id is null));
  if r <> 'Ya hay un tipo de documento «Factura» en el flujo de repuestos sin vehículo.' then raise exception 'el repetido de repuestos dijo %', r; end if;
  r := public._tipo_documento_repetido('Factura', (select f.id from public.flujos f join public.origenes o on o.id = f.origen_repuestos_id order by o.creado_en desc, o.id limit 1));
  if r <> 'Ya hay un tipo de documento «Factura» en los repuestos de ' || (select o.nombre from public.origenes o order by o.creado_en desc, o.id limit 1) || '.' then
    raise exception 'el repetido de los repuestos de un origen dijo %', r;
  end if;
end $$;
rollback;

-- @test tipos de documento: con otra versión guardar da PT409 y no cambia nada; sin diferencia no escribe
begin;
select pg_temp.td_preparar();
do $$
declare cata uuid := '00000000-0000-4000-8000-000000007d0c'; g uuid := '00000000-0000-4000-8000-000000007d01';
        v1 timestamptz := pg_temp.td_version(g); v2 timestamptz; j jsonb;
begin
  j := pg_temp.td_json(cata, format('select public.tipo_documento_guardar(%L, %L, %L)', g, v1, '{"nombre":"Segunda"}'));
  v2 := (j ->> 'actualizado_en')::timestamptz;
  if v2 <= v1 or v2 <> pg_temp.td_version(g) then raise exception 'la versión no se movió: % → %', v1, v2; end if;
  if pg_temp.td_codigo(cata, format('select public.tipo_documento_guardar(%L, %L, %L)', g, v1, '{"nombre":"Tercera"}')) <> 'PT409' then
    raise exception 'guardar con la versión vieja no dio PT409';
  end if;
  if (select nombre from public.tipos_documento where id = g) <> 'Segunda' then raise exception 'el PT409 cambió el nombre'; end if;
  j := pg_temp.td_json(cata, format('select public.tipo_documento_guardar(%L, %L, %L)', g, v1, '{"nombre":"Segunda"}'));
  if not (j ->> 'sin_cambios')::boolean or pg_temp.td_version(g) <> v2 then raise exception 'sin diferencia escribió'; end if;
  if pg_temp.td_codigo(cata, format('select public.tipo_documento_guardar(%L, null, %L)', g, '{"nombre":"Segunda"}')) = 'sin error' then
    raise exception 'guardar sin versión pasó';
  end if;
end $$;
rollback;

-- @test tipos de documento: achicar los formatos que pide un requisito falla; los que no pide, o un requisito sin formatos, no
begin;
select pg_temp.td_preparar();
do $$
declare flor uuid := '00000000-0000-4000-8000-000000007d0f'; a uuid := '00000000-0000-4000-8000-000000007d02';
        v_fase uuid := (select id from public.fases where nombre = 'TD fase'); r text;
begin
  insert into public.fases_requisitos (fase_id, tipo, tipo_documento_id, formatos) values (v_fase, 'documento', a, array['application/pdf']);
  insert into public.fases_requisitos (fase_id, tipo, tipo_documento_id) values (v_fase, 'documento', a);
  r := pg_temp.td_codigo(flor, format('select public.tipo_documento_guardar(%L, %L, %L)', a, pg_temp.td_version(a), '{"formatos":["image/jpeg"]}'));
  if r <> '22023/formatos' then raise exception 'quitar un formato que pide un requisito dio %', r; end if;
  if (select formatos from public.tipos_documento where id = a) <> public._tipos_documento_formatos() then
    raise exception 'el rechazo cambió los formatos';
  end if;
  r := pg_temp.td_codigo(flor, format('select public.tipo_documento_guardar(%L, %L, %L)', a, pg_temp.td_version(a),
    '{"formatos":["application/pdf","image/png"]}'));
  if r <> 'sin error' then raise exception 'quitar formatos que nadie pide dio %', r; end if;
  if (select formatos from public.tipos_documento where id = a) <> array['application/pdf', 'image/png'] then
    raise exception 'no quedaron los formatos nuevos';
  end if;
end $$;
rollback;

-- @test tipos de documento: eliminar y contar el uso piden el permiso del grupo
begin;
select pg_temp.td_preparar();
do $$
declare flor uuid := '00000000-0000-4000-8000-000000007d0f'; cata uuid := '00000000-0000-4000-8000-000000007d0c';
        ana uuid := '00000000-0000-4000-8000-000000007d0a'; fa uuid := pg_temp.td_flujo('prueba_td_a');
        g uuid := '00000000-0000-4000-8000-000000007d01'; a uuid := '00000000-0000-4000-8000-000000007d02'; r text;
begin
  r := pg_temp.td_codigo(flor, format('select public.tipo_documento_eliminar(%L, %L)', g, pg_temp.td_version(g)));
  if r <> '42501' then raise exception 'Flor eliminó el global: %', r; end if;
  r := pg_temp.td_codigo(flor, 'select * from public.tipos_documento_con_uso(null)');
  if r <> '42501' then raise exception 'Flor contó el uso de los globales: %', r; end if;
  r := pg_temp.td_codigo(ana, format('select * from public.tipos_documento_con_uso(%L)', fa));
  if r <> '42501' then raise exception 'Ana contó el uso de los de A: %', r; end if;
  r := pg_temp.td_codigo(cata, format('select * from public.tipos_documento_con_uso(%L)', fa));
  if r <> 'sin error' then raise exception 'Cata, con los catálogos de A, no contó el uso de los de A: %', r; end if;
  r := pg_temp.td_codigo(ana, format('select public.tipo_documento_eliminar(%L, %L)', a, pg_temp.td_version(a)));
  if r <> '42501' then raise exception 'Ana eliminó el de A: %', r; end if;
  r := pg_temp.td_codigo(cata, 'select * from public.tipos_documento_con_uso(null)');
  if r <> 'sin error' then raise exception 'Cata no contó el uso de los globales: %', r; end if;
  r := pg_temp.td_codigo(flor, format('select * from public.tipos_documento_con_uso(%L)', fa));
  if r <> 'sin error' then raise exception 'Flor no contó el uso de los de A: %', r; end if;
  r := pg_temp.td_codigo(cata, format('select public.tipo_documento_eliminar(%L, %L)', g, pg_temp.td_version(g)));
  if r <> 'sin error' then raise exception 'Cata no eliminó el global: %', r; end if;
  r := pg_temp.td_codigo(flor, format('select public.tipo_documento_eliminar(%L, %L)', a, pg_temp.td_version(a)));
  if r <> 'sin error' then raise exception 'Flor no eliminó el de A: %', r; end if;
end $$;
rollback;

-- @test tipos de documento: sin uso se borra; con un requisito o un documento (aunque esté en la papelera) se desactiva; con otra versión, PT409
begin;
select pg_temp.td_preparar();
do $$
declare flor uuid := '00000000-0000-4000-8000-000000007d0f'; fa uuid := pg_temp.td_flujo('prueba_td_a');
        a uuid := '00000000-0000-4000-8000-000000007d02'; v_fase uuid := (select id from public.fases where nombre = 'TD fase');
        b uuid; c uuid; v uuid; j jsonb; u record;
begin
  insert into public.tipos_documento (flujo_id, nombre) values (fa, 'TD con requisito') returning id into b;
  insert into public.tipos_documento (flujo_id, nombre) values (fa, 'TD con documento') returning id into c;
  insert into public.fases_requisitos (fase_id, tipo, tipo_documento_id) values (v_fase, 'documento', b);
  insert into public.vehiculos (origen_id, titulo, marca) select origen_id, 'TD vehículo', 'toyota' from public.flujos where id = fa returning id into v;
  insert into public.documentos (vehiculo_id, tipo_documento_id, eliminado_en) values (v, c, now());
  if pg_temp.td_codigo(flor, format('select public.tipo_documento_eliminar(%L, %L)', a, '2000-01-01')) <> 'PT409'
     or not exists (select 1 from public.tipos_documento where id = a) then
    raise exception 'eliminar con otra versión no dio PT409 o borró';
  end if;
  perform pg_temp.td_como(flor);
  select * into u from public.tipos_documento_con_uso(fa) x where x.tipo_id = b;
  if u.requisitos <> 1 or u.documentos <> 0 then raise exception 'con_uso del de requisito dio % %', u.requisitos, u.documentos; end if;
  select * into u from public.tipos_documento_con_uso(fa) x where x.tipo_id = c;
  if u.requisitos <> 0 or u.documentos <> 1 then raise exception 'con_uso del de documento dio % %', u.requisitos, u.documentos; end if;
  j := pg_temp.td_json(flor, format('select public.tipo_documento_eliminar(%L, %L)', a, pg_temp.td_version(a)));
  if j ->> 'accion' <> 'eliminado' or exists (select 1 from public.tipos_documento where id = a) then
    raise exception 'sin uso no se borró: %', j ->> 'accion';
  end if;
  j := pg_temp.td_json(flor, format('select public.tipo_documento_eliminar(%L, %L)', b, pg_temp.td_version(b)));
  if j ->> 'accion' <> 'desactivado' or (j ->> 'requisitos')::int <> 1 or (select activo from public.tipos_documento where id = b)
     or not exists (select 1 from public.fases_requisitos where tipo_documento_id = b) then
    raise exception 'con un requisito no se desactivó: %', j;
  end if;
  j := pg_temp.td_json(flor, format('select public.tipo_documento_eliminar(%L, %L)', c, pg_temp.td_version(c)));
  if j ->> 'accion' <> 'desactivado' or (j ->> 'documentos')::int <> 1 or (select activo from public.tipos_documento where id = c) then
    raise exception 'con un documento en la papelera no se desactivó: %', j;
  end if;
  if (j ->> 'actualizado_en')::timestamptz <> pg_temp.td_version(c) then raise exception 'desactivar no devolvió la versión nueva'; end if;
end $$;
rollback;

-- @test tipos de documento: la escritura directa da 42501 a quien sí puede por RPC, y los dos siguen leyendo
begin;
select pg_temp.td_preparar();
do $$
declare flor uuid := '00000000-0000-4000-8000-000000007d0f'; cata uuid := '00000000-0000-4000-8000-000000007d0c';
        fa uuid := pg_temp.td_flujo('prueba_td_a'); g uuid := '00000000-0000-4000-8000-000000007d01';
        a uuid := '00000000-0000-4000-8000-000000007d02'; v_sql text; v_n int; p uuid;
begin
  foreach v_sql in array array[
    format('insert into public.tipos_documento (flujo_id, nombre) values (null, %L)', 'Directo'),
    format('update public.tipos_documento set nombre = %L where id = %L', 'Directo', g),
    format('delete from public.tipos_documento where id = %L', g)
  ] loop
    if pg_temp.td_codigo(cata, v_sql) <> '42501' then raise exception 'Cata escribió directo: %', v_sql; end if;
  end loop;
  foreach v_sql in array array[
    format('insert into public.tipos_documento (flujo_id, nombre) values (%L, %L)', fa, 'Directo'),
    format('update public.tipos_documento set nombre = %L where id = %L', 'Directo', a),
    format('delete from public.tipos_documento where id = %L', a)
  ] loop
    if pg_temp.td_codigo(flor, v_sql) <> '42501' then raise exception 'Flor escribió directo: %', v_sql; end if;
  end loop;
  foreach p in array array[flor, cata] loop
    perform pg_temp.td_como(p);
    set local role authenticated;
    select count(*) into v_n from (select 1 from public.tipos_documento where id in (g, a) limit 3) q;
    reset role;
    if v_n <> 2 then raise exception '% lee % de los dos tipos', p, v_n; end if;
  end loop;
  if (select nombre from public.tipos_documento where id = g) <> 'TD global' then raise exception 'la escritura directa cambió algo'; end if;
end $$;
rollback;
