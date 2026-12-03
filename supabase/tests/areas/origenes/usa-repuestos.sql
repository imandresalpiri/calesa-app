-- «Usa repuestos» en un origen (`origen_usa_repuestos_guardar`, `origen_repuestos_abiertos`). No depende de otro archivo
-- (`SOLO=areas/origenes/usa-repuestos.sql`). Cada bloque abre su transacción y la revierte.
--
-- Qué asegura:
--   U1. Un origen nace apagado, con su flujo «Repuestos <nombre>» sin fases y sus siete reglas; renombrarlo renombra los dos flujos.
--   U2. Sólo con `origenes.gestionar` y la versión que se veía; `usa_repuestos` no se escribe directo; sin cambio, la misma versión.
--   U3. Apagar con abiertos pide los confirmados: con más, PT409 (hint abiertos) y no escribe. Los cerrados y los eliminados no cuentan; el conteo corta en 201.
--   U4. Un origen con proyectos de repuestos (también eliminados) no se elimina y lo dice; sin nada, se elimina con sus dos flujos.
--   U5. Las esperas entre sus dos flujos se van con él; la de otro flujo hacia una fase suya lo frena, con su motivo.

create or replace function pg_temp.our_persona(p_clave text) returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid(); v_rol uuid;
begin
  if not exists (select 1 from auth.users) then
    insert into auth.users (id, email, raw_app_meta_data) values (gen_random_uuid(), 'relleno-our@ejemplo.com', '{"invitado": true}');
  end if;
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  insert into public.roles (clave, nombre) values ('our_' || substr(v_id::text, 1, 8), 'our ' || substr(v_id::text, 1, 8)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (v_id, v_rol, true);
  insert into public.roles_permisos (rol_id, permiso_clave) values (v_rol, p_clave);
  return v_id;
end $f$;

create or replace function pg_temp.our_origen() returns uuid language plpgsql as $f$
declare s text := substr(replace(gen_random_uuid()::text, '-', ''), 1, 8); o uuid;
begin
  insert into public.origenes (clave, nombre, tipo) values ('our_' || s, 'our ' || s, 'manual') returning id into o;
  return o;
end $f$;

create or replace function pg_temp.our_version(p_origen uuid) returns timestamptz language sql as $f$
  select actualizado_en from public.origenes where id = p_origen;
$f$;

create or replace function pg_temp.our_corre(p_quien uuid, p_sql text) returns jsonb language plpgsql as $f$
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
  return coalesce(v, 'null'::jsonb);
end $f$;

create or replace function pg_temp.our_guardar(p_quien uuid, p_origen uuid, p_usa boolean, p_version timestamptz, p_vistos int default null) returns jsonb language sql as $f$
  select pg_temp.our_corre(p_quien, format('select to_jsonb(public.origen_usa_repuestos_guardar(%L, %L, %L, %L))', p_origen, p_usa, p_version, p_vistos));
$f$;

create or replace function pg_temp.our_es(p_que text, p_r jsonb, p_estado text, p_hint text default null) returns void language plpgsql as $f$
begin
  if p_r ->> 'error' is distinct from p_estado or p_r ->> 'hint' is distinct from p_hint then raise exception '%: debía dar % (hint %) y dio %', p_que, p_estado, p_hint, p_r; end if;
end $f$;

create or replace function pg_temp.our_ok(p_que text, p_r jsonb) returns jsonb language plpgsql as $f$
begin
  if jsonb_typeof(p_r) = 'object' and p_r ? 'error' then raise exception '%: debía pasar y dio %', p_que, p_r; end if;
  return p_r;
end $f$;

-- `p_n` proyectos de un vehículo cada uno, en el origen.
create or replace function pg_temp.our_proyectos(p_origen uuid, p_n int) returns void language sql as $f$
  with v as (insert into public.vehiculos (origen_id, titulo) select p_origen, 'our ' || g from generate_series(1, p_n) g returning id)
  insert into public.repuestos_proyectos (vehiculo_id) select id from v;
$f$;

-- @test usa repuestos: un origen nace apagado con su flujo de repuestos vacío y sus reglas; renombrarlo renombra los dos flujos (U1)
begin;
do $$
declare o uuid := pg_temp.our_origen(); f uuid; n text; yo uuid := pg_temp.our_persona('origenes.gestionar'); v public.origenes;
begin
  if (select usa_repuestos from public.origenes where id = o) then raise exception 'U1: un origen debía nacer apagado'; end if;
  select nombre into n from public.origenes where id = o;
  select id into f from public.flujos where origen_repuestos_id = o and ambito = 'repuestos' and origen_id is null and nombre = 'Repuestos ' || n;
  if f is null then raise exception 'U1: debía nacer el flujo «Repuestos %»', n; end if;
  if exists (select 1 from public.fases where flujo_id = f)
     or (select array_agg(regla order by regla) from public.flujos_reglas where flujo_id = f and activa)
        is distinct from array['alerta_demora', 'contenedor', 'esperas', 'gastos', 'logistica', 'pagos', 'transporte'] then
    raise exception 'U1: el flujo de repuestos debía nacer sin fases y con sus siete reglas';
  end if;
  select * into v from public.origenes where id = o;
  perform pg_temp.our_ok('U1 renombrar', pg_temp.our_corre(yo, format('select to_jsonb(public.origen_guardar(%L, %L, %L, %L, %L, %L, %L, %L))',
    o, v.actualizado_en, 'our nuevo nombre', v.sustantivo, v.genero, v.color, v.activo, v.apibara_plataformas)));
  if (select array_agg(nombre order by nombre) from public.flujos where origen_id = o or origen_repuestos_id = o)
     is distinct from array['Logística our nuevo nombre', 'Repuestos our nuevo nombre'] then
    raise exception 'U1: los dos flujos debían acompañar al nombre nuevo';
  end if;
end $$;
rollback;

-- @test usa repuestos: pide origenes.gestionar y la versión; no se escribe directo y sin cambio devuelve la misma versión (U2)
begin;
do $$
declare
  o uuid := pg_temp.our_origen(); v timestamptz := pg_temp.our_version(o); yo uuid := pg_temp.our_persona('origenes.gestionar'); c text; r jsonb;
begin
  foreach c in array array['flujos.configurar', 'repuestos.configurar', 'repuestos.editar'] loop
    perform pg_temp.our_es('U2 con ' || c, pg_temp.our_guardar(pg_temp.our_persona(c), o, true, v), '42501');
  end loop;
  perform pg_temp.our_es('U2 contar sin la clave', pg_temp.our_corre(pg_temp.our_persona('repuestos.editar'), format('select to_jsonb(public.origen_repuestos_abiertos(%L))', o)), '42501');
  perform pg_temp.our_es('U2 directo', pg_temp.our_corre(yo, format('update public.origenes set usa_repuestos = true where id = %L returning to_jsonb(id)', o)), '42501');
  perform pg_temp.our_es('U2 versión vieja', pg_temp.our_guardar(yo, o, true, v - interval '1 second'), 'PT409');
  perform pg_temp.our_es('U2 nulo', pg_temp.our_guardar(yo, o, null, v), '22023', 'usa_repuestos');
  perform pg_temp.our_es('U2 inexistente', pg_temp.our_guardar(yo, gen_random_uuid(), true, v), 'PT409');
  if (select usa_repuestos from public.origenes where id = o) then raise exception 'U2: un rechazo escribió'; end if;
  r := pg_temp.our_ok('U2 encender', pg_temp.our_guardar(yo, o, true, v));
  if not (select usa_repuestos from public.origenes where id = o) or (r #>> '{}')::timestamptz is distinct from pg_temp.our_version(o) then
    raise exception 'U2: debía encender y devolver la versión del origen';
  end if;
  v := pg_temp.our_version(o);
  r := pg_temp.our_ok('U2 sin cambio', pg_temp.our_guardar(yo, o, true, v));
  if (r #>> '{}')::timestamptz is distinct from v or pg_temp.our_version(o) is distinct from v then raise exception 'U2: sin cambio la versión debía ser la misma'; end if;
end $$;
rollback;

-- @test usa repuestos: apagar con abiertos pide los confirmados; cerrados y eliminados no cuentan y el conteo corta en 201 (U3)
begin;
do $$
declare o uuid := pg_temp.our_origen(); yo uuid := pg_temp.our_persona('origenes.gestionar'); v timestamptz;
begin
  update public.origenes set usa_repuestos = true where id = o;
  perform pg_temp.our_proyectos(o, 4);
  update public.repuestos_proyectos set cerrado_en = now() where id = (select p.id from public.repuestos_proyectos p join public.vehiculos x on x.id = p.vehiculo_id where x.origen_id = o and x.titulo = 'our 1');
  update public.repuestos_proyectos set eliminado_en = now() where id = (select p.id from public.repuestos_proyectos p join public.vehiculos x on x.id = p.vehiculo_id where x.origen_id = o and x.titulo = 'our 2');
  v := pg_temp.our_version(o);
  if pg_temp.our_corre(yo, format('select to_jsonb(public.origen_repuestos_abiertos(%L))', o)) <> '2'::jsonb then raise exception 'U3: debía contar 2 abiertos'; end if;
  perform pg_temp.our_es('U3 sin confirmar', pg_temp.our_guardar(yo, o, false, v), 'PT409', 'abiertos');
  perform pg_temp.our_es('U3 con uno más', pg_temp.our_guardar(yo, o, false, v, 1), 'PT409', 'abiertos');
  if not (select usa_repuestos from public.origenes where id = o) then raise exception 'U3: un rechazo apagó'; end if;
  perform pg_temp.our_ok('U3 confirmado', pg_temp.our_guardar(yo, o, false, v, 2));
  if (select usa_repuestos from public.origenes where id = o) then raise exception 'U3: debía apagarse'; end if;
  perform pg_temp.our_proyectos(o, 205);
  if pg_temp.our_corre(yo, format('select to_jsonb(public.origen_repuestos_abiertos(%L))', o)) <> '201'::jsonb then raise exception 'U3: el conteo debía cortar en 201'; end if;
end $$;
rollback;

-- @test usa repuestos: un origen con proyectos de repuestos, también eliminados, no se elimina y lo dice; sin nada, se va con sus dos flujos (U4)
begin;
do $$
declare o uuid := pg_temp.our_origen(); otro uuid := pg_temp.our_origen(); yo uuid := pg_temp.our_persona('origenes.gestionar'); r jsonb;
begin
  insert into public.repuestos_proyectos (flujo_id, vehiculo_etiqueta, eliminado_en) select f.id, 'our purgado', now() from public.flujos f where f.origen_repuestos_id = o;
  r := pg_temp.our_corre(yo, format('select to_jsonb(1) from public.origen_eliminar(%L, %L)', o, pg_temp.our_version(o)));
  perform pg_temp.our_es('U4 con un proyecto', r, '23503');
  if r ->> 'mensaje' is distinct from format('«%s» tiene 1 proyecto de repuestos. Desactívalo en vez de eliminarlo.', (select nombre from public.origenes where id = o)) then
    raise exception 'U4: el motivo fue %', r ->> 'mensaje';
  end if;
  perform pg_temp.our_ok('U4 sin nada', pg_temp.our_corre(yo, format('select to_jsonb(1) from public.origen_eliminar(%L, %L)', otro, pg_temp.our_version(otro))));
  if exists (select 1 from public.flujos where origen_id = otro or origen_repuestos_id = otro) then raise exception 'U4: sus flujos debían irse con él'; end if;
end $$;
rollback;

-- @test usa repuestos: las esperas entre los dos flujos de un origen se van con él; la de otro flujo lo frena con su motivo (U5)
begin;
do $$
declare o uuid := pg_temp.our_origen(); otro uuid := pg_temp.our_origen(); yo uuid := pg_temp.our_persona('origenes.gestionar'); r jsonb; v_l uuid; v_r uuid; v_ajena uuid;
begin
  insert into public.fases (flujo_id, nombre, orden) select id, 'our L', 0 from public.flujos where origen_id = o returning id into v_l;
  insert into public.fases (flujo_id, nombre, orden) select id, 'our R', 0 from public.flujos where origen_repuestos_id = o returning id into v_r;
  insert into public.fases (flujo_id, nombre, orden) select id, 'our ajena', 0 from public.flujos where origen_repuestos_id = otro returning id into v_ajena;
  insert into public.fases_requisitos (fase_id, tipo, espera_ambito, espera_fase_id) values (v_l, 'espera', 'hijos', v_r), (v_r, 'espera', 'padre', v_l);
  -- Una espera guardada hacia otro origen: hoy no se crea, pero la copia de la migración las conserva.
  alter table public.fases_requisitos disable trigger trg_fase_requisito_validar;
  insert into public.fases_requisitos (fase_id, tipo, espera_ambito, espera_fase_id) values (v_ajena, 'espera', 'padre', v_l);
  alter table public.fases_requisitos enable trigger trg_fase_requisito_validar;
  r := pg_temp.our_corre(yo, format('select to_jsonb(1) from public.origen_eliminar(%L, %L)', o, pg_temp.our_version(o)));
  perform pg_temp.our_es('U5 con una espera ajena', r, '23503');
  if r ->> 'mensaje' is distinct from format('«%s» tiene 1 espera desde otro flujo. Desactívalo en vez de eliminarlo.', (select nombre from public.origenes where id = o)) then
    raise exception 'U5: el motivo fue %', r ->> 'mensaje';
  end if;
  delete from public.fases_requisitos where fase_id = v_ajena;
  perform pg_temp.our_ok('U5 con esperas entre sus flujos', pg_temp.our_corre(yo, format('select to_jsonb(1) from public.origen_eliminar(%L, %L)', o, pg_temp.our_version(o))));
  if exists (select 1 from public.fases where id in (v_l, v_r)) then raise exception 'U5: sus fases debían irse con él'; end if;
end $$;
rollback;
