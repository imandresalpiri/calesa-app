-- El campo que abre activo en «Nuevo lead»: `alta_de_lead_guardar()` con `leads.configurar` (el teléfono principal, el nombre o un campo
-- activo; 22023 con hint `campo`), su versión propia con quién y cuándo en el PT409, la lectura en `ajustes_leads_leer()` y lo que el alta
-- recibe en `lead_alta_contexto()` (el de la empresa, el propio, el icono de cada origen y los teléfonos extra). No depende de otro
-- archivo (`SOLO=areas/plantillas/alta-de-lead.sql`); cada bloque arma su terreno y lo revierte.

-- Ayudantes (prefijo adl_). La primera cuenta nace dueña: se crea primero la dueña (adl_duena) y las demás con un rol de a una concesión.
create or replace function pg_temp.adl_persona(p_nombre text, p_conc text[]) returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid(); v_rol uuid; c text;
begin
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  update public.perfiles set nombre = p_nombre, invitacion_aceptada_en = now() where id = v_id;
  delete from public.usuarios_roles where usuario_id = v_id;
  insert into public.roles (clave, nombre) values ('adl_' || substr(v_id::text, 1, 8), 'ADL ' || substr(v_id::text, 1, 8)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (v_id, v_rol, true);
  foreach c in array p_conc loop
    insert into public.roles_permisos (rol_id, permiso_clave, alcance) values (v_rol, split_part(c, ':', 1), split_part(c, ':', 2)::public.alcance_permiso);
  end loop;
  return v_id;
end $f$;

create or replace function pg_temp.adl_duena() returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid();
begin
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  return v_id;
end $f$;

-- Un SQL como esa persona: su jsonb, o {error, mensaje, hint} si falla.
create or replace function pg_temp.adl_corre(p_quien uuid, p_sql text) returns jsonb language plpgsql as $f$
declare v jsonb; v_e text; v_m text; v_h text;
begin
  perform set_config('request.jwt.claim.sub', p_quien::text, true);
  perform set_config('request.jwt.claim.role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', p_quien, 'role', 'authenticated')::text, true);
  set local role authenticated;
  begin
    execute p_sql into v;
  exception when others then
    get stacked diagnostics v_m = message_text, v_h = pg_exception_hint;
    v_e := sqlstate;
    reset role;
    return jsonb_build_object('error', v_e, 'mensaje', v_m, 'hint', v_h);
  end;
  reset role;
  return v;
end $f$;

create or replace function pg_temp.adl_version() returns timestamptz language sql as $f$
  select alta_actualizado_en from public.ajustes_leads where id = 1
$f$;

-- Guardar como esa persona con una versión dada: la versión nueva como jsonb, o el error.
create or replace function pg_temp.adl_guardar(p_quien uuid, p_campo text, p_version timestamptz) returns jsonb language sql as $f$
  select pg_temp.adl_corre(p_quien, format('select to_jsonb(public.alta_de_lead_guardar(%L, %L::timestamptz))', p_campo, p_version))
$f$;

-- Una persona nueva con `leads.configurar` y otra sin él (sólo gestiona los campos).
create or replace function pg_temp.adl_gala() returns uuid language sql as $f$
  select pg_temp.adl_persona('Gala Prueba', array['leads.configurar:todos'])
$f$;
create or replace function pg_temp.adl_cora() returns uuid language sql as $f$
  select pg_temp.adl_persona('Cora Prueba', array['leads.campos.gestionar:todos'])
$f$;

-- @test alta de lead: catálogo (definer, search_path vacío, ni anon ni PUBLIC, authenticated sí, una firma, en el aplicado_en del permiso)
do $$
declare r record; v_fallas text := '';
begin
  for r in select p.oid, p.prosecdef, p.proconfig, p.proacl from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname = 'alta_de_lead_guardar' loop
    if not r.prosecdef then v_fallas := v_fallas || E'\n  no es definer'; end if;
    if not ('search_path=""' = any (coalesce(r.proconfig, '{}'))) then v_fallas := v_fallas || E'\n  sin search_path vacío'; end if;
    if has_function_privilege('anon', r.oid, 'execute') then v_fallas := v_fallas || E'\n  anon la ejecuta'; end if;
    if exists (select 1 from aclexplode(coalesce(r.proacl, acldefault('f', 10))) a where a.grantee = 0 and a.privilege_type = 'EXECUTE') then
      v_fallas := v_fallas || E'\n  PUBLIC la ejecuta';
    end if;
    if not has_function_privilege('authenticated', r.oid, 'execute') then v_fallas := v_fallas || E'\n  authenticated no la llama'; end if;
  end loop;
  if (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname = 'public' and p.proname = 'alta_de_lead_guardar') <> 1 then
    v_fallas := v_fallas || E'\n  una firma de más o de menos';
  end if;
  if not exists (select 1 from public.permisos where clave = 'leads.configurar' and aplicado_en like '%alta_de_lead_guardar%') then
    v_fallas := v_fallas || E'\n  leads.configurar no la nombra en aplicado_en';
  end if;
  if v_fallas <> '' then raise exception 'alta_de_lead_guardar tiene un hueco:%', v_fallas; end if;
end $$;

-- @test alta de lead: de fábrica abre en el teléfono principal
do $$
begin
  if (select alta_campo_activo from public.ajustes_leads where id = 1) is distinct from 'telefono_principal' then
    raise exception 'de fábrica: %', (select alta_campo_activo from public.ajustes_leads where id = 1);
  end if;
end $$;

-- @test alta de lead: sin leads.configurar, 42501 (también con una versión vieja), y no cambia nada
begin;
select pg_temp.adl_duena();
do $$
declare cora uuid := pg_temp.adl_cora(); v timestamptz := pg_temp.adl_version(); r jsonb;
begin
  r := pg_temp.adl_guardar(cora, 'nombre', v);
  if r ->> 'error' is distinct from '42501' then raise exception 'sin permiso, con la versión vigente: %', r; end if;
  r := pg_temp.adl_guardar(cora, 'nombre', v - interval '1 day');
  if r ->> 'error' is distinct from '42501' then raise exception 'sin permiso, con una versión vieja: %', r; end if;
  if (select alta_campo_activo from public.ajustes_leads where id = 1) <> 'telefono_principal' or pg_temp.adl_version() <> v then
    raise exception 'sin permiso cambió algo';
  end if;
end $$;
rollback;

-- @test alta de lead: sólo el teléfono, el nombre o un campo activo (22023 con hint campo para uno desconocido, apagado o nulo)
begin;
select pg_temp.adl_duena();
do $$
declare gala uuid := pg_temp.adl_gala(); r jsonb; v_campo text;
begin
  r := pg_temp.adl_guardar(gala, 'no_existe_adl', pg_temp.adl_version());
  if r ->> 'error' is distinct from '22023' or r ->> 'hint' is distinct from 'campo'
     or r ->> 'mensaje' <> 'Ese campo ya no está en el alta: recarga para ver los de ahora.' then
    raise exception 'desconocido: %', r;
  end if;
  r := pg_temp.adl_guardar(gala, null, pg_temp.adl_version());
  if r ->> 'error' is distinct from '22023' or r ->> 'hint' is distinct from 'campo' then raise exception 'nulo: %', r; end if;
  -- Los de la clasificación no abren activos: no son campos que se tipean.
  r := pg_temp.adl_guardar(gala, 'origen_lead_id', pg_temp.adl_version());
  if r ->> 'error' is distinct from '22023' or r ->> 'hint' is distinct from 'campo' then raise exception 'el origen: %', r; end if;
  r := pg_temp.adl_guardar(gala, 'nombre', pg_temp.adl_version());
  if r ->> 'error' is not null then raise exception 'el nombre: %', r; end if;
  if (select alta_campo_activo from public.ajustes_leads where id = 1) <> 'nombre' then raise exception 'no guardó el nombre'; end if;
  -- Un campo activo se acepta; apagado, ya no.
  select c.clave into v_campo from public.leads_campos c where c.activo order by c.orden, c.clave limit 1;
  if v_campo is null then raise exception 'la semilla no tiene un campo activo'; end if;
  r := pg_temp.adl_guardar(gala, v_campo, pg_temp.adl_version());
  if r ->> 'error' is not null then raise exception 'un campo activo: %', r; end if;
  if (select alta_campo_activo from public.ajustes_leads where id = 1) <> v_campo then raise exception 'no guardó el campo'; end if;
  update public.leads_campos set activo = false where clave = v_campo;
  r := pg_temp.adl_guardar(gala, v_campo, pg_temp.adl_version());
  if r ->> 'error' is distinct from '22023' or r ->> 'hint' is distinct from 'campo' then raise exception 'un campo apagado: %', r; end if;
  r := pg_temp.adl_guardar(gala, 'telefono_principal', pg_temp.adl_version());
  if r ->> 'error' is not null then raise exception 'el teléfono: %', r; end if;
end $$;
rollback;

-- @test alta de lead: nadie lo escribe directo (sin grant de update; y el check de la forma frena una clave mal escrita)
begin;
select pg_temp.adl_duena();
do $$
declare gala uuid := pg_temp.adl_gala(); r jsonb; v_codigo text := 'sin error';
begin
  r := pg_temp.adl_corre(gala, $q$update public.ajustes_leads set alta_campo_activo = 'nombre' where id = 1 returning to_jsonb(id)$q$);
  if r ->> 'error' is distinct from '42501' then raise exception 'update directo: %', r; end if;
  begin
    update public.ajustes_leads set alta_campo_activo = 'X Y' where id = 1;
  exception when others then v_codigo := sqlstate;
  end;
  if v_codigo <> '23514' then raise exception 'una clave mal escrita dio %', v_codigo; end if;
end $$;
rollback;

-- @test alta de lead: la versión (vieja = PT409 con quién y cuándo; otra ventana; nula; sin cambios no la mueve; guardar la mueve)
begin;
select pg_temp.adl_duena();
do $$
declare
  gala uuid := pg_temp.adl_gala(); rosa uuid := pg_temp.adl_gala(); v timestamptz := pg_temp.adl_version(); v2 timestamptz; r jsonb;
  antes record;
begin
  select embudo_actualizado_en, portal_actualizado_en, telefonos_actualizado_en, datos_principales_actualizado_en into antes
    from public.ajustes_leads where id = 1;
  update public.perfiles set nombre = 'Rosa Prueba' where id = rosa;
  -- Sin versión: el mensaje de siempre (P0001).
  r := pg_temp.adl_guardar(gala, 'nombre', null);
  if r ->> 'error' is distinct from 'P0001' then raise exception 'versión nula: %', r; end if;
  -- Gala guarda: la versión avanza y queda a su nombre.
  r := pg_temp.adl_guardar(gala, 'nombre', v);
  v2 := (r #>> '{}')::timestamptz;
  if v2 is null or v2 <= v then raise exception 'la versión no avanzó: %', r; end if;
  if (select alta_actualizado_por from public.ajustes_leads where id = 1) is distinct from gala then raise exception 'no quedó a nombre de Gala'; end if;
  -- Lo mismo otra vez: la misma versión.
  r := pg_temp.adl_guardar(gala, 'nombre', v2);
  if (r #>> '{}')::timestamptz is distinct from v2 then raise exception 'sin cambios movió la versión: %', r; end if;
  -- Rosa con la versión vieja: PT409 que nombra a Gala.
  r := pg_temp.adl_guardar(rosa, 'telefono_principal', v);
  if r ->> 'error' is distinct from 'PT409' or position('Gala Prueba cambió el campo que abre activo en «Nuevo lead»' in r ->> 'mensaje') <> 1 then
    raise exception 'versión vieja de otra persona: %', r;
  end if;
  -- Gala con la versión vieja (otra ventana): «Cambiaste…».
  r := pg_temp.adl_guardar(gala, 'telefono_principal', v2 - interval '1 microsecond');
  if r ->> 'error' is distinct from 'PT409' or position('Cambiaste el campo que abre activo en «Nuevo lead»' in r ->> 'mensaje') <> 1 then
    raise exception 'versión vieja propia: %', r;
  end if;
  -- Las otras cuatro versiones no se tocan.
  if (select embudo_actualizado_en is distinct from antes.embudo_actualizado_en
             or portal_actualizado_en is distinct from antes.portal_actualizado_en
             or telefonos_actualizado_en is distinct from antes.telefonos_actualizado_en
             or datos_principales_actualizado_en is distinct from antes.datos_principales_actualizado_en
        from public.ajustes_leads where id = 1) then
    raise exception 'movió otra versión';
  end if;
end $$;
rollback;

-- @test alta de lead: ajustes_leads_leer trae el alta con sus claves exactas
begin;
select pg_temp.adl_duena();
do $$
declare ana uuid := pg_temp.adl_persona('Ana Prueba', array['leads.ver:propios', 'leads.crear:todos']); j jsonb;
begin
  j := pg_temp.adl_corre(ana, 'select public.ajustes_leads_leer()');
  if (select array_agg(k order by k) from jsonb_object_keys(j -> 'alta') k) <> array['actualizado_en', 'campo_activo']
     or jsonb_path_query_first(j, '$.alta.campo_activo') <> '"telefono_principal"'::jsonb
     or (j #>> '{alta,actualizado_en}')::timestamptz <> pg_temp.adl_version() then
    raise exception 'ajustes_leads_leer: %', j;
  end if;
end $$;
rollback;

-- @test alta de lead: lead_alta_contexto trae el campo activo (empresa y propio), el icono de cada origen y los teléfonos extra
begin;
select pg_temp.adl_duena();
do $$
declare
  ana uuid := pg_temp.adl_persona('Ana Prueba', array['leads.ver:propios', 'leads.crear:todos', 'leads.telefonos_extra.editar:propios']);
  teo uuid := pg_temp.adl_persona('Teo Prueba', array['leads.ver:propios', 'leads.crear:todos']);
  j jsonb;
begin
  update public.ajustes_leads set alta_campo_activo = 'nombre', telefonos_extra_maximo = 3 where id = 1;
  j := pg_temp.adl_corre(ana, 'select public.lead_alta_contexto()');
  if (select array_agg(k order by k) from jsonb_object_keys(j -> 'campo_activo') k) <> array['empresa', 'propio']
     or jsonb_path_query_first(j, '$.campo_activo.empresa') <> '"nombre"'::jsonb
     or jsonb_path_query_first(j, '$.campo_activo.propio') <> 'null'::jsonb then
    raise exception 'sin preferencia: %', j -> 'campo_activo';
  end if;
  if (select array_agg(k order by k) from jsonb_object_keys(j -> 'telefonos_extra') k) <> array['maximo', 'puede']
     or jsonb_path_query_first(j, '$.telefonos_extra.maximo') <> '3'::jsonb
     or jsonb_path_query_first(j, '$.telefonos_extra.puede') <> 'true'::jsonb then
    raise exception 'teléfonos extra de Ana: %', j -> 'telefonos_extra';
  end if;
  -- Cada origen trae su icono (la clave, aunque sea nula) y lo de siempre.
  if jsonb_array_length(j -> 'origenes') = 0
     or exists (select 1 from jsonb_array_elements(j -> 'origenes') o
                 where (select array_agg(k order by k) from jsonb_object_keys(o) k) <> array['icono', 'id', 'nombre']) then
    raise exception 'los orígenes: %', j -> 'origenes';
  end if;
  if not exists (select 1 from jsonb_array_elements(j -> 'origenes') o join public.origenes_lead ol on ol.id = (o ->> 'id')::uuid
                  where (o ->> 'icono') is not distinct from ol.icono) then
    raise exception 'el icono no es el del origen: %', j -> 'origenes';
  end if;
  -- Con su preferencia, el propio.
  insert into public.preferencias_usuario (usuario_id, clave, valor) values (ana, 'leads.alta.campo_activo', '"notas"');
  j := pg_temp.adl_corre(ana, 'select public.lead_alta_contexto()');
  if jsonb_path_query_first(j, '$.campo_activo.propio') <> '"notas"'::jsonb then raise exception 'con preferencia: %', j -> 'campo_activo'; end if;
  -- La de otra persona no se cuela, y sin el permiso de los extras no puede.
  j := pg_temp.adl_corre(teo, 'select public.lead_alta_contexto()');
  if jsonb_path_query_first(j, '$.campo_activo.propio') <> 'null'::jsonb
     or jsonb_path_query_first(j, '$.telefonos_extra.puede') <> 'false'::jsonb then
    raise exception 'Teo: %', j;
  end if;
end $$;
rollback;
