-- Los datos principales de la ficha del lead: `datos_principales_guardar()` con `leads.configurar` (tope 4, sin repetir, fijos o campos
-- activos; 22023 con hint `claves`), su versión propia con quién y cuándo en el PT409, la lectura en `ajustes_leads_leer()` y en `lead_ficha()`
-- (con quién creó el lead). No depende de otro archivo (`SOLO=areas/plantillas/datos-principales.sql`); cada bloque arma su terreno y lo revierte.

-- Ayudantes (prefijo dpr_). La primera cuenta nace dueña: se crea primero la dueña (dpr_duena) y las demás con un rol de a una concesión.
create or replace function pg_temp.dpr_persona(p_nombre text, p_conc text[]) returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid(); v_rol uuid; c text;
begin
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  update public.perfiles set nombre = p_nombre, invitacion_aceptada_en = now() where id = v_id;
  delete from public.usuarios_roles where usuario_id = v_id;
  insert into public.roles (clave, nombre) values ('dpr_' || substr(v_id::text, 1, 8), 'DPR ' || substr(v_id::text, 1, 8)) returning id into v_rol;
  insert into public.usuarios_roles (usuario_id, rol_id, es_principal) values (v_id, v_rol, true);
  foreach c in array p_conc loop
    insert into public.roles_permisos (rol_id, permiso_clave, alcance) values (v_rol, split_part(c, ':', 1), split_part(c, ':', 2)::public.alcance_permiso);
  end loop;
  return v_id;
end $f$;

create or replace function pg_temp.dpr_duena() returns uuid language plpgsql as $f$
declare v_id uuid := gen_random_uuid();
begin
  insert into auth.users (id, email, raw_app_meta_data) values (v_id, v_id || '@ejemplo.com', '{"invitado": true}');
  return v_id;
end $f$;

-- Un SQL como esa persona: su jsonb, o {error, mensaje, hint} si falla.
create or replace function pg_temp.dpr_corre(p_quien uuid, p_sql text) returns jsonb language plpgsql as $f$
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

create or replace function pg_temp.dpr_version() returns timestamptz language sql as $f$
  select datos_principales_actualizado_en from public.ajustes_leads where id = 1
$f$;

-- Guardar como esa persona con una versión dada: la versión nueva como jsonb, o el error.
create or replace function pg_temp.dpr_guardar(p_quien uuid, p_claves text[], p_version timestamptz) returns jsonb language sql as $f$
  select pg_temp.dpr_corre(p_quien, format('select to_jsonb(public.datos_principales_guardar(%L::text[], %L::timestamptz))', p_claves, p_version))
$f$;

-- Una persona nueva con `leads.configurar` y otra sin él (sólo gestiona los campos).
create or replace function pg_temp.dpr_gala() returns uuid language sql as $f$
  select pg_temp.dpr_persona('Gala Prueba', array['leads.configurar:todos'])
$f$;
create or replace function pg_temp.dpr_cora() returns uuid language sql as $f$
  select pg_temp.dpr_persona('Cora Prueba', array['leads.campos.gestionar:todos'])
$f$;

-- @test datos principales: catálogo (definer, search_path vacío, ni anon ni PUBLIC, authenticated sí, una firma)
do $$
declare r record; v_fallas text := '';
begin
  for r in select p.oid, p.prosecdef, p.proconfig, p.proacl from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname = 'datos_principales_guardar' loop
    if not r.prosecdef then v_fallas := v_fallas || E'\n  no es definer'; end if;
    if not ('search_path=""' = any (coalesce(r.proconfig, '{}'))) then v_fallas := v_fallas || E'\n  sin search_path vacío'; end if;
    if has_function_privilege('anon', r.oid, 'execute') then v_fallas := v_fallas || E'\n  anon la ejecuta'; end if;
    if exists (select 1 from aclexplode(coalesce(r.proacl, acldefault('f', 10))) a where a.grantee = 0 and a.privilege_type = 'EXECUTE') then
      v_fallas := v_fallas || E'\n  PUBLIC la ejecuta';
    end if;
    if not has_function_privilege('authenticated', r.oid, 'execute') then v_fallas := v_fallas || E'\n  authenticated no la llama'; end if;
  end loop;
  if (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname = 'public' and p.proname = 'datos_principales_guardar') <> 1 then
    v_fallas := v_fallas || E'\n  una firma de más o de menos';
  end if;
  if v_fallas <> '' then raise exception 'datos_principales_guardar tiene un hueco:%', v_fallas; end if;
end $$;

-- @test datos principales: de fábrica, los cuatro que la ficha mostraba (tipo, origen, país y teléfono principal)
do $$
begin
  if (select datos_principales from public.ajustes_leads where id = 1) is distinct from array['tipo', 'origen', 'pais', 'telefono']::text[] then
    raise exception 'de fábrica: %', (select datos_principales from public.ajustes_leads where id = 1);
  end if;
end $$;

-- @test datos principales: sin leads.configurar, 42501 (también con una versión vieja), y no cambia nada
begin;
select pg_temp.dpr_duena();
do $$
declare cora uuid := pg_temp.dpr_cora(); v timestamptz := pg_temp.dpr_version(); r jsonb;
begin
  r := pg_temp.dpr_guardar(cora, array['tipo'], v);
  if r ->> 'error' is distinct from '42501' then raise exception 'sin permiso, con la versión vigente: %', r; end if;
  r := pg_temp.dpr_guardar(cora, array['tipo'], v - interval '1 day');
  if r ->> 'error' is distinct from '42501' then raise exception 'sin permiso, con una versión vieja: %', r; end if;
  if (select datos_principales from public.ajustes_leads where id = 1) <> array['tipo', 'origen', 'pais', 'telefono']::text[]
     or pg_temp.dpr_version() <> v then
    raise exception 'sin permiso cambió algo';
  end if;
end $$;
rollback;

-- @test datos principales: tope de 4, sin repetir ni nulos, sólo fijos o campos activos; vacía y un campo activo se aceptan
begin;
select pg_temp.dpr_duena();
do $$
declare gala uuid := pg_temp.dpr_gala(); r jsonb; v_campo text;
begin
  r := pg_temp.dpr_guardar(gala, array['tipo', 'origen', 'pais', 'telefono', 'edad'], pg_temp.dpr_version());
  if r ->> 'error' is distinct from '22023' or r ->> 'hint' is distinct from 'claves' or r ->> 'mensaje' <> 'Hasta 4 datos principales.' then
    raise exception 'cinco: %', r;
  end if;
  r := pg_temp.dpr_guardar(gala, array['tipo', 'tipo'], pg_temp.dpr_version());
  if r ->> 'error' is distinct from '22023' or r ->> 'hint' is distinct from 'claves' or r ->> 'mensaje' <> 'Cada dato va una sola vez.' then
    raise exception 'repetidas: %', r;
  end if;
  r := pg_temp.dpr_guardar(gala, array['tipo', null], pg_temp.dpr_version());
  if r ->> 'error' is distinct from '22023' or r ->> 'hint' is distinct from 'claves' then raise exception 'con un nulo: %', r; end if;
  r := pg_temp.dpr_guardar(gala, null, pg_temp.dpr_version());
  if r ->> 'error' is distinct from '22023' or r ->> 'hint' is distinct from 'claves' then raise exception 'nula: %', r; end if;
  r := pg_temp.dpr_guardar(gala, array[array['tipo'], array['pais']], pg_temp.dpr_version());
  if r ->> 'error' is distinct from '22023' or r ->> 'hint' is distinct from 'claves' then raise exception 'de dos dimensiones: %', r; end if;
  r := pg_temp.dpr_guardar(gala, array['no_existe_dpr'], pg_temp.dpr_version());
  if r ->> 'error' is distinct from '22023' or r ->> 'hint' is distinct from 'claves'
     or r ->> 'mensaje' <> 'Ese dato ya no está: recarga para ver los de ahora.' then
    raise exception 'desconocida: %', r;
  end if;
  -- Un campo activo se acepta; apagado, ya no.
  select c.clave into v_campo from public.leads_campos c where c.activo and c.clave not in ('pais', 'notas') order by c.orden, c.clave limit 1;
  if v_campo is null then raise exception 'la semilla no tiene un campo activo'; end if;
  r := pg_temp.dpr_guardar(gala, array['telefono', v_campo], pg_temp.dpr_version());
  if r ->> 'error' is not null then raise exception 'un campo activo: %', r; end if;
  if (select datos_principales from public.ajustes_leads where id = 1) <> array['telefono', v_campo] then raise exception 'no guardó el campo'; end if;
  update public.leads_campos set activo = false where clave = v_campo;
  r := pg_temp.dpr_guardar(gala, array[v_campo], pg_temp.dpr_version());
  if r ->> 'error' is distinct from '22023' or r ->> 'hint' is distinct from 'claves' then raise exception 'un campo apagado: %', r; end if;
  -- Ninguno es una elección: la ficha muestra sólo las notas.
  r := pg_temp.dpr_guardar(gala, array[]::text[], pg_temp.dpr_version());
  if r ->> 'error' is not null then raise exception 'vacía: %', r; end if;
  if (select cardinality(datos_principales) from public.ajustes_leads where id = 1) <> 0 then raise exception 'no guardó la vacía'; end if;
  r := pg_temp.dpr_guardar(gala, array['pais', 'telefono', 'tipo', 'origen'], pg_temp.dpr_version());
  if r ->> 'error' is not null then raise exception 'las cuatro fijas: %', r; end if;
  if (select datos_principales from public.ajustes_leads where id = 1) <> array['pais', 'telefono', 'tipo', 'origen'] then
    raise exception 'no guardó el orden';
  end if;
end $$;
rollback;

-- @test datos principales: el check de la columna frena una escritura directa de cinco
begin;
do $$
declare v_codigo text := 'sin error';
begin
  begin
    update public.ajustes_leads set datos_principales = array['a', 'b', 'c', 'd', 'e'] where id = 1;
  exception when others then v_codigo := sqlstate;
  end;
  if v_codigo <> '23514' then raise exception 'cinco por update directo dio %', v_codigo; end if;
end $$;
rollback;

-- @test datos principales: la versión (vieja = PT409 con quién y cuándo; otra ventana; nula; sin cambios no la mueve; guardar la mueve)
begin;
select pg_temp.dpr_duena();
do $$
declare gala uuid := pg_temp.dpr_gala(); rosa uuid := pg_temp.dpr_gala(); v timestamptz := pg_temp.dpr_version(); v2 timestamptz; r jsonb;
begin
  update public.perfiles set nombre = 'Rosa Prueba' where id = rosa;
  -- Sin versión: el mensaje de siempre (P0001).
  r := pg_temp.dpr_guardar(gala, array['tipo'], null);
  if r ->> 'error' is distinct from 'P0001' then raise exception 'versión nula: %', r; end if;
  -- Gala guarda: la versión avanza y queda a su nombre.
  r := pg_temp.dpr_guardar(gala, array['tipo'], v);
  v2 := (r #>> '{}')::timestamptz;
  if v2 is null or v2 <= v then raise exception 'la versión no avanzó: %', r; end if;
  if (select datos_principales_actualizado_por from public.ajustes_leads where id = 1) is distinct from gala then raise exception 'no quedó a nombre de Gala'; end if;
  -- Lo mismo otra vez: la misma versión.
  r := pg_temp.dpr_guardar(gala, array['tipo'], v2);
  if (r #>> '{}')::timestamptz is distinct from v2 then raise exception 'sin cambios movió la versión: %', r; end if;
  -- Rosa con la versión vieja: PT409 que nombra a Gala.
  r := pg_temp.dpr_guardar(rosa, array['pais'], v);
  if r ->> 'error' is distinct from 'PT409' or position('Gala Prueba cambió los datos principales de la ficha' in r ->> 'mensaje') <> 1 then
    raise exception 'versión vieja de otra persona: %', r;
  end if;
  -- Gala con la versión vieja (otra ventana): «Cambiaste…».
  r := pg_temp.dpr_guardar(gala, array['pais'], v2 - interval '1 microsecond');
  if r ->> 'error' is distinct from 'PT409' or position('Cambiaste los datos principales de la ficha' in r ->> 'mensaje') <> 1 then
    raise exception 'versión vieja propia: %', r;
  end if;
  -- Las versiones del embudo, el portal y los teléfonos no se tocan.
  if (select embudo_actualizado_en = v2 or portal_actualizado_en = v2 or telefonos_actualizado_en = v2 from public.ajustes_leads where id = 1) then
    raise exception 'movió otra versión';
  end if;
end $$;
rollback;

-- @test datos principales: la lectura (ajustes_leads_leer, select de la fila, sin update directo) y lead_ficha con quién lo creó
begin;
select pg_temp.dpr_duena();
do $$
declare
  gala uuid := pg_temp.dpr_gala();
  ana uuid := pg_temp.dpr_persona('Ana Prueba', array['leads.ver:propios', 'leads.crear:todos', 'leads.editar:propios']);
  teo uuid := pg_temp.dpr_persona('Teo Prueba', array['leads.ver:todos']);
  v_lead uuid := gen_random_uuid(); j jsonb;
begin
  j := pg_temp.dpr_corre(ana, 'select public.ajustes_leads_leer()');
  if (select array_agg(k order by k) from jsonb_object_keys(j -> 'datos_principales') k) <> array['actualizado_en', 'claves']
     or jsonb_path_query_first(j, '$.datos_principales.claves') <> '["tipo", "origen", "pais", "telefono"]'::jsonb
     or (j #>> '{datos_principales,actualizado_en}')::timestamptz <> pg_temp.dpr_version() then
    raise exception 'ajustes_leads_leer: %', j;
  end if;
  j := pg_temp.dpr_corre(ana, 'select to_jsonb(datos_principales) from public.ajustes_leads where id = 1');
  if j <> '["tipo", "origen", "pais", "telefono"]'::jsonb then raise exception 'select de la fila: %', j; end if;
  j := pg_temp.dpr_corre(gala, 'update public.ajustes_leads set datos_principales = array[]::text[] where id = 1 returning to_jsonb(id)');
  if j ->> 'error' is distinct from '42501' then raise exception 'update directo: %', j; end if;
  -- Ana crea un lead: lo ve con los datos principales y como creadora.
  j := pg_temp.dpr_corre(ana, format('select public.crear_lead(%L, %L::jsonb)', v_lead, jsonb_build_object(
    'nombre', 'DPR lead', 'telefono_principal', '74119123', 'origen_lead_id', (select id from public.origenes_lead where clave = 'web'))));
  if j ->> 'resultado' is distinct from 'creado' then raise exception 'crear_lead: %', j; end if;
  j := pg_temp.dpr_corre(ana, format('select public.lead_ficha(%L)', v_lead));
  if j -> 'datos_principales' <> '["tipo", "origen", "pais", "telefono"]'::jsonb
     or j -> 'creado_por_nombre' <> to_jsonb('Ana Prueba'::text) or j -> 'creado_por_es_yo' <> 'true'::jsonb then
    raise exception 'lead_ficha de la creadora: %', j - 'atributos';
  end if;
  -- Siguen saliendo las claves de antes.
  if not (j ?& array['id', 'numero', 'numero_propio', 'numero_propio_creador', 'nombre', 'telefono_cc', 'telefono', 'en_cartera', 'tipo_lead_id',
                     'origen_lead_id', 'atributos', 'creado_en', 'actualizado_en', 'tiene_id', 'tiene_nombre', 'telefonos', 'telefonos_maximo',
                     'recordatorios_vencidos', 'vehiculos_vinculados', 'es_favorito', 'esta_tachado', 'etiquetas']) then
    raise exception 'lead_ficha perdió una clave: %', j - 'atributos';
  end if;
  -- Teo lo ve sin ser el creador: el nombre, sin «es yo».
  j := pg_temp.dpr_corre(teo, format('select public.lead_ficha(%L)', v_lead));
  if j -> 'creado_por_nombre' <> to_jsonb('Ana Prueba'::text) or j -> 'creado_por_es_yo' <> 'false'::jsonb then
    raise exception 'lead_ficha de otro: %', j - 'atributos';
  end if;
  -- Sin creador (un lead de la web): ni nombre ni «es yo».
  update public.leads set creado_por = null where id = v_lead;
  j := pg_temp.dpr_corre(teo, format('select public.lead_ficha(%L)', v_lead));
  if j -> 'creado_por_nombre' <> 'null'::jsonb or j -> 'creado_por_es_yo' <> 'false'::jsonb then
    raise exception 'lead_ficha sin creador: %', j - 'atributos';
  end if;
  -- Con otra elección, la ficha la trae (también vacía).
  update public.ajustes_leads set datos_principales = array[]::text[] where id = 1;
  j := pg_temp.dpr_corre(teo, format('select public.lead_ficha(%L)', v_lead));
  if j -> 'datos_principales' <> '[]'::jsonb then raise exception 'lead_ficha con ninguno: %', j -> 'datos_principales'; end if;
end $$;
rollback;
